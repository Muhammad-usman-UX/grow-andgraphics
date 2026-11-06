/**
 * Payments — ALL payment-provider code lives in this one file.
 *
 * Currently Stripe (TEST mode key expected). When the business switches to
 * Safepay or PayFast for live payments in Pakistan, only this file changes:
 * keep the two exported functions' signatures and swap the internals.
 */

const STRIPE_API = "https://api.stripe.com/v1";

function stripeKey(): string {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Payments are not configured yet.");
  return key;
}

export interface CheckoutSessionResult {
  id: string;
  url: string;
}

/** Create a hosted checkout session and return the URL to send the customer to. */
export async function createCheckoutSession(opts: {
  orderId: string;
  productName: string;
  totalPkr: number;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<CheckoutSessionResult> {
  const body = new URLSearchParams({
    mode: "payment",
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
    customer_email: opts.customerEmail,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "pkr",
    "line_items[0][price_data][unit_amount]": String(Math.round(opts.totalPkr * 100)),
    "line_items[0][price_data][product_data][name]": opts.productName,
    "metadata[order_id]": opts.orderId,
  });
  const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const data = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !data.id || !data.url) {
    throw new Error(data.error?.message ?? "The payment provider rejected the checkout.");
  }
  return { id: data.id, url: data.url };
}

export interface PaymentEvent {
  type: string;
  orderId?: string | undefined;
  paid: boolean;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Verify a Stripe webhook signature and parse the event.
 * Returns null when the signature is missing, stale, or invalid.
 */
export async function verifyWebhook(rawBody: string, signatureHeader: string | null): Promise<PaymentEvent | null> {
  const secret = process.env["STRIPE_WEBHOOK_SECRET"];
  if (!secret || !signatureHeader) return null;

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => kv.split("=", 2) as [string, string]),
  );
  const timestamp = parts["t"];
  const signature = parts["v1"];
  if (!timestamp || !signature) return null;

  // Reject events older than 5 minutes to block replay attacks.
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return null;

  const expected = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  if (!timingSafeEqual(expected, signature)) return null;

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: { object?: { metadata?: { order_id?: string }; payment_status?: string } };
  };
  if (!event.type) return null;
  return {
    type: event.type,
    orderId: event.data?.object?.metadata?.order_id,
    paid: event.data?.object?.payment_status === "paid",
  };
}
