import { initializePaddle, type Paddle } from "@paddle/paddle-js";

/**
 * Paddle Sandbox checkout for Grow & Graphics.
 *
 * The client-side token is public by Paddle design (it only opens
 * checkouts and previews prices), but it is still never hardcoded in
 * source. It comes from import.meta.env.VITE_PADDLE_CLIENT_TOKEN,
 * set in Lovable Secrets for the live site and in a local .env.local
 * file (gitignored) for local testing. The Paddle API key is server
 * only and must never be used here.
 */

export const PADDLE_PRICE_IDS: Record<string, string> = {
  weekly: "pri_01m980egtehex6255fkm6dhq6m",
  monthly: "pri_01m980ep2sa22g5d8zjard6ac3",
  yearly: "pri_01m980epjpcrn2p3pyt8y684zv",
  lifetime: "pri_01m980eq12v4fafyh27xzm7pdh",
};

export function getPaddleClientToken(): string | undefined {
  return import.meta.env['VITE_PADDLE_CLIENT_TOKEN'] as string | undefined;
}

export function isPaddleConfigured(): boolean {
  return Boolean(getPaddleClientToken());
}

let lastCheckoutLabel = "";
let paddlePromise: Promise<Paddle | undefined> | null = null;

export function getPaddle(): Promise<Paddle | undefined> {
  if (!paddlePromise) {
    const token = getPaddleClientToken();
    if (!token) {
      paddlePromise = Promise.resolve(undefined);
      return paddlePromise;
    }
    paddlePromise = initializePaddle({
      token,
      environment: "sandbox",
      eventCallback: (event) => {
        if (event.name !== "checkout.completed") return;
        const data = event.data as unknown as {
          transaction_id?: string;
          subscription_id?: string;
          customer?: { email?: string };
          items?: Array<{ price_name?: string; product?: { name?: string } }>;
        };
        const email = data.customer?.email;
        if (!email) return;
        const productName = lastCheckoutLabel || data.items?.[0]?.product?.name || data.items?.[0]?.price_name || "Grow & Graphics order";
        void fetch("/api/public/order-confirmation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, productName, transactionId: data.transaction_id, subscriptionId: data.subscription_id }),
        }).then(async (r) => {
          const result = await r.json().catch(() => null) as { token?: string } | null;
          if (result?.token) window.location.href = `/order/${result.token}`;
        }).catch(() => undefined);
      },
    }).catch(() => undefined);
  }
  return paddlePromise;
}

export async function openPlanCheckout(planSlug: string): Promise<boolean> {
  lastCheckoutLabel = `Grow & Graphics ${planSlug[0]?.toUpperCase()}${planSlug.slice(1)} plan`;
  const priceId = PADDLE_PRICE_IDS[planSlug];
  if (!priceId) return false;
  const paddle = await getPaddle();
  if (!paddle) return false;
  paddle.Checkout.open({
    items: [{ priceId, quantity: 1 }],
  });
  return true;
}

export async function openProductCheckout(priceId: string, productName = ""): Promise<boolean> {
  lastCheckoutLabel = productName;
  const paddle = await getPaddle();
  if (!paddle) return false;
  paddle.Checkout.open({ items: [{ priceId, quantity: 1 }] });
  return true;
}
