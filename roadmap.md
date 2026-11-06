# Roadmap — real shop with guest checkout

- [x] Save standing rules to memory
- [x] Enable Lovable Cloud + email sign-in
- [x] Database: orders table, admin roles, RLS
- [x] Products: 3 PKR services buyable, 6 kits "Coming Soon"
- [x] Isolated payment module (Stripe test, swappable)
- [ ] Server functions: create checkout, order-by-token, admin list/update
- [ ] Stripe webhook route (marks paid only via webhook)
- [ ] Pages: checkout, /order/<token>, refund policy, /auth, /admin
- [ ] Shop UI: prices + Buy on services, Coming Soon on kits; footer links
- [ ] Tests + build check + browser verification
- [ ] BLOCKED (user): Stripe test secret key (form declined twice) — checkout can't charge until added
- [ ] BLOCKED (user): Stripe webhook signing secret — needed so paid status can be confirmed
- [ ] BLOCKED (user): admin account must sign up once at /auth with meet.withmuhammad1@gmail.com
