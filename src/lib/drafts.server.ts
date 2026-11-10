/**
 * AI first-draft generation for free launch orders.
 * Images (logo / post / banner) go through the Lovable AI Gateway image model;
 * UI/UX audits go through the chat model and are rendered into a PDF report.
 * Drafts are stored in the private order-deliveries bucket and are never shown
 * to the client until an admin approves them.
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const GATEWAY_BASE = 'https://ai.gateway.lovable.dev/v1';
const IMAGE_MODEL = 'openai/gpt-image-2.5-sunburst';
const CHAT_MODEL = 'openai/gpt-6-astra';

export const ADMIN_NOTIFY_EMAIL = 'meet.withmuhammad1@gmail.com';

type Brief = Record<string, string>;

export function buildDraftPrompt(slug: string, brief: Brief, note?: string): string {
  let prompt: string;
  switch (slug) {
    case 'logo-design':
      prompt = [
        `Design a professional logo for "${brief['businessName']}"${brief['tagline'] ? ` (tagline: "${brief['tagline']}")` : ''}.`,
        `Industry: ${brief['industry']}. Style: ${brief['style']}. Colours the client likes: ${brief['colours']}.`,
        `The logo will be used: ${brief['usage']}.`,
        'Clean vector-style logo on a plain white background, centred, no mockup, no watermark, high quality.',
      ].join(' ');
      break;
    case 'instagram-post':
      prompt = [
        `Design an Instagram ${brief['size'] === 'story' ? 'story (1080x1920, portrait)' : 'post (1080x1080, square)'} graphic.`,
        `Headline text: "${brief['headline']}". Caption / offer: "${brief['caption']}".`,
        `Brand colours: ${brief['colours']}.`,
        'Modern social media design, bold readable typography, polished layout, no watermark.',
      ].join(' ');
      break;
    case 'facebook-banner':
      prompt = [
        `Design a Facebook page cover banner (820x312, wide landscape) for "${brief['businessName']}".`,
        `Headline text: "${brief['headline']}". Brand colours: ${brief['colours']}.`,
        'Professional wide banner design, readable typography, no watermark.',
      ].join(' ');
      break;
    default:
      prompt = [
        `You are a senior UI/UX auditor. Write a practical audit report for ${brief['url']}.`,
        `Area to audit: ${brief['auditArea']}. Client's main goal: ${brief['mainGoal']}.`,
        brief['problems'] ? `Problems the client already noticed: ${brief['problems']}.` : '',
        brief['targetUsers'] ? `Target users: ${brief['targetUsers']}.` : '',
        'Structure the report with clear headings: Summary, What works well, Key issues (ordered by priority), Quick wins, and Recommended next steps. Be specific and practical, written in plain English.',
      ].filter(Boolean).join(' ');
  }
  if (note) prompt += ` Revision note from the studio — address this in the new draft: ${note}`;
  return prompt;
}

async function generateImageBytes(prompt: string, apiKey: string): Promise<Uint8Array> {
  const res = await fetch(`${GATEWAY_BASE}/images/generations`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: IMAGE_MODEL, prompt }),
  });
  if (!res.ok) throw new Error(`Image generation failed (${res.status})`);
  const json = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
  const item = json.data?.[0];
  if (item?.b64_json) {
    const binary = atob(item.b64_json);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  if (item?.url) {
    const img = await fetch(item.url);
    if (!img.ok) throw new Error('Could not fetch the generated image');
    return new Uint8Array(await img.arrayBuffer());
  }
  throw new Error('The image model returned no image');
}

async function generateAuditText(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch(`${GATEWAY_BASE}/responses`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: CHAT_MODEL,
      input: prompt,
      reasoning: { effort: 'low' },
      store: false,
      stream: true,
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Audit generation failed (${res.status})`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';
    for (const frame of frames) {
      for (const line of frame.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const event = JSON.parse(payload) as { type?: string; delta?: string };
          if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') text += event.delta;
        } catch {
          // Incomplete JSON frame; ignore.
        }
      }
    }
  }
  if (!text.trim()) throw new Error('The audit model returned no report');
  return text;
}

async function buildAuditPdf(productName: string, url: string, report: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const navy = rgb(0.06, 0.16, 0.26);
  const ink = rgb(0.15, 0.18, 0.22);
  const margin = 56;
  const width = 595;
  const height = 842;
  const maxChars = 88;

  let page = doc.addPage([width, height]);
  let y = height - margin;
  const newPage = () => {
    page = doc.addPage([width, height]);
    y = height - margin;
  };
  const writeLine = (line: string, size: number, usedFont: typeof font, color = ink, gap = 6) => {
    if (y < margin + size) newPage();
    page.drawText(line, { x: margin, y, size, font: usedFont, color });
    y -= size + gap;
  };
  const writeWrapped = (text: string, size: number, usedFont: typeof font) => {
    for (const rawLine of text.split('\n')) {
      const line = rawLine.trimEnd();
      if (!line) {
        y -= size;
        if (y < margin) newPage();
        continue;
      }
      let rest = line;
      while (rest.length > maxChars) {
        let cut = rest.lastIndexOf(' ', maxChars);
        if (cut < 20) cut = maxChars;
        writeLine(rest.slice(0, cut), size, usedFont, ink, 3);
        rest = rest.slice(cut).trimStart();
      }
      writeLine(rest, size, usedFont, ink, 3);
    }
  };

  writeLine('Grow & Graphics', 20, bold, navy, 10);
  writeLine(`${productName} — first draft report`, 13, bold, ink, 4);
  writeLine(`Prepared for: ${url}`, 10, font, ink, 18);
  writeWrapped(report, 10.5, font);
  return doc.save();
}

export interface DraftResult {
  path: string;
  fileName: string;
  prompt: string;
  version: number;
}

/** Generates a draft for an order and stores it. Throws on failure; caller decides status handling. */
export async function runDraftGeneration(orderId: string, opts?: { note?: string; promptOverride?: string | undefined }): Promise<DraftResult> {
  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) throw new Error('AI generation is not configured');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select('id, product_slug, product_name, brief')
    .eq('id', orderId)
    .single();
  if (error || !order) throw new Error('Order not found');
  const brief = (order.brief ?? {}) as Brief;
  const prompt = opts?.promptOverride?.trim() || buildDraftPrompt(order.product_slug, brief, opts?.note);

  let bytes: Uint8Array;
  let ext: string;
  let contentType: string;
  if (order.product_slug === 'ui-ux-audit') {
    const report = await generateAuditText(prompt, apiKey);
    bytes = await buildAuditPdf(order.product_name, brief['url'] ?? '', report);
    ext = 'pdf';
    contentType = 'application/pdf';
  } else {
    bytes = await generateImageBytes(prompt, apiKey);
    ext = 'png';
    contentType = 'image/png';
  }

  const { count } = await supabaseAdmin
    .from('order_drafts')
    .select('id', { count: 'exact', head: true })
    .eq('order_id', orderId);
  const version = (count ?? 0) + 1;
  const fileName = `${order.product_slug}-draft-v${version}.${ext}`;
  const path = `${orderId}/${fileName}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from('order-deliveries')
    .upload(path, bytes, { contentType, upsert: false });
  if (uploadError) throw new Error('Could not save the draft file');

  const { error: insertError } = await supabaseAdmin
    .from('order_drafts')
    .insert({ order_id: orderId, version, file_path: path, file_name: fileName, prompt, note: opts?.note ?? null });
  if (insertError) throw new Error('Could not record the draft');

  const { error: updateError } = await supabaseAdmin
    .from('orders')
    .update({
      draft_file_path: path,
      draft_file_name: fileName,
      draft_prompt: prompt,
      order_status: 'Draft Ready for Admin Review',
    })
    .eq('id', orderId);
  if (updateError) throw new Error('Could not update the order');

  return { path, fileName, prompt, version };
}
