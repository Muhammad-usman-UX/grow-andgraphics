import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { visibleProducts } from "@/lib/products";
import { ProductCard } from "@/components/site";
import { Reviews, reviewsOptions } from "@/components/reviews";
import { services, work } from "@/lib/content";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(reviewsOptions),
  head: () => ({
    meta: [
      { title: "Grow & Graphics — Brand, web & social design studio" },
      { name: "description", content: "We design brands, websites and social content for small businesses that want to grow. Free launch designs in the shop." },
      { property: "og:title", content: "Grow & Graphics — Design studio" },
      { property: "og:description", content: "Brands, websites and social content for businesses that want to grow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const featured = visibleProducts().filter((p) => p.badge).slice(0, 6);
  return (
    <>
      {/* Hero */}
      <section className="grid-paper relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-16 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
          <div>
            <p className="eyebrow animate-rise">Design studio</p>
            <h1 className="mt-5 animate-rise text-5xl font-extrabold leading-[1.02] md:text-7xl">
              Good design should
              <br />
              <span className="font-serif text-6xl font-normal italic text-mint md:text-8xl">pay for itself.</span>
            </h1>
            <p className="mt-7 max-w-lg animate-rise text-lg text-muted-foreground [animation-delay:120ms]">
              We're a small team making brands, websites and social content for businesses that are ready to be taken
              seriously. No fluff decks. Just work that moves the numbers.
            </p>
            <div className="mt-9 flex flex-wrap gap-3 animate-rise [animation-delay:220ms]">
              <Link to="/services" className="btn-primary">Explore our work <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/shop" className="btn-outline">Explore products</Link>
            </div>
            <dl className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
              {[["20", "recent projects"], ["38", "repeat clients"], ["6", "people, 1 studio"]].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-2xl font-extrabold">{n}</dt>
                  <dd className="mt-1 text-xs text-muted-foreground">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative animate-rise [animation-delay:150ms]">
            <div className="absolute -inset-4 -z-10 rotate-3 rounded-[2rem] bg-brand-gradient opacity-90" />
            <img src={hero} alt="Brand identity work laid out on a desk" width={1280} height={1440} className="rounded-[1.75rem] object-cover shadow-soft" />
            <div className="absolute -bottom-6 -left-6 hidden rounded-2xl border border-border bg-card p-4 shadow-soft md:block">
              <p className="eyebrow">Latest</p>
              <p className="mt-1 font-display font-bold">AI Decode website</p>
              <p className="text-xs text-muted-foreground">Web · Editorial design</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">From the shop — free launch</p>
            <h2 className="mt-3 text-3xl font-extrabold md:text-5xl">Tools from our own toolbox</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Start with a free logo, Instagram post or Facebook banner. Paid template kits and plans are coming soon.
            </p>
          </div>
          <Link to="/shop" className="btn-outline">See everything</Link>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p.slug} p={p} />)}
        </div>
      </section>

      {/* Services */}
      <section className="bg-navy-deep text-primary-foreground">
        <div className="mx-auto max-w-7xl px-5 py-24 md:px-8">
          <p className="eyebrow !text-mint">What we do</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-extrabold md:text-5xl">Four things, done properly.</h2>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-primary-foreground/10 md:grid-cols-2">
            {services.map((s, i) => (
              <div key={s.title} className="bg-navy-deep p-8 transition-colors hover:bg-primary">
                <span className="font-display text-sm font-bold text-mint">0{i + 1}</span>
                <h3 className="mt-4 text-2xl font-bold">{s.title}</h3>
                <p className="mt-3 text-primary-foreground/70">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Work */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8">
        <p className="eyebrow">Selected work</p>
        <h2 className="mt-3 text-3xl font-extrabold md:text-5xl">Recent projects</h2>
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {work.map((w, i) => (
            <article key={w.title} className={`group ${i === 0 ? "md:col-span-2" : ""}`}>
              <div className="overflow-hidden rounded-2xl bg-muted">
                <img src={w.image} alt={w.title} loading="lazy" width={1280} height={960}
                  className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${i === 0 ? "aspect-[21/9]" : "aspect-[4/3]"}`} />
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold">{w.title}</h3>
                  <p className="text-sm text-muted-foreground">{w.tags}</p>
                </div>
                <ArrowUpRight className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </div>
            </article>
          ))}
        </div>
      </section>

      <Reviews homepage />

      {/* Intro */}
      <section className="border-y border-border bg-secondary">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-24 md:grid-cols-[0.8fr_1.2fr] md:px-8">
          <p className="eyebrow">How we think</p>
          <div>
            <p className="font-serif text-3xl leading-snug md:text-4xl">
              "Most small businesses don't need a 60-page strategy. They need a logo that works on a van, a site that
              loads fast, and someone who picks up the phone."
            </p>
            <p className="mt-6 text-sm font-semibold">— Muhammad Usman, founder</p>
            <Link to="/about" className="mt-8 inline-flex items-center gap-2 font-display text-sm font-bold underline-offset-4 hover:underline">
              More about us <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-brand-gradient p-10 text-primary-foreground md:p-16">
          <h2 className="max-w-2xl text-3xl font-extrabold md:text-5xl">Got a project in mind? Let's grow it.</h2>
          <p className="mt-4 max-w-lg text-primary-foreground/80">We usually reply within a working day. Tell us roughly what you need — we'll figure out the rest together.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/contact" className="btn-mint">Get in touch <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/shop" className="inline-flex items-center rounded-full border border-primary-foreground/40 px-5 py-2.5 font-display text-sm font-bold hover:bg-primary-foreground/10">Browse the shop</Link>
          </div>
        </div>
      </section>
    </>
  );
}
