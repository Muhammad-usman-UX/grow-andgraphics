import { createFileRoute } from "@tanstack/react-router";
import { PageIntro } from "@/components/site";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({
    meta: [
      { title: "Refund policy — Grow & Graphics" },
      { name: "description", content: "Grow & Graphics refund policy: no refund after final delivery, free regeneration if generation fails, 2 free revisions on every product." },
      { property: "og:title", content: "Refund policy — Grow & Graphics" },
      { property: "og:description", content: "No refund after final delivery; free regeneration or refund before delivery if something goes wrong." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RefundPolicy,
});

function RefundPolicy() {
  return (
    <>
      <PageIntro eyebrow="The fine print" title="Refund policy.">
        Short and plain, the way it should be.
      </PageIntro>
      <section className="mx-auto max-w-2xl px-5 py-16 md:px-8">
        <div className="space-y-6 text-lg leading-relaxed text-muted-foreground">
          <p>No refund once the final file has been generated and downloaded.</p>
          <p>
            If the AI generation fails or the file is wrong, we will regenerate it free, or refund you before delivery.
          </p>
          <p>2 free revisions are included with every product.</p>
          <p>
            Questions? Email us at{" "}
            <a href="mailto:meet.withmuhammad1@gmail.com" className="font-semibold text-primary underline">
              meet.withmuhammad1@gmail.com
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
