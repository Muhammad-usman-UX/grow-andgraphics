# Grow & Graphics on Cloudflare Workers

## Which Cloudflare path, and why

**Workers with Static Assets. Not Cloudflare Pages.**

This app is a full-stack TanStack Start + Nitro app and its build already
targets Cloudflare Workers (Nitro preset `cloudflare-module`). The build
produces a Worker server entry (`.output/server/index.mjs`) plus static
files (`.output/public`). Pages on its own can only serve the static files;
it has no server entry to run the SSR pages, server functions, order API
routes, or the Paddle webhook, so the shop would break. A Worker runs the
server entry and serves the static assets from the same deployment.

The user-facing name stays "Cloudflare" either way; the product inside
Cloudflare is Workers, connected to GitHub with Workers Builds.

## How deploys work after setup

1. Push to `main` on GitHub.
2. Cloudflare Workers Builds runs `bun run build`, then `npx wrangler deploy`.
3. The site is live at
   `https://muhammad-usman-ux-grow-andgraphics.<your-subdomain>.workers.dev`
   (the `<your-subdomain>` part is shown in the Cloudflare dashboard after
   the Worker is created; it cannot be known before then).
4. No Lovable credits are used at any point. No Lovable publish step.

Manual deploy from a terminal (needs `wrangler login` first):

```bash
bun run deploy   # builds, then runs wrangler deploy
```

Local preview of the Worker build (no account needed for the server to start,
but pages that need Supabase will fail without real env vars):

```bash
bun run preview:cf   # builds, then runs wrangler dev on http://localhost:8787
```

## Dashboard steps Muhammad must do himself

These need his GitHub and Cloudflare accounts. Nothing here can be done
from this machine yet: the GitHub push is still blocked (no login here) and
no Cloudflare login exists here.

### 1. Push the branch and merge it to main

- Add the Muse SSH deploy key to the GitHub repo first (already shared
  with Muhammad separately), then the branch
  `feat/multi-colour-4-drafts-blog-pricing` can be pushed.
- Open a pull request from that branch to `main`, review it, merge it.
- Cloudflare must watch `main` (the production branch below).

### 2. Create the Worker and connect GitHub

1. Sign up / log in at https://dash.cloudflare.com
2. Go to **Workers & Pages**, click **Create**, choose the **Workers** tab
   (NOT Pages), then **Connect to Git**.
3. Authorise the Cloudflare GitHub App for the `Muhammad-usman-UX` account
   and give it access to the `grow-andgraphics` repo.
4. Select repo `Muhammad-usman-UX/grow-andgraphics`, production branch `main`.
5. Build settings:
   - Build command: `bun run build`
   - Deploy command: `npx wrangler deploy`
   - Root directory: `/` (leave default)
   - The repo already has `wrangler.toml` at the root and `wrangler` as a
     devDependency, so the deploy command uses that config.
6. Click **Save and Deploy** (or create the Worker first and add the build
   connection under **Settings > Builds**).

### 3. Set environment variables

Set these in the Worker dashboard under **Settings > Variables and
Secrets**. Values come from the existing Lovable/Supabase/Paddle setup;
no new keys need to be created except the Paddle webhook secret in step 4.
Never paste a secret value into `wrangler.toml`, code, or chat.

**Build variables** (Settings > Builds > Build variables and secrets).
These `VITE_*` values are baked into the site at build time:

| Name | Kind |
| --- | --- |
| `VITE_SUPABASE_URL` | build variable, public/client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | build variable, public/client |
| `VITE_PADDLE_CLIENT_TOKEN` | build variable, public/client (Sandbox token starting `test_`) |

**Worker variables** (Settings > Variables and Secrets, plain text).
Read by the server at request time through `process.env`
(`nodejs_compat` in `wrangler.toml` makes this work on Workers):

| Name | Kind |
| --- | --- |
| `SUPABASE_URL` | variable, server-only |
| `SUPABASE_PUBLISHABLE_KEY` | variable, server-only |
| `RESEND_FROM` | variable, server-only |

**Worker secrets** (Settings > Variables and Secrets, click **Add secret** /
encrypt). Never put these in code or in a build variable:

| Name | Kind |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | secret, server-only |
| `PADDLE_WEBHOOK_SECRET` | secret, server-only (from step 4) |
| `RESEND_API_KEY` | secret, server-only |
| `LOVABLE_API_KEY` | secret, server-only, only if AI draft generation should keep working |
| `LOVABLE_CRON_SECRET` | secret, server-only, only if the old Lovable cron route is still used |

If a variable is missing, the affected feature fails safely: orders need
`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, emails need `RESEND_API_KEY`,
draft generation needs `LOVABLE_API_KEY`, and the Paddle webhook accepts
events unverified in Sandbox only until `PADDLE_WEBHOOK_SECRET` is set.

### 4. Point Paddle at the new domain (after the first deploy)

1. In Paddle, go to **Developer Tools > Checkout Settings** and add the new
   Worker domain as an approved domain, e.g.
   `muhammad-usman-ux-grow-andgraphics.<your-subdomain>.workers.dev`.
   Without this, Paddle checkout will reject the site.
2. In Paddle, go to **Developer Tools > Notifications > New destination**,
   choose **Webhook**, and paste:
   `https://muhammad-usman-ux-grow-andgraphics.<your-subdomain>.workers.dev/api/public/paddle-webhook`
3. Subscribe to `transaction.completed`, `subscription.created`,
   `subscription.updated`, `subscription.cancelled`.
4. Copy the webhook secret Paddle shows and add it in Cloudflare as the
   `PADDLE_WEBHOOK_SECRET` secret, then redeploy (push an empty commit or
   use **Retry deployment**). The old Lovable webhook URL
   (`grow-andgraphics.lovable.app/api/public/paddle-webhook`) stops being
   the live one once traffic moves to Cloudflare.

## Watch-outs

- The Supabase URL in the repo still points at the Lovable Cloud host
  (`*.lovable.cloud`). It should keep working from Workers as a normal
  Supabase URL, but the database lives with the Lovable project: if that
  project is ever deleted, the database goes with it. Moving to a
  standalone Supabase project is a separate job for later, not required
  for this move.
- Lovable cron jobs do not run on Cloudflare. If any scheduled job is
  needed, it must be recreated as a Cloudflare Cron Trigger later.
- Do not create a Cloudflare Pages project for this repo. If one is
  created by mistake, delete it and use the Workers path above.

## Files added for this move

- `wrangler.toml` — Worker name, `compatibility_date`, `nodejs_compat`,
  `main = ".output/server/index.mjs"`, Static Assets from
  `./.output/public` with binding `ASSETS`. No secrets in it.
- `.dev.vars.example` — placeholder names for local `wrangler dev` only.
  Copy to `.dev.vars` (gitignored) and fill in real values locally.
- `CLOUDFLARE_DEPLOY.md` — this file.
- `package.json` — added `wrangler` as a devDependency and the scripts
  `deploy`, `preview:cf`, and `cf-typegen`. No other scripts changed.
