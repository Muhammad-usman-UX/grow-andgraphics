/**
 * Resend email helpers. Messages are persisted before sending, and every send
 * safely becomes a no-op until RESEND_API_KEY is configured.
 */
export type EmailResult = { sent: true } | { sent: false; reason: 'not_configured' | 'failed' };

// Resend test sender only delivers to the Resend account owner.
// Switch back to meet.withmuhammad1@gmail.com after verifying a domain in Resend.
export const ADMIN_EMAIL = 'usmanahmmed345@gmail.com';
export const DEFAULT_SENDER = 'Grow & Graphics <onboarding@resend.dev>';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<EmailResult> {
  const key = process.env['RESEND_API_KEY'];
  if (!key) return { sent: false, reason: 'not_configured' };

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env['RESEND_FROM'] || DEFAULT_SENDER,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      }),
    });
    return response.ok ? { sent: true } : { sent: false, reason: 'failed' };
  } catch {
    return { sent: false, reason: 'failed' };
  }
}

const SITE_URL = 'https://growandgraphics.usmanahmmed345.workers.dev';

export function orderLink(token: string) {
  return `${SITE_URL}/order/${token}`;
}

function shell(title: string, bodyHtml: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px"><h1 style="font-size:22px;color:#0f2a43">${escapeHtml(title)}</h1>${bodyHtml}<p>— Grow &amp; Graphics</p></div>`;
}

function button(link: string, label: string) {
  return `<p style="margin:28px 0"><a href="${escapeHtml(link)}" style="background:#0f2a43;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">${escapeHtml(label)}</a></p><p style="color:#5b6b7a;font-size:13px">If the button doesn't work, copy this link into your browser:<br>${escapeHtml(link)}</p>`;
}

export function draftReadyEmail(options: { name: string; productName: string; productSlug?: string; token: string }) {
  const link = orderLink(options.token);
  const isAudit = options.productSlug === 'ui-ux-audit';
  const deliverable = isAudit ? 'audit report' : 'first draft';
  const title = isAudit ? 'Your audit report is ready to review' : 'Your first draft is ready to review';
  const text = `Hi ${options.name},\n\nYour ${deliverable} for ${options.productName} is ready to review.\n\nOpen your private order page to preview it, then approve it or request changes:\n${link}\n\n— Grow & Graphics`;
  const html = shell(title, `<p>Hi ${escapeHtml(options.name)},</p><p>Your ${deliverable} for <strong>${escapeHtml(options.productName)}</strong> is ready. Open your private order page to preview it, then approve it or request changes.</p>${button(link, isAudit ? 'Review your audit report' : 'Review your draft')}`);
  return { subject: `${title} - Grow & Graphics`, html, text };
}

export function finalDeliveredEmail(options: { name: string; productName: string; token: string }) {
  const link = orderLink(options.token);
  const text = `Hi ${options.name},\n\nYour ${options.productName} is delivered. Download your final files from your private order page:\n${link}\n\nOnce you have downloaded them, please leave a review — it helps the studio a lot.\n\n— Grow & Graphics`;
  const html = shell('Your design is delivered', `<p>Hi ${escapeHtml(options.name)},</p><p>Your <strong>${escapeHtml(options.productName)}</strong> is delivered. Download your final files from your private order page.</p>${button(link, 'Download your final files')}<p>Once you have downloaded them, please leave a review. It helps the studio a lot.</p>`);
  return { subject: 'Your design is delivered - Grow & Graphics', html, text };
}

export function revisionRequestedEmail(options: { name: string; productName: string; token: string }) {
  const link = orderLink(options.token);
  const text = `Hi ${options.name},\n\nWe are reworking your ${options.productName} draft. We will let you know when the new version is ready to review:\n${link}\n\n— Grow & Graphics`;
  const html = shell('We are reworking your draft', `<p>Hi ${escapeHtml(options.name)},</p><p>We are reworking your <strong>${escapeHtml(options.productName)}</strong> draft. We will let you know when the new version is ready to review.</p>${button(link, 'View your order')}`);
  return { subject: 'We are reworking your draft - Grow & Graphics', html, text };
}

export function adminNewOrderEmail(options: { name: string; productName: string; token: string }) {
  const link = orderLink(options.token);
  const text = `A new free ${options.productName} project was started by ${options.name}.\n\nOpen the private order page:\n${link}\n\nAdmin dashboard: ${SITE_URL}/admin\n\n— Grow & Graphics`;
  const html = shell(`New project: ${options.productName}`, `<p>A new free <strong>${escapeHtml(options.productName)}</strong> project was started by <strong>${escapeHtml(options.name)}</strong>.</p>${button(link, 'Open the project')}<p><a href="${SITE_URL}/admin">Open the admin dashboard</a></p>`);
  return { subject: `New project: ${options.productName} for ${options.name}`, html, text };
}

export function adminBriefEmail(options: { name: string; productName: string; token: string }) {
  const link = orderLink(options.token);
  const text = `${options.name} submitted project details for ${options.productName}.\n\nOpen the private order page:\n${link}\n\nAdmin dashboard: ${SITE_URL}/admin\n\n— Grow & Graphics`;
  const html = shell(`Project details submitted: ${options.productName}`, `<p><strong>${escapeHtml(options.name)}</strong> submitted the project details for <strong>${escapeHtml(options.productName)}</strong>.</p>${button(link, 'Open the project')}<p><a href="${SITE_URL}/admin">Open the admin dashboard</a></p>`);
  return { subject: `Details submitted: ${options.productName} for ${options.name}`, html, text };
}

export function adminReviewEmail(options: { name: string; productName: string; rating: number; token: string }) {
  const link = orderLink(options.token);
  const text = `${options.name} left a ${options.rating} star review for ${options.productName}. It is waiting for approval.\n\nOpen the private order page:\n${link}\n\nAdmin dashboard: ${SITE_URL}/admin\n\n— Grow & Graphics`;
  const html = shell(`New review: ${options.rating} stars for ${options.productName}`, `<p><strong>${escapeHtml(options.name)}</strong> left a <strong>${options.rating} star</strong> review for <strong>${escapeHtml(options.productName)}</strong>. It is waiting for approval in the admin dashboard.</p>${button(link, 'Open the project')}<p><a href="${SITE_URL}/admin">Open the admin dashboard</a></p>`);
  return { subject: `New review: ${options.rating} stars for ${options.productName}`, html, text };
}

export function contactMessageEmail(options: { name: string; email: string; whatsapp?: string | null; topic?: string | null; message: string }) {
  const text = `New contact message from ${options.name} (${options.email}).\n\nTopic: ${options.topic || 'Not given'}\nWhatsApp: ${options.whatsapp || 'Not given'}\n\n${options.message}\n\nReply in the admin dashboard: ${SITE_URL}/admin`;
  const html = shell(`New contact message from ${options.name}`, `<p><strong>${escapeHtml(options.name)}</strong> (${escapeHtml(options.email)}) sent a message from the Contact page.</p><p>Topic: ${escapeHtml(options.topic || 'Not given')}<br>WhatsApp: ${escapeHtml(options.whatsapp || 'Not given')}</p><p style="white-space:pre-wrap">${escapeHtml(options.message)}</p><p><a href="${SITE_URL}/admin">Open the admin dashboard</a></p>`);
  return { subject: `New contact message from ${options.name}`, html, text };
}

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function orderConfirmedEmail(options: { productName: string; transactionId?: string | undefined; token?: string | undefined }) {
  const title = 'Your order is confirmed';
  const text = `Hi,\n\nYour order for ${options.productName} is confirmed. Thank you for buying from Grow & Graphics.\n\nNext step: open your private order page and fill the project details form, like our free products. Then our AI creates 4 sample versions, the studio reviews and approves them, and the rest of your order is completed after that.${options.transactionId ? `\n\nTransaction: ${options.transactionId}` : ''}\n\nQuestions? Reply to this email or message us on WhatsApp.\n\n- Grow & Graphics`;
  const html = shell(title, `<p>Hi,</p><p>Your order for <strong>${escapeHtml(options.productName)}</strong> is confirmed. Thank you for buying from Grow &amp; Graphics.</p><p>Next step: open your private order page and fill the project details form. Then our AI creates 4 sample versions, the studio reviews and approves them, and <strong>the rest of your order is completed after that</strong>.</p>${options.token ? button(orderLink(options.token), 'Fill your project details') : ''}${options.transactionId ? `<p style="color:#5b6b7a;font-size:13px">Transaction: ${escapeHtml(options.transactionId)}</p>` : ''}<p>Questions? Reply to this email or message us on WhatsApp.</p>`);
  return { subject: 'Your order is confirmed - Grow & Graphics', html, text };
}

export function adminSaleEmail(options: { productName: string; customerEmail?: string | undefined; transactionId?: string | undefined; eventType: string }) {
  const text = `New Paddle sale: ${options.productName}.\n\nEvent: ${options.eventType}\nCustomer: ${options.customerEmail || 'not given'}\nTransaction: ${options.transactionId || 'not given'}\n\nPrepare the files and email the customer when ready.\nAdmin: ${SITE_URL}/admin`;
  const html = shell('New sale', `<p>New Paddle sale: <strong>${escapeHtml(options.productName)}</strong>.</p><p>Event: ${escapeHtml(options.eventType)}<br>Customer: ${escapeHtml(options.customerEmail || 'not given')}<br>Transaction: ${escapeHtml(options.transactionId || 'not given')}</p><p>Prepare the files and email the customer when ready.</p><p><a href="${SITE_URL}/admin">Open the admin dashboard</a></p>`);
  return { subject: `New sale: ${options.productName} - Grow & Graphics`, html, text };
}
