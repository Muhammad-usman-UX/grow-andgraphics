import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "Sign in — Grow & Graphics" }, { name: "description", content: "Studio sign-in for managing Grow & Graphics projects and reviews." }, { property: "og:title", content: "Studio sign-in — Grow & Graphics" }, { property: "og:description", content: "Manage design projects and customer reviews." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const inputCls = "w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-ring";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate({ to: "/admin" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-5 py-24 md:px-8">
      <div className="animate-rise rounded-3xl border border-border bg-card p-8 shadow-soft">
        <p className="eyebrow">Studio access</p>
        <h1 className="mt-3 text-2xl font-extrabold">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">Admin accounts are created by the studio owner only. There is no public sign up.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold">Email</label>
            <input id="auth-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-sm font-semibold">Password</label>
            <input id="auth-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full justify-center disabled:opacity-60">
            {busy ? "One moment…" : "Sign in"}
          </button>
        </form>
      </div>
    </section>
  );
}
