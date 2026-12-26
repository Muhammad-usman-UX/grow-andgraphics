import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getMyAccount, createSubscriptionOrder } from "@/lib/account.functions";
import { FREE_LAUNCH_ONLY } from "@/lib/products";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My account - Grow & Graphics" }, { name: "robots", content: "noindex" }] }),
  component: AccountPage,
});

type Account = Awaited<ReturnType<typeof getMyAccount>>;

function AccountPage() {
  const load = useServerFn(getMyAccount);
  const orderWithSub = useServerFn(createSubscriptionOrder);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [ordering, setOrdering] = useState(false);
  const ORDERABLE = [
    { slug: "logo-design", name: "Logo Design" }, { slug: "instagram-post", name: "Instagram Post" },
    { slug: "facebook-banner", name: "Facebook Banner" }, { slug: "ui-ux-audit", name: "UI/UX Audit" },
    { slug: "feed-starter-pack", name: "Feed Starter Pack" }, { slug: "brand-book-kit", name: "Brand Book Kit" },
    { slug: "packaging-mockups", name: "Kraft Packaging Mockups" }, { slug: "ledger-dashboard-kit", name: "Ledger Dashboard Kit" },
    { slug: "story-highlight-covers", name: "Highlight Covers" },
  ];
  async function placeOrder(subId: string) {
    const slug = chosen[subId]; if (!slug) { toast.error("Choose a product first."); return; }
    setOrdering(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in again.");
      const result = await orderWithSub({ data: { accessToken: data.session.access_token, subscriptionId: subId, productSlug: slug } });
      window.location.href = `/order/${result.token}`;
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not create the order."); }
    finally { setOrdering(false); }
  }
  const [account, setAccount] = useState<Account | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const inputCls = "w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-ring";

  async function refresh() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setAccount(null); return; }
    try { setAccount(await load({ data: { accessToken: data.session.access_token } })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not load your account."); }
  }
  useEffect(() => { void refresh(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        toast.success("Account created. Check your email to confirm, then sign in.");
        setMode("signin");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await refresh();
      }
    } catch (err) { toast.error(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  if (!account) return (
    <section className="mx-auto max-w-md px-5 py-24 md:px-8">
      <div className="rounded-3xl border border-border bg-card p-8 shadow-soft">
        <p className="eyebrow">Customer account</p>
        <h1 className="mt-3 text-2xl font-extrabold">{mode === "signup" ? "Create account" : "Sign in"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Use the same email you ordered with. Your orders will appear here.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input className={inputCls} type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={inputCls} type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : "Sign in"}</Button>
        </form>
        <p className="mt-4 text-sm text-muted-foreground">Did not get the confirmation email? <button className="underline" onClick={async () => { if (!email) { toast.error("Enter your email first."); return; } const { error } = await supabase.auth.resend({ type: "signup", email }); if (error) toast.error(error.message); else toast.success("Confirmation email resent. Check inbox and spam."); }}>Resend confirmation email</button></p>
        <button className="mt-4 text-sm underline" onClick={() => setMode(mode === "signup" ? "signin" : "signup")}>
          {mode === "signup" ? "Already have an account? Sign in" : "New here? Create account"}
        </button>
      </div>
    </section>
  );

  return (
    <section className="mx-auto max-w-4xl px-5 py-16 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="eyebrow">My account</p><h1 className="mt-2 text-3xl font-extrabold">{account.email}</h1></div>
        <Button variant="outline" onClick={async () => { await supabase.auth.signOut(); setAccount(null); }}>Sign out</Button>
      </div>

      <h2 className="mt-10 text-xl font-bold">Subscription</h2>
      {account.subscriptions.length === 0
        ? <p className="mt-3 text-muted-foreground">No subscription yet. Plans are coming soon, right now everything in the shop is free.</p>
        : account.subscriptions.map((s) => (
          <div key={s.id} className="mt-4 rounded-3xl border border-border bg-card p-6">
            <p className="font-bold">{s.plan}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.status}{s.expiresAt ? ` - expires ${new Date(s.expiresAt).toLocaleDateString()}` : ""}</p>
            <div className="mt-4 grid grid-cols-3 gap-4 text-center">
              <div><p className="text-2xl font-extrabold">{s.quota > 900000 ? "Unlimited" : s.quota}</p><p className="text-xs text-muted-foreground">Products in plan</p></div>
              <div><p className="text-2xl font-extrabold">{s.used}</p><p className="text-xs text-muted-foreground">Used</p></div>
              <div><p className="text-2xl font-extrabold">{s.quota > 900000 ? "Unlimited" : s.remaining}</p><p className="text-xs text-muted-foreground">Remaining</p></div>
            </div>
            {!FREE_LAUNCH_ONLY && (
            <div className="mt-6 border-t border-border pt-4">
              <p className="font-bold">Order a product with this subscription</p>
              <p className="mt-1 text-sm text-muted-foreground">No payment. Uses 1 product from your plan. Then fill the details form on the order page, like a free order.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <select className={inputCls} value={chosen[s.id] ?? ""} onChange={(e) => setChosen({ ...chosen, [s.id]: e.target.value })}>
                  <option value="">Choose a product...</option>
                  {ORDERABLE.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                </select>
                <Button onClick={() => void placeOrder(s.id)} disabled={ordering}>{ordering ? "Creating..." : "Order with subscription"}</Button>
              </div>
              {account.orders.filter((o) => (o as { subscriptionId?: string }).subscriptionId === s.id).length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-bold">Orders on this subscription</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {account.orders.filter((o) => (o as { subscriptionId?: string }).subscriptionId === s.id).map((o) => (
                      <li key={o.id}><Link className="underline" to="/order/$token" params={{ token: o.token }}>{o.productName}</Link> - {o.status}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            )}
            {FREE_LAUNCH_ONLY && account.orders.filter((o) => (o as { subscriptionId?: string }).subscriptionId === s.id).length > 0 && (
              <div className="mt-6 border-t border-border pt-4">
                <p className="text-sm font-bold">Orders on this subscription</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {account.orders.filter((o) => (o as { subscriptionId?: string }).subscriptionId === s.id).map((o) => (
                    <li key={o.id}><Link className="underline" to="/order/$token" params={{ token: o.token }}>{o.productName}</Link> - {o.status}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}

      <h2 className="mt-10 text-xl font-bold">My orders</h2>
      {account.orders.length === 0
        ? <p className="mt-3 text-muted-foreground">No orders yet. <Link className="underline" to="/shop">Browse the shop</Link></p>
        : <div className="mt-4 space-y-3">{account.orders.map((o) => (
            <Link key={o.id} to="/order/$token" params={{ token: o.token }} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
              <span><span className="font-bold">{o.productName}</span><span className="block text-sm text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()} - {o.paymentStatus === "paid" ? "PAID" : o.paymentStatus}</span></span>
              <span className="text-sm font-bold">{o.status}</span>
            </Link>
          ))}</div>}
    </section>
  );
}
