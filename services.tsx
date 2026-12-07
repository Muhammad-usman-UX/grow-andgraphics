import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/site";
import { services, work } from "@/lib/content";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — Grow & Graphics" },
      { name: "description", content: "Brand identity, websites, social content and growth marketing from Grow & Graphics." },
      { property: "og:title", content: "Services — Grow & Graphics" },
      { property: "og:description", content: "Brand identity, websites, social content and growth marketing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Services,
});

const steps = [
  ["Chat", "A 30-minute call. We ask a lot of questions, you tell us what's been bugging you."],
  ["Proposal", "One page, fixed price, clear dates. If we're not the right fit we'll say so."],
  ["Make", "Weekly check-ins. You see work early and often — no big reveal moments."],
  ["Launch", "We hand over files you can actually use, then stick around for the first month."],
];

function Services() {
  return (
    <>
      <PageIntro eyebrow="Services" title={<>Design that <span className="font-serif font-normal italic text-mint">earns its keep.</span></>}>
        Pick one or bundle a few. Most clients start with a brand and come back for the website.
      </PageIntro>
      <section className="mx-auto max-w-7xl space-y-6 px-5 py-20 md:px-8">
        {services.map((s, i) => (
          <div key={s.title} className="grid gap-6 rounded-2xl border border-border bg-card p-8 md:grid-cols-[80px_1fr_1fr] md:p-10">
            <span className="font-display text-3xl font-extrabold text-mint">0{i + 1}</span>
            <div>
              <h2 className="text-2xl font-extrabold">{s.title}</h2>
              <p className="mt-3 text-muted-foreground">{s.text}</p>
            </div>
            <ul className="grid grid-cols-2 gap-3 self-center">
              {s.points.map((p) => (
                <li key={p} className="flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-mint" />{p}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <p className="eyebrow">How a project runs</p>
          <div className="mt-10 grid gap-8 md:grid-cols-4">
            {steps.map(([t, d], i) => (
              <div key={t} className="border-t-2 border-primary pt-5">
                <p className="font-display text-xs font-bold text-muted-foreground">Step {i + 1}</p>
                <h3 className="mt-2 text-xl font-bold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <h2 className="text-3xl font-extrabold">Some of the work</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {work.map((w) => (
            <div key={w.title}>
              <img src={w.image} alt={w.title} loading="lazy" width={1280} height={960} className="aspect-[4/5] w-full rounded-2xl object-cover" />
              <h3 className="mt-3 font-bold">{w.title}</h3>
              <p className="text-sm text-muted-foreground">{w.tags}</p>
            </div>
          ))}
        </div>
        <Link to="/contact" className="btn-primary mt-12">Talk to us <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </>
  );
}
