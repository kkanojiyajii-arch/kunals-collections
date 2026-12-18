KUNAL'S COLLECTIONS — STORE + PUBLIC PRODUCT REVIEWS

Is ZIP mein:
- public/index.html: storefront, WhatsApp order checkout aur UPI QR (existing file/image retained)
- public/upi-qr.png: existing QR image, unchanged
- src/index.js: Cloudflare Worker API for public product reviews
- migrations/0001_create_reviews.sql: D1 reviews table
- wrangler.jsonc: Worker + static assets + D1 binding config
- package.json: deploy/migration commands

IMPORTANT:
1) QR image ko change nahi kiya gaya.
2) Orders WhatsApp par pre-filled message ke through jaate hain. Customer ko WhatsApp mein Send dabana hoga. Payment ko seller apne UPI app mein manually verify kare.
3) Product reviews D1 database mein save hote hain aur sab visitors ko dikhte hain. Reviews automatic public hain; is first version mein moderation/admin approval nahi hai. Spam ya fake reviews ka risk rahega.
4) Product data abhi sample/demo products hain. Kal public/index.html ke JavaScript `const items=[...]` array mein apni asli photos, naam, price update karna. Existing product IDs unique rakhein.

CLOUDFLARE DEPLOY:
1. ZIP extract karke poora folder GitHub repository ke root mein upload/commit karein.
2. Cloudflare Workers & Pages mein isi GitHub repository ko connect karein. Build/deploy command `npm run deploy` set karein.
3. Deploy se pehle terminal/build environment mein `npm install` aur `npm run db:migrate` chalayein (migration sirf pehli baar).
4. `npm run deploy` chalayein.

D1 binding config mein database `kunal-collections-db` aur ID pehle se set hai: a2a2e349-46ad-477e-ad78-3d391863e2e3. Agar Cloudflare account mein database ID alag ho to wrangler.jsonc mein update karna hoga.

NOTE: Sirf static assets upload karne se API routes kaam nahi karenge. Worker ko Wrangler ke through deploy karna zaroori hai.

PRIVATE REVIEW DELETE TOOL (NEW):
- public/admin-reviews.html: private seller page to list and permanently delete customer reviews.
- Worker API: GET /api/admin/reviews and DELETE /api/admin/reviews/{id}; both require Bearer ADMIN_TOKEN.
- Set a strong private token once, from the project root, before deploying:
    npx wrangler secret put ADMIN_TOKEN
  When prompted, enter a long random password/token. Do NOT put it in HTML, GitHub, or this ZIP, and do not share it with customers.
- Deploy again with:
    npm run deploy
- Seller page after deployment:
    https://YOUR-WORKER-DOMAIN/admin-reviews.html
  Open this URL, enter the same ADMIN_TOKEN, then delete unwanted reviews. A deleted review disappears from the public product page for all customers.
- Keep the token private. If it is exposed, replace it using `npx wrangler secret put ADMIN_TOKEN` and deploy again.
