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
    }).catch(() => undefined);
  }
  return paddlePromise;
}

export async function openPlanCheckout(planSlug: string): Promise<boolean> {
  const priceId = PADDLE_PRICE_IDS[planSlug];
  if (!priceId) return false;
  const paddle = await getPaddle();
  if (!paddle) return false;
  paddle.Checkout.open({
    items: [{ priceId, quantity: 1 }],
  });
  return true;
}

export async function openProductCheckout(priceId: string): Promise<boolean> {
  const paddle = await getPaddle();
  if (!paddle) return false;
  paddle.Checkout.open({ items: [{ priceId, quantity: 1 }] });
  return true;
}
