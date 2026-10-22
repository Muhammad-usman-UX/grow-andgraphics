import { createFileRoute, Link } from "@tanstack/react-router";
import wall from "@/assets/work-social.jpg";
import { PageIntro } from "@/components/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Grow & Graphics" },
      { name: "description", content: "Who we are, how we work and why we started Grow & Graphics." },
      { property: "og:title", content: "About — Grow & Graphics" },
      { property: "og:description", content: "A small design studio for businesses that want to grow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const beliefs = [
  ["Pretty isn't the goal", "If a design looks great and doesn't sell anything, we've failed. We'll always ask what it needs to do first."],
  ["Small team, on purpose", "You'll talk to the people doing the work. No account managers playing telephone."],
  ["Show early, show often", "Rough sketches in week one beat a polished surprise in week six."],
  ["Leave you independent", "Templates, guides and source files, so you're not stuck calling us for every Instagram post."],
];

function About() {
  return (
    <>
      <PageIntro eyebrow="About us" title={<>We started with one laptop and a client who <span className="font-serif font-normal italic text-mint">couldn't afford an agency.</span></>}>
        That was 2019. We're still small, still a bit stubborn, and still building brands for people who care how their business looks.
      </PageIntro>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-2">
        <img src={wall} alt="Campaign posters in our studio" loading="lazy" width={1280} height={960} className="rounded-3xl object-cover shadow-soft" />
        <div className="space-y-5 self-center text-lg text-muted-foreground">
          <h2 className="text-3xl font-extrabold text-foreground">Why "Grow"?</h2>
          <p>Because a nice logo on its own doesn't pay rent. We pair design with the practical stuff — ads, email, a website that converts — so the work keeps paying off after the launch post.</p>
          <p>Our clients are mostly founders, cafés, clinics and online shops. People who wear five hats and want one less thing to worry about.</p>
          <p>And yes, we're opening a shop. It's the templates and kits we've made for ourselves over the years, tidied up so other people can use them too.</p>
        </div>
      </section>
      <section className="bg-navy-deep text-primary-foreground">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
          <p className="eyebrow !text-mint">What we believe</p>
          <div className="mt-10 grid gap-10 md:grid-cols-2">
            {beliefs.map(([t, d]) => (
              <div key={t}>
                <h3 className="text-xl font-bold">{t}</h3>
                <p className="mt-2 text-primary-foreground/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20 text-center md:px-8">
        <h2 className="text-3xl font-extrabold md:text-4xl">Sound like your kind of studio?</h2>
        <Link to="/contact" className="btn-primary mt-8">Say hello</Link>
      </section>
    </>
  );
}
