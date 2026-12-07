/**
 * Paddle webhook signature verification (Paddle Billing).
 *
 * Paddle sends a `Paddle-Signature` header like `ts=1712345678;h1=<hex>`,
 * where h1 is HMAC-SHA256 of `${ts}:${rawBody}` keyed with the webhook
 * secret. Verified with Web Crypto so this works in Node and in the
 * Cloudflare Worker the site runs on. No access is ever granted here:
 * verification only proves the event really came from Paddle.
 */

export interface PaddleSignature {
  timestamp: string;
  signature: string;
}

export function parsePaddleSignature(header: string | null): PaddleSignature | null {
  if (!header) return null;
  const parts = Object.fromEntries(
    header.split(";").map((part) => {
      const [key, ...rest] = part.split("=");
      return [key?.trim(), rest.join("=").trim()];
    }),
  );
  if (!parts.ts || !parts.h1) return null;
  return { timestamp: parts.ts, signature: parts.h1 };
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export async function verifyPaddleWebhook(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): Promise<boolean> {
  const parsed = parsePaddleSignature(signatureHeader);
  if (!parsed || !secret) return false;
  const expectedBytes = hexToBytes(parsed.signature);
  if (!expectedBytes) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${parsed.timestamp}:${rawBody}`),
  );
  return timingSafeEqual(new Uint8Array(signed), expectedBytes);
}
