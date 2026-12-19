const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Private seller review tools. Set ADMIN_TOKEN with `wrangler secret put ADMIN_TOKEN`.
    if (url.pathname.startsWith('/api/admin/reviews')) {
      const auth = request.headers.get('authorization') || '';
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ error: 'Unauthorized.' }, 401);
      if (url.pathname === '/api/admin/reviews' && request.method === 'GET') {
        try {
          const { results } = await env.DB.prepare(
            'SELECT id, product_id, customer_name, rating, review_text, created_at FROM reviews ORDER BY created_at DESC LIMIT 300'
          ).all();
          return json({ reviews: results || [] });
        } catch (e) { return json({ error: 'Could not load reviews.' }, 503); }
      }
      const match = url.pathname.match(/^\/api\/admin\/reviews\/(\d+)$/);
      if (match && request.method === 'DELETE') {
        try {
          const result = await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(Number(match[1])).run();
          if (!result.meta?.changes) return json({ error: 'Review not found.' }, 404);
          return json({ ok: true });
        } catch (e) { return json({ error: 'Could not delete review.' }, 503); }
      }
      return json({ error: 'Not found.' }, 404);
    }

    // Private product management. Products remain hidden from customers until explicitly activated.
    if (url.pathname.startsWith('/api/admin/products')) {
      const auth = request.headers.get('authorization') || '';
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ error: 'Unauthorized.' }, 401);
      if (url.pathname === '/api/admin/products' && request.method === 'GET') {
        try {
          const { results } = await env.DB.prepare(
            'SELECT id, name, category, description, selling_price, compare_price, stock, sizes, colors, image_url, is_active, created_at, updated_at FROM products ORDER BY created_at DESC LIMIT 500'
          ).all();
          return json({ products: results || [] });
        } catch (e) { return json({ error: 'Products table is not ready. Apply database migration 0002 first.' }, 503); }
      }
      if (url.pathname === '/api/admin/products' && request.method === 'POST') {
        let body;
        try { body = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
        const name = String(body.name ?? '').trim();
        const category = String(body.category ?? '').trim();
        const description = String(body.description ?? '').trim();
        const sizes = String(body.sizes ?? '').trim();
        const colors = String(body.colors ?? '').trim();
        const imageUrl = String(body.image_url ?? '').trim();
        const sellingPrice = Number(body.selling_price);
        const comparePrice = Number(body.compare_price || 0);
        const stock = Number(body.stock ?? 0);
        if (!name || name.length > 120 || category.length > 60 || description.length > 1500 || sizes.length > 200 || colors.length > 200 || imageUrl.length > 1000 || !Number.isSafeInteger(sellingPrice) || sellingPrice < 0 || !Number.isSafeInteger(comparePrice) || comparePrice < 0 || !Number.isSafeInteger(stock) || stock < 0) {
          return json({ error: 'Please check product name, prices, stock and other fields.' }, 400);
        }
        if (imageUrl && !/^https:\/\//i.test(imageUrl)) return json({ error: 'Image URL must start with https://.' }, 400);
        try {
          const now = new Date().toISOString();
          const result = await env.DB.prepare(
            'INSERT INTO products (name, category, description, selling_price, compare_price, stock, sizes, colors, image_url, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)'
          ).bind(name, category, description, sellingPrice, comparePrice, stock, sizes, colors, imageUrl, now, now).run();
          return json({ ok: true, id: result.meta?.last_row_id, message: 'Product saved as draft. It is not visible to customers yet.' }, 201);
        } catch (e) { return json({ error: 'Could not save product. Apply database migration 0002 first.' }, 503); }
      }
      const match = url.pathname.match(/^\/api\/admin\/products\/(\d+)$/);
      if (match && request.method === 'PATCH') {
        let body;
        try { body = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
        const active = body.is_active;
        const stock = body.stock;
        const sellingPrice = body.selling_price;
        const comparePrice = body.compare_price;
        if (active !== undefined && ![true, false, 0, 1].includes(active)) return json({ error: 'Invalid visibility value.' }, 400);
        if (stock !== undefined && (!Number.isSafeInteger(Number(stock)) || Number(stock) < 0)) return json({ error: 'Invalid stock.' }, 400);
        if (sellingPrice !== undefined && (!Number.isSafeInteger(Number(sellingPrice)) || Number(sellingPrice) < 0)) return json({ error: 'Invalid selling price.' }, 400);
        if (comparePrice !== undefined && (!Number.isSafeInteger(Number(comparePrice)) || Number(comparePrice) < 0)) return json({ error: 'Invalid compare price.' }, 400);
        try {
          const result = await env.DB.prepare('UPDATE products SET is_active = COALESCE(?, is_active), stock = COALESCE(?, stock), selling_price = COALESCE(?, selling_price), compare_price = COALESCE(?, compare_price), updated_at = ? WHERE id = ?')
            .bind(active === undefined ? null : (active === true || active === 1 ? 1 : 0), stock === undefined ? null : Number(stock), sellingPrice === undefined ? null : Number(sellingPrice), comparePrice === undefined ? null : Number(comparePrice), new Date().toISOString(), Number(match[1])).run();
          if (!result.meta?.changes) return json({ error: 'Product not found.' }, 404);
          return json({ ok: true });
        } catch (e) { return json({ error: 'Could not update product. Apply database migration 0002 first.' }, 503); }
      }
      return json({ error: 'Not found.' }, 404);
    }

    // Public catalogue endpoint returns only products explicitly activated by the seller.
    if (url.pathname === '/api/products' && request.method === 'GET') {
      try {
        const { results } = await env.DB.prepare(
          'SELECT id, name, category, description, selling_price, compare_price, stock, sizes, colors, image_url FROM products WHERE is_active = 1 AND stock > 0 ORDER BY created_at DESC LIMIT 200'
        ).all();
        return json({ products: results || [] });
      } catch (e) { return json({ products: [], catalogue_ready: false }); }
    }

    if (url.pathname === '/api/reviews' && request.method === 'GET') {
      const productId = (url.searchParams.get('product_id') || '').trim();
      if (!/^\d{1,10}$/.test(productId)) return json({ error: 'Invalid product.' }, 400);
      try {
        const { results } = await env.DB.prepare(
          'SELECT id, customer_name, rating, review_text, created_at FROM reviews WHERE product_id = ? ORDER BY created_at DESC LIMIT 50'
        ).bind(productId).all();
        return json({ reviews: results || [] });
      } catch (e) {
        return json({ error: 'Reviews are temporarily unavailable.' }, 503);
      }
    }

    if (url.pathname === '/api/reviews' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
      const productId = String(body.product_id ?? '').trim();
      const name = String(body.customer_name ?? '').trim().replace(/\s+/g, ' ');
      const review = String(body.review_text ?? '').trim();
      const rating = Number(body.rating);
      if (!/^\d{1,10}$/.test(productId) || !name || name.length > 60 || !Number.isInteger(rating) || rating < 1 || rating > 5 || review.length < 5 || review.length > 700) {
        return json({ error: 'Please check your name, rating and review text.' }, 400);
      }
      if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(name + review)) return json({ error: 'Invalid characters.' }, 400);
      try {
        const now = new Date().toISOString();
        await env.DB.prepare(
          'INSERT INTO reviews (product_id, customer_name, rating, review_text, created_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(productId, name, rating, review, now).run();
        return json({ ok: true }, 201);
      } catch (e) {
        return json({ error: 'Could not save your review. Please try again.' }, 503);
      }
    }

    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  }
};
