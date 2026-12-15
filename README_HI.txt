KUNAL'S COLLECTIONS — PRIVATE SELLER STUDIO (DEPLOYMENT PACKAGE)

IMPORTANT STATUS
This package is a professional dashboard + secure API foundation, not an already-connected production ecommerce checkout. Your existing storefront is preserved in public/index.html. The dashboard is at /admin. Orders are initialized OFF. Payment endpoints intentionally return 503 until the checkout is implemented and tested. Do not turn orders ON yet.

WHAT IS INCLUDED
- public/index.html: current Kunal's Collections storefront (Men + Women sample catalogue)
- public/admin.html: private owner dashboard (overview, products, orders, returns/status view, payment records, order switch)
- worker.js: same-origin API, owner login, 8-hour hashed sessions, PBKDF2 password verification, login throttling, product/order management, order mode
- migrations/0001_init.sql: Cloudflare D1 schema
- wrangler.toml: Cloudflare Worker + static assets + D1 binding
- generate-admin-hash.mjs: local password hash generator

SECURITY / HONEST LIMITATIONS
1. Admin login is restricted to ADMIN_EMAIL configured as kkanojiyajii@gmail.com. Set ADMIN_PASSWORD_HASH as a Worker secret. Never put a password or secret in HTML or send it in chat.
2. Dashboard product records are currently stored in D1 but the public storefront still uses its sample product list. Product sync/cart/checkout integration is a separate required step.
3. Checkout/payment creation is intentionally disabled. Razorpay keys and webhook are not connected. No COD.
4. Returns page currently reports order statuses; a customer-facing return request workflow is not implemented.
5. Do not enable orders until the public product catalogue, stock, delivery, payment verification, webhook, refunds/returns, privacy policy and test orders are fully implemented.

DEPLOYMENT (needs Cloudflare account access and Wrangler on a computer)
1. Install Node.js and Wrangler: npm install -g wrangler; wrangler login.
2. Your Cloudflare D1 database already exists: kunal-collections-db. Its database_id is filled into wrangler.toml. Do not create a second database.
3. Run: wrangler d1 execute kunal-collections-db --remote --file=./migrations/0001_init.sql
4. Create a strong unique password of at least 12 characters. Generate its hash locally: node generate-admin-hash.mjs "YOUR-STRONG-PASSWORD". Copy only the resulting salt:hash string.
5. Set secrets: wrangler secret put ADMIN_EMAIL (enter kkanojiyajii@gmail.com); wrangler secret put ADMIN_PASSWORD_HASH (paste generated salt:hash).
6. Deploy: wrangler deploy.
7. Do NOT set STORE_READY until checkout, product sync, stock, delivery, payment verification and webhook have been implemented and tested. Until then the server blocks switching orders ON.
8. Open the deployment URL + /admin. Sign in using the email and password you chose locally. Never send the password to anyone.

MOBILE-ONLY NOTE
Cloudflare's simple static ZIP upload flow is not sufficient for this full Worker + D1 + secret setup. Do not replace your current live site with this package until the database and Worker have been deployed and verified. The current live storefront should remain untouched during setup.
