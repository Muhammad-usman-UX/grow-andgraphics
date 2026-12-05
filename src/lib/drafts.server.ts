/**
 * AI first-draft generation for free launch orders.
 * Images (logo / post / banner) go through the Lovable AI Gateway image model;
 * UI/UX audits go through the chat model and are rendered into a PDF report.
 * Drafts are stored in the private order-deliveries bucket and are never shown
 * to the client until an admin approves them.
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { decode, encode } from 'fast-png';
import jpeg from 'jpeg-js';
import { zipSync } from 'fflate';
import { createParser } from 'eventsource-parser';
import { outputSize } from './order-rules';
import { buildLogoConceptPrompt, logoConceptNumberFromFileName } from './draft-selection';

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
        'Create a polished, clean vector-style brand mark with no mockup or watermark.',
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

class GatewayError extends Error { constructor(message:string,public status:number){super(message);} }
async function checkResponse(res:Response){if(!res.ok){const body=await res.json().catch(()=>({}));throw new GatewayError(body.error?.message||body.message||`AI generation failed (${res.status})`,res.status);}}
async function generateImageBytes(prompt:string,apiKey:string,slug:string,size?:string,reference?:Blob):Promise<Uint8Array>{
 const dimensions=slug==='facebook-banner'?'1536x1024':size==='story'?'1024x1792':'1024x1024';
 const settings={model:IMAGE_MODEL,prompt,size:dimensions,quality:'medium',background:slug==='logo-design'?'transparent':'opaque',output_format:'png',stream:true,partial_images:1};
 let body:BodyInit;let headers:Record<string,string>={Authorization:`Bearer ${apiKey}`};
 if(reference){const form=new FormData();for(const [k,v] of Object.entries(settings))form.set(k,String(v));form.set('image',reference,'reference.png');body=form;}else{body=JSON.stringify(settings);headers['Content-Type']='application/json';}
 const res=await fetch(`${GATEWAY_BASE}/images/${reference?'edits':'generations'}`,{method:'POST',headers,body});await checkResponse(res);
 if(!res.body)throw new Error('Image response was empty');let final='';let error='';
 const parser=createParser({onEvent(event){const payload=JSON.parse(event.data);const type=event.event||payload.type;if(type==='error'||payload.type==='error')error=payload.error?.message||'Image generation failed';if(type==='image_generation.completed'||type==='image_edit.completed')final=payload.b64_json||'';}});
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();for(;;){const {done,value}=await reader.read();if(done)break;parser.feed(value);}
 if(error)throw new GatewayError(error,403);if(!final)throw new Error('Image stream ended without a completed image');
 return Uint8Array.from(atob(final),c=>c.charCodeAt(0));
}
function imageFiles(bytes:Uint8Array,width:number,height:number){
 const image=decode(bytes);const rgba=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const source=(Math.min(image.height-1,Math.floor(y*image.height/height))*image.width+Math.min(image.width-1,Math.floor(x*image.width/width)))*image.channels;const target=(y*width+x)*4;rgba[target]=Number(image.data[source]);rgba[target+1]=Number(image.data[source+1]);rgba[target+2]=Number(image.data[source+2]);rgba[target+3]=image.channels===4?Number(image.data[source+3]):255;}
 const png=encode({width,height,data:rgba,channels:4});const opaque=new Uint8Array(rgba);
 for(let i=0;i<opaque.length;i+=4){const alpha=(rgba[i+3]??255)/255;for(let c=0;c<3;c++)opaque[i+c]=Math.round((rgba[i+c]??0)*alpha+255*(1-alpha));opaque[i+3]=255;}
 return {png,jpg:jpeg.encode({width,height,data:opaque},90).data};
}

async function generateAuditText(prompt: string, apiKey: string): Promise<string> {
  const res = await fetch(`${GATEWAY_BASE}/responses`, {
    method: 'POST',
    headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK':'fetch', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: CHAT_MODEL,
      input: prompt,
      reasoning: { effort: 'low', summary:'auto' },
      include:['reasoning.encrypted_content'],
      store: false,
      stream: true,
    }),
  });
  await checkResponse(res);
  if(!res.body)throw new Error('Audit response was empty');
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
    for (const rawLine of text.replace(/[^\x20-\x7E\n]/g,' ').split('\n')) {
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
export async function runDraftGeneration(orderId: string, opts?: { note?: string; promptOverride?: string | undefined; targetDraftId?: string | undefined }): Promise<DraftResult> {
  const apiKey = process.env['LOVABLE_API_KEY'];
  if (!apiKey) throw new Error('AI generation is not configured');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select('id, product_slug, product_name, brief, reference_file_path, generation_count')
    .eq('id', orderId)
    .single();
  if (error || !order) throw new Error('Order not found');
  const brief = (order.brief ?? {}) as Brief;
  const prompt = opts?.promptOverride?.trim() || buildDraftPrompt(order.product_slug, brief, opts?.note);
  const fullPrompt = prompt + (opts?.note ? '\nRequired changes: '+opts.note : '') + '\nAll client answers (use only these facts): ' + JSON.stringify(brief) + (order.product_slug === 'ui-ux-audit' ? '\nYou have not browsed this website. Clearly label the report as a brief-based assessment, not verified findings. Do not invent screenshots or claim to have tested the site.' : '');
  const generationRound = order.generation_count + 1;
  if (generationRound > 3) throw new Error('This order has reached its regeneration limit.');

  let targetDraft: { id: string; file_name: string } | null = null;
  if (opts?.targetDraftId) {
    const { data: selectedDraft, error: selectedError } = await supabaseAdmin
      .from('order_drafts')
      .select('id, file_name')
      .eq('id', opts.targetDraftId)
      .eq('order_id', orderId)
      .maybeSingle();
    if (selectedError || !selectedDraft) throw new Error('Select one draft first.');
    targetDraft = selectedDraft;
  }

  let reference: Blob | undefined;
  if (order.reference_file_path) {
    const referenceResult = await supabaseAdmin.storage.from('order-deliveries').download(order.reference_file_path);
    reference = referenceResult.data ?? undefined;
  }

  const artifacts: Array<{ path: string; fileName: string; prompt: string; bundlePath: string }> = [];
  const conceptNumbers = order.product_slug === 'logo-design'
    ? targetDraft
      ? [logoConceptNumberFromFileName(targetDraft.file_name) ?? 1]
      : [1, 2, 3, 4]
    : [null];

  for (const conceptNumber of conceptNumbers) {
    const artifactPrompt = conceptNumber === null ? fullPrompt : buildLogoConceptPrompt(fullPrompt, conceptNumber);
    let bytes: Uint8Array;
    let ext: string;
    let contentType: string;
    let bundle: Uint8Array | undefined;

    if (order.product_slug === 'ui-ux-audit') {
      const report = await generateAuditText(artifactPrompt, apiKey);
      bytes = await buildAuditPdf(order.product_name, brief['url'] ?? '', report);
      ext = 'pdf';
      contentType = 'application/pdf';
    } else {
      const generated = await generateImageBytes(artifactPrompt, apiKey, order.product_slug, brief['size'], reference);
      const [width, height] = outputSize(order.product_slug, brief['size']);
      const files = imageFiles(generated, width, height);
      bytes = files.png;
      bundle = zipSync(conceptNumber === null
        ? { 'design.png': files.png, 'design.jpg': files.jpg }
        : { [`concept-${conceptNumber}.png`]: files.png, [`concept-${conceptNumber}.jpg`]: files.jpg });
      ext = 'png';
      contentType = 'image/png';
    }

    const stem = conceptNumber === null
      ? order.product_slug
      : `logo-design-concept-${conceptNumber}`;
    const path = `${orderId}/${stem}-v${generationRound}.${ext}`;
    const fileName = conceptNumber === null
      ? `${order.product_slug}-draft-v${generationRound}.${ext}`
      : `${stem}-v${generationRound}.${ext}`;
    const bundlePath = bundle
      ? `${orderId}/${conceptNumber === null ? `${order.product_slug}-files-v${generationRound}.zip` : `${stem}-files-v${generationRound}.zip`}`
      : path;

    const { error: uploadError } = await supabaseAdmin.storage.from('order-deliveries').upload(path, bytes, {
      contentType,
      upsert: true,
    });
    if (uploadError) throw new Error('Could not save the draft file');
    if (bundle) {
      const { error: bundleError } = await supabaseAdmin.storage.from('order-deliveries').upload(bundlePath, bundle, {
        contentType: 'application/zip',
        upsert: true,
      });
      if (bundleError) throw new Error('Could not save download files');
    }
    artifacts.push({ path, fileName, prompt: artifactPrompt, bundlePath });
  }

  for (const artifact of artifacts) {
    if (targetDraft) {
      const { error: updateDraftError } = await supabaseAdmin
        .from('order_drafts')
        .update({ version: generationRound, file_path: artifact.path, file_name: artifact.fileName, prompt: artifact.prompt, note: opts?.note ?? null })
        .eq('id', targetDraft.id)
        .eq('order_id', orderId);
      if (updateDraftError) throw new Error('Could not record the draft');
      continue;
    }

    const { data: existingDraft } = await supabaseAdmin
      .from('order_drafts')
      .select('id')
      .eq('order_id', orderId)
      .eq('version', generationRound)
      .eq('file_name', artifact.fileName)
      .maybeSingle();
    const draftResult = existingDraft
      ? await supabaseAdmin.from('order_drafts').update({ file_path: artifact.path, prompt: artifact.prompt, note: opts?.note ?? null }).eq('id', existingDraft.id)
      : await supabaseAdmin.from('order_drafts').insert({ order_id: orderId, version: generationRound, file_path: artifact.path, file_name: artifact.fileName, prompt: artifact.prompt, note: opts?.note ?? null });
    if (draftResult.error) throw new Error('Could not record the draft');
  }

  const firstArtifact = artifacts[0];
  if (!firstArtifact) throw new Error('No draft was generated.');
  const { error: updateError } = await supabaseAdmin
    .from('orders')
    .update({
      draft_file_path: firstArtifact.path,
      draft_file_name: firstArtifact.fileName,
      draft_prompt: fullPrompt,
      draft_bundle_path: firstArtifact.bundlePath,
      draft_bundle_name: firstArtifact.bundlePath.split('/').pop() || firstArtifact.fileName,
      generation_state: 'complete',
      generation_error: null,
      generation_lease_until: null,
      generation_count: generationRound,
      order_status: 'Draft Ready for Admin Review',
    })
    .eq('id', orderId);
  if (updateError) throw new Error('Could not update the order');

  return { path: firstArtifact.path, fileName: firstArtifact.fileName, prompt: firstArtifact.prompt, version: generationRound };
}
