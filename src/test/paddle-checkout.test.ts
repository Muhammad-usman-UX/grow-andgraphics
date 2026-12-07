import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { pricingPlans } from '@/lib/pricing';
import { PADDLE_PRICE_IDS } from '@/lib/paddle';
import { parsePaddleSignature, verifyPaddleWebhook } from '@/lib/paddle-webhook';

describe('Paddle Sandbox checkout', () => {
  it('maps every pricing plan to its Sandbox Price ID', () => {
    expect(Object.keys(PADDLE_PRICE_IDS).sort()).toEqual(['lifetime', 'monthly', 'weekly', 'yearly']);
    for (const plan of pricingPlans) {
      expect(PADDLE_PRICE_IDS[plan.slug]).toBe(plan.paddlePriceId);
    }
    expect(PADDLE_PRICE_IDS['weekly']).toBe('pri_01m980egtehex6255fkm6dhq6m');
    expect(PADDLE_PRICE_IDS['monthly']).toBe('pri_01m980ep2sa22g5d8zjard6ac3');
    expect(PADDLE_PRICE_IDS['yearly']).toBe('pri_01m980epjpcrn2p3pyt8y684zv');
    expect(PADDLE_PRICE_IDS['lifetime']).toBe('pri_01m980eq12v4fafyh27xzm7pdh');
  });

  it('uses env for the client token, not a hardcoded value', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const source = readFileSync(join(process.cwd(), 'src/lib/paddle.ts'), 'utf8');
    expect(source).toContain('VITE_PADDLE_CLIENT_TOKEN');
    expect(source).not.toMatch(/test_[A-Za-z0-9]{27}/);
  });
});

describe('Paddle webhook signature', () => {
  const secret = 'test-webhook-secret';
  const rawBody = JSON.stringify({ event_type: 'transaction.completed', event_id: 'evt_test' });
  const timestamp = '1712345678';
  const signature = createHmac('sha256', secret).update(`${timestamp}:${rawBody}`).digest('hex');
  const header = `ts=${timestamp};h1=${signature}`;

  it('parses the Paddle-Signature header', () => {
    expect(parsePaddleSignature(header)).toEqual({ timestamp, signature });
    expect(parsePaddleSignature(null)).toBeNull();
    expect(parsePaddleSignature('bad-header')).toBeNull();
  });

  it('accepts a correctly signed event', async () => {
    await expect(verifyPaddleWebhook(rawBody, header, secret)).resolves.toBe(true);
  });

  it('rejects a tampered body, a wrong secret, and a missing header', async () => {
    await expect(verifyPaddleWebhook(rawBody + 'x', header, secret)).resolves.toBe(false);
    await expect(verifyPaddleWebhook(rawBody, header, 'wrong-secret')).resolves.toBe(false);
    await expect(verifyPaddleWebhook(rawBody, null, secret)).resolves.toBe(false);
    await expect(verifyPaddleWebhook(rawBody, header, '')).resolves.toBe(false);
  });
});
