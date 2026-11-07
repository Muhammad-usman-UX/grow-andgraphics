import { createFileRoute } from "@tanstack/react-router";
import { Mail, Phone, MapPin, Info } from "lucide-react";
import { PageIntro } from "@/components/site";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Grow & Graphics" },
      { name: "description", content: "Tell Grow & Graphics about your project. We usually reply within a working day." },
      { property: "og:title", content: "Contact — Grow & Graphics" },
      { property: "og:description", content: "Tell us about your project." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contact,
});

const field = "w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none transition-colors focus:border-ring";

function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Tell us what you're working on.">
        A rough idea is plenty. We'll ask the right questions on a call.
      </PageIntro>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-[1.3fr_0.7fr]">
        <form onSubmit={(e) => e.preventDefault()} className="space-y-5 rounded-3xl border border-border bg-card p-8 shadow-soft">
          <div className="grid gap-5 sm:grid-cols-2">
            <input className={field} placeholder="Your name" />
            <input className={field} type="email" placeholder="Email" />
          </div>
          <select className={field} defaultValue="">
            <option value="" disabled>What do you need?</option>
            <option>Brand identity</option>
            <option>Website</option>
            <option>Social content</option>
            <option>Not sure yet</option>
          </select>
          <textarea className={`${field} min-h-40`} placeholder="A few lines about your business and the project…" />
          <button type="submit" disabled className="btn-primary cursor-not-allowed opacity-60">Send message</button>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5" /> This form is a design preview and doesn't send anything yet.
          </p>
        </form>
        <aside className="space-y-8">
          {[
            [Mail, "Email", "meet.withmuhammad1@gmail.com"],
            [Phone, "WhatsApp", "+923273915504"],
            [MapPin, "Studio Location", "Remote/Ryk Pakistan"],
          ].map(([Icon, l, v]) => {
            const I = Icon as typeof Mail;
            return (
              <div key={l as string} className="flex gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint-soft text-primary"><I className="h-5 w-5" /></span>
                <div><p className="eyebrow">{l as string}</p><p className="mt-1 font-semibold">{l === "WhatsApp" ? <a href="https://wa.me/923273915504" className="hover:text-mint">{v as string}</a> : v as string}</p></div>
              </div>
            );
          })}
          <div>
            <p className="eyebrow">Follow along</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Instagram", "Behance", "LinkedIn", "Dribbble"].map((s) => (
                <a key={s} href="#" className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary">{s}</a>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
