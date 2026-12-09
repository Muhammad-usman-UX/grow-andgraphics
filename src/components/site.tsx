import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import logo from "@/assets/logo-icon.png";
import { formatUsd, isBuyable, GOOGLE_REVIEW_URL, type Product } from "@/lib/products";

const nav = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/shop", label: "Shop" },
  { to: "/pricing", label: "Pricing" },
  { to: "/blog", label: "Blog" },
  { to: "/contact", label: "Contact" },
] as const;

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`}>
      <img src={logo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
      <span className="font-display text-[0.95rem] font-extrabold tracking-tight uppercase">
        Grow <span className="text-mint">&amp;</span> Graphics
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 py-3 md:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <Link to="/contact" className="hidden md:inline-flex btn-primary">
          Start a project
        </Link>
        <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-border px-5 py-4 md:hidden">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="py-2 font-display font-semibold">
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy-deep text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="" width={40} height={40} className="h-10 w-10 object-contain" />
            <span className="font-display font-extrabold uppercase">Grow &amp; Graphics</span>
          </div>
          <p className="mt-4 max-w-sm text-sm text-primary-foreground/70">
            A small design studio. We make brands look like they mean it, and sell a few of the tools we use along the way.
          </p>
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <Link to="/refund-policy" className="inline-block text-primary-foreground/80 underline hover:text-mint">
              Refund policy
            </Link>
            <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="inline-block text-primary-foreground/80 underline hover:text-mint">
              Review us on Google
            </a>
            <Link to="/account" className="inline-block text-primary-foreground/80 underline hover:text-mint">
              My account
            </Link>
            <Link to="/admin" className="inline-block text-primary-foreground/80 underline hover:text-mint">
              Studio admin
            </Link>
          </div>
        </div>
        <div>
          <p className="eyebrow !text-primary-foreground/50">Studio</p>
          <ul className="mt-4 space-y-2 text-sm">
            {nav.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="text-primary-foreground/80 hover:text-mint">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow !text-primary-foreground/50">Say hello</p>
          <ul className="mt-4 space-y-2 text-sm text-primary-foreground/80">
            <li>meet.withmuhammad1@gmail.com</li>
            <li><a href="https://wa.me/923273915504" className="hover:text-mint">WhatsApp: +923273915504</a></li>
            <li>Remote/Ryk Pakistan</li>
            <li className="flex gap-4 pt-2">
              {["Instagram", "Behance", "LinkedIn"].map((s) => (
                <a key={s} href="#" className="hover:text-mint">{s}</a>
              ))}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10">
        <p className="mx-auto max-w-7xl px-5 py-6 text-xs text-primary-foreground/50 md:px-8">
          © 2026 Grow &amp; Graphics. Design services, delivered fast.
        </p>
      </div>
    </footer>
  );
}

export function ProductCard({ p }: { p: Product }) {
  return (
    <Link
      to="/shop/$slug"
      params={{ slug: p.slug }}
      className="group block overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-soft"
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img
          src={p.image}
          alt={p.name}
          loading="lazy"
          width={1024}
          height={1024}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {p.comingSoon ? (
          <span className="absolute left-3 top-3 rounded-full bg-secondary px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
            Coming soon
          </span>
        ) : (
          p.badge && (
            <span
              className={`absolute left-3 top-3 rounded-full px-3 py-1 text-[0.7rem] font-bold uppercase tracking-wider ${
                p.badge === "New" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
              }`}
            >
              {p.badge}
            </span>
          )
        )}
      </div>
      <div className="p-5">
        <h3 className="font-display text-base font-bold">{p.name}</h3>
        <p className="mt-1.5 text-sm text-muted-foreground">{p.blurb}</p>
        {!isBuyable(p) && p.priceUsd != null && <div className="mt-4"><p className="font-bold">{formatUsd(p.priceUsd)}</p><p className="mt-1 text-xs font-semibold text-mint">Available now</p><p className="mt-3 text-sm font-bold text-primary">Buy now <ArrowUpRight className="inline h-4 w-4" /></p></div>}
        {isBuyable(p) && <div className="mt-4"><p className="font-bold text-mint">FREE - Launch Offer</p>{p.priceUsd != null && <s className="text-sm text-muted-foreground">{formatUsd(p.priceUsd)}</s>}<p className="mt-2 text-xs text-muted-foreground">{p.delivery ? `${p.delivery} · 2 revisions` : p.format + " audit report"}</p><p className="mt-3 text-sm font-bold text-primary">Get It Free <ArrowUpRight className="inline h-4 w-4" /></p></div>}
        <p className="mt-4 flex items-center justify-between text-xs font-semibold text-primary">
          <span className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
            {p.category} <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
          
        </p>
      </div>
    </Link>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="grid-paper border-b border-border">
      <div className="mx-auto max-w-7xl px-5 pb-16 pt-20 md:px-8 md:pt-28">
        <p className="eyebrow animate-rise">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl animate-rise text-4xl font-extrabold leading-[1.05] md:text-6xl">{title}</h1>
        {children && <div className="mt-6 max-w-2xl animate-rise text-lg text-muted-foreground">{children}</div>}
      </div>
    </section>
  );
}
