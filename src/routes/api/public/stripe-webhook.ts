import { createFileRoute } from "@tanstack/react-router";
import { verifyWebhook } from "@/lib/payments.server";

export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const event = await verifyWebhook(rawBody, request.headers.get("stripe-signature"));
        if (!event) return new Response("Invalid signature", { status: 401 });

        // The ONLY place an order is marked paid — never from the browser.
        if (event.type === "checkout.session.completed" && event.orderId && event.paid) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          await supabaseAdmin
            .from("orders")
            .update({ payment_status: "paid" })
            .eq("id", event.orderId)
            .eq("payment_status", "pending");
        }
        return Response.json({ received: true });
      },
    },
  },
});
