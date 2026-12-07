import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageIntro } from "@/components/site";
import { blogPosts, getBlogPost } from "@/lib/blog";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getBlogPost(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.post.title ?? "Blog"} — Grow & Graphics` },
      { name: "description", content: loaderData?.post.excerpt ?? "A note from Grow & Graphics." },
      { property: "og:title", content: loaderData?.post.title ?? "Blog — Grow & Graphics" },
      { property: "og:description", content: loaderData?.post.excerpt ?? "" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BlogPost,
});

function BlogPost() {
  const { post } = Route.useLoaderData();
  return (
    <>
      <PageIntro eyebrow={post.category} title={post.title}>
        {post.excerpt}
      </PageIntro>
      <article className="mx-auto max-w-3xl px-5 py-16 md:px-8">
        <p className="text-sm text-muted-foreground">{post.readingMinutes} min read</p>
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-muted-foreground">
          {post.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap gap-4 border-t border-border pt-8">
          <Link to="/blog" className="inline-flex items-center gap-2 font-bold text-primary"><ArrowLeft className="h-4 w-4" /> All notes</Link>
          <Link to="/shop" className="btn-primary">Get a free design</Link>
        </div>
        <h2 className="mt-16 text-2xl font-extrabold">More notes</h2>
        <ul className="mt-6 space-y-3">
          {blogPosts.filter((p) => p.slug !== post.slug).map((p) => (
            <li key={p.slug}>
              <Link to="/blog/$slug" params={{ slug: p.slug }} className="font-bold hover:text-mint">{p.title}</Link>
              <span className="text-sm text-muted-foreground"> · {p.category}</span>
            </li>
          ))}
        </ul>
      </article>
    </>
  );
}
