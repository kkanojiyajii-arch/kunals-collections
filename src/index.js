
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/admin/reviews')) {
      const auth = request.headers.get('authorization') || '';

      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) {
        return json({ error: 'Unauthorized.' }, 401);
      }

      if (url.pathname === '/api/admin/reviews' && request.method === 'GET') {
        try {
          const { results } = await env.DB.prepare(
            'SELECT id, product_id, customer_name, rating, review_text, created_at FROM reviews ORDER BY created_at DESC LIMIT 300'
          ).all();

          return json({ reviews: results || [] });
        } catch (e) {
          return json({ error: 'Could not load reviews.' }, 503);
        }
      }

      const match = url.pathname.match(/^\/api\/admin\/reviews\/(\d+)$/);

      if (match && request.method === 'DELETE') {
        try {
          const result = await env.DB.prepare(
            'DELETE FROM reviews WHERE id = ?'
          ).bind(Number(match[1])).run();

          if (!result.meta?.changes) {
            return json({ error: 'Review not found.' }, 404);
          }

          return json({ ok: true });
        } catch (e) {
          return json({ error: 'Could not delete review.' }, 503);
        }
      }

      return json({ error: 'Not found.' }, 404);
    }

    if (url.pathname === '/api/reviews' && request.method === 'GET') {
      const productId = (url.searchParams.get('product_id') || '').trim();

      if (!/^\d{1,10}$/.test(productId)) {
        return json({ error: 'Invalid product.' }, 400);
      }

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

      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid request.' }, 400);
      }

      const productId = String(body.product_id ?? '').trim();
      const name = String(body.customer_name ?? '').trim().replace(/\s+/g, ' ');
      const review = String(body.review_text ?? '').trim();
      const rating = Number(body.rating);

      if (
        !/^\d{1,10}$/.test(productId) ||
        !name ||
        name.length > 60 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        review.length < 5 ||
        review.length > 700
      ) {
        return json({ error: 'Please check your name, rating and review text.' }, 400);
      }

      if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(name + review)) {
        return json({ error: 'Invalid characters.' }, 400);
      }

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

    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'Not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
