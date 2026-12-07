import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/site";
import { blogPosts } from "@/lib/blog";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog — Grow & Graphics" },
      { name: "description", content: "Short, practical notes from Grow & Graphics on logos, brand colours, social content and websites." },
      { property: "og:title", content: "Blog — Grow & Graphics" },
      { property: "og:description", content: "Practical design notes from the studio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BlogLayout,
});

function BlogLayout() {
  // The slug route is a child of /blog, so the list must hand over to it
  // via <Outlet /> — otherwise /blog/$slug matches and loads but the list
  // renders instead of the article (the bug found in the preview).
  // Same pattern as src/routes/shop.tsx.
  const match = useMatchRoute();
  if (match({ to: "/blog/$slug" })) return <Outlet />;
  return <Blog />;
}

function Blog() {
  return (
    <>
      <PageIntro eyebrow="Blog" title={<>Notes from the <span className="font-serif font-normal italic text-mint">studio.</span></>}>
        Short, practical notes on logos, colours, social posts and websites. No jargon, no filler.
      </PageIntro>
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {blogPosts.map((post) => (
            <article key={post.slug} className="flex flex-col rounded-2xl border border-border bg-card p-8">
              <p className="eyebrow">{post.category}</p>
              <h2 className="mt-3 text-2xl font-extrabold">
                <Link to="/blog/$slug" params={{ slug: post.slug }} className="hover:text-mint">{post.title}</Link>
              </h2>
              <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
              <p className="mt-4 text-sm text-muted-foreground">{post.readingMinutes} min read</p>
              <Link to="/blog/$slug" params={{ slug: post.slug }} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-primary">
                Read the note <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-12 text-center text-muted-foreground">
          Want the studio to look at your brand? <Link to="/contact" className="font-bold text-primary underline">Say hello</Link>.
        </p>
      </section>
    </>
  );
}
