# Roadmap — Free launch

- [ ] Pause payments and preserve draft prices
- [ ] Free guest orders and atomic per-product contact limits
- [ ] Admin final-file delivery and guest download
- [ ] Download-gated reviews, admin moderation, approved testimonials and averages
- [ ] Verify real order, delivery, review and moderation flow

- [x] Save standing rules to memory
- [x] Enable Lovable Cloud + email sign-in
- [x] Database: orders table, admin roles, RLS
- [x] Products: 3 PKR services buyable, 6 kits "Coming Soon"
- [x] Isolated payment module (Stripe test, swappable)
- [x] Server functions: create checkout, order-by-token, admin list/update
- [x] Stripe webhook route (marks paid only via webhook)
- [x] Pages: checkout, /order/<token>, refund policy, /auth, /admin
- [x] Shop UI: prices + Buy on services, Coming Soon on kits; footer links
- [x] Tests pass (3), build OK, browser-verified: shop, product, checkout, invalid order link, admin gate, graceful no-key error
- [ ] BLOCKED (user): add Stripe TEST secret key (sk_test_...) — checkout can't open Stripe until then
- [ ] BLOCKED (user): after key is added + app published, create webhook in Stripe dashboard → /api/public/stripe-webhook, then add STRIPE_WEBHOOK_SECRET — until then orders stay "pending"
- [ ] BLOCKED (user): sign up once at /auth with meet.withmuhammad1@gmail.com to activate the admin account
- [ ] Later: email delivery of order link needs a domain the user owns (More → Emails setup)
