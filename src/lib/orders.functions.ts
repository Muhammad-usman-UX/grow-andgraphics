import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AGENT_HELP_PRICE_PKR, getProduct, isBuyable } from "@/lib/products";

const checkoutSchema = z.object({
  slug: z.string().min(1).max(100),
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{6,18}$/, "Please enter a valid WhatsApp number")
    .max(20),
  agentHelp: z.boolean(),
  agreedToRefundPolicy: z.literal(true),
});

export const createCheckout = createServerFn({ method: "POST" })
  .inputValidator((data) => checkoutSchema.parse(data))
  .handler(async ({ data }) => {
    const product = getProduct(data.slug);
    if (!product || !isBuyable(product)) throw new Error("This product can't be purchased.");

    const total = product.pricePkr! + (data.agentHelp ? AGENT_HELP_PRICE_PKR : 0);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        product_slug: product.slug,
        product_name: product.name,
        price_pkr: product.pricePkr!,
        agent_help: data.agentHelp,
        total_pkr: total,
        customer_name: data.name,
        customer_email: data.email,
        customer_whatsapp: data.whatsapp,
      })
      .select("id, access_token")
      .single();
    if (error || !order) throw new Error("Could not create the order. Please try again.");

    const origin = new URL(getRequest().url).origin;
    const { createCheckoutSession } = await import("@/lib/payments.server");
    const session = await createCheckoutSession({
      orderId: order.id,
      productName: data.agentHelp ? `${product.name} + Agent Help` : product.name,
      totalPkr: total,
      customerEmail: data.email,
      successUrl: `${origin}/order/${order.access_token}?thanks=1`,
      cancelUrl: `${origin}/checkout/${product.slug}`,
    });

    await supabaseAdmin.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
    return { url: session.url };
  });

const tokenSchema = z.object({ token: z.string().trim().min(32).max(128) });

/**
 * Public, but the unguessable token IS the credential. Returns the order only
 * once payment is confirmed — before that it behaves like the link doesn't exist.
 */
export const getOrderByToken = createServerFn({ method: "GET" })
  .inputValidator((data) => tokenSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, product_name, price_pkr, agent_help, total_pkr, customer_name, payment_status, order_status, created_at")
      .eq("access_token", data.token)
      .eq("payment_status", "paid")
      .maybeSingle();
    if (!order) return null;
    return {
      id: order.id,
      productName: order.product_name,
      pricePkr: order.price_pkr,
      agentHelp: order.agent_help,
      totalPkr: order.total_pkr,
      customerName: order.customer_name,
      orderStatus: order.order_status,
      createdAt: order.created_at,
    };
  });

async function requireAdmin(supabase: unknown, userId: string) {
  const client = supabase as { rpc: (fn: string, args: Record<string, string>) => Promise<{ data: unknown }> };
  const { data: isAdmin } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden");
}

export const listOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("orders")
      .select(
        "id, product_name, price_pkr, agent_help, total_pkr, customer_name, customer_email, customer_whatsapp, payment_status, order_status, created_at",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error("Could not load orders.");
    return data;
  });

const statusSchema = z.object({
  id: z.string().uuid(),
  orderStatus: z.enum(["New", "In progress", "Delivered", "Cancelled"]),
});

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => statusSchema.parse(data))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("orders")
      .update({ order_status: data.orderStatus })
      .eq("id", data.id);
    if (error) throw new Error("Could not update the order.");
    return { ok: true };
  });
