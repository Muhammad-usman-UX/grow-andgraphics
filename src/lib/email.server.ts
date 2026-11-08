/**
 * Transactional email via Resend. Paused-safe: when RESEND_API_KEY is not
 * configured every send resolves { sent: false, reason: 'not_configured' }
 * instead of throwing, so the order flow works before email is switched on.
 */

export type EmailResult = { sent: true } | { sent: false; reason: 'not_configured' | 'failed' };

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(opts: SendEmailOptions): Promise<EmailResult> {
  const key = process.env['RESEND_API_KEY'];
  if (!key) return { sent: false, reason: 'not_configured' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env['RESEND_FROM'] || 'Grow & Graphics <onboarding@resend.dev>',
        to: opts.to,
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
    });
    if (!res.ok) return { sent: false, reason: 'failed' };
    return { sent: true };
  } catch {
    return { sent: false, reason: 'failed' };
  }
}

const SITE_URL = 'https://grow-andgraphics.lovable.app';

export function draftReadyEmail(opts: { name: string; productName: string; token: string }) {
  const link = `${SITE_URL}/order/${opts.token}`;
  const text = `Hi ${opts.name},\n\nYour first draft for ${opts.productName} is ready to review.\n\nOpen your private order page to preview it, then approve the draft or request changes:\n${link}\n\n— Grow & Graphics`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px">
      <h1 style="font-size:22px;color:#0f2a43">Your first draft is ready to review</h1>
      <p>Hi ${escapeHtml(opts.name)},</p>
      <p>Your first draft for <strong>${escapeHtml(opts.productName)}</strong> is ready. Open your private order page to preview it, then approve the draft or request changes.</p>
      <p style="margin:28px 0">
        <a href="${link}" style="background:#0f2a43;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Review your draft</a>
      </p>
      <p style="color:#5b6b7a;font-size:13px">If the button doesn't work, copy this link into your browser:<br>${link}</p>
      <p>— Grow &amp; Graphics</p>
    </div>`;
  return { subject: 'Your first draft is ready to review - Grow & Graphics', html, text };
}

export function adminDraftEmail(opts: { productName: string; customerName: string }) {
  const text = `A new ${opts.productName} draft for ${opts.customerName} is waiting for your review in the admin dashboard: ${SITE_URL}/admin`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px">
      <h1 style="font-size:22px;color:#0f2a43">A new draft is waiting for review</h1>
      <p>A new <strong>${escapeHtml(opts.productName)}</strong> draft for ${escapeHtml(opts.customerName)} is ready.</p>
      <p style="margin:28px 0">
        <a href="${SITE_URL}/admin" style="background:#0f2a43;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Open the admin dashboard</a>
      </p>
      <p>— Grow &amp; Graphics</p>
    </div>`;
  return { subject: `New draft to review: ${opts.productName} for ${opts.customerName}`, html, text };
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
