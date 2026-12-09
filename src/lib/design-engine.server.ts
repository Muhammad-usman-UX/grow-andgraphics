/**
 * Design engine for Workers AI drafts.
 *
 * AI image models garble text, so the AI only paints an abstract
 * background with NO text. Exact headline, business name and CTA are
 * typeset here as vector text, using standard design rules:
 * - 60-30-10 colour rule: dominant background, secondary panel, accent CTA
 * - One focal point, 3-level hierarchy: headline, support text, brand
 * - High contrast text chosen by luminance, generous whitespace
 * - Safe margins, Facebook profile-picture area kept clear
 * - Von Restorff effect: only the CTA uses the brightest accent
 * - Colour psychology in the background prompt per chosen colour
 */

type Brief = Record<string, string>;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [15, 42, 67];
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const luminance = (hex: string) => { const [r, g, b] = hexToRgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const textOn = (hex: string) => (luminance(hex) > 0.62 ? '#101828' : '#ffffff');
function shade(hex: string, f: number): string {
  const [r, g, b] = hexToRgb(hex);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `#${[c(r), c(g), c(b)].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

const COLOUR_PSYCHOLOGY: Record<string, string> = {
  '#0f2a43': 'deep navy trust and professionalism', '#0e7c7b': 'teal calm and balance',
  '#2ec4b6': 'fresh mint energy', '#001dfa': 'bold blue confidence', '#f2b705': 'gold optimism and premium quality',
  '#f4842c': 'orange enthusiasm and action', '#c0392b': 'red urgency and appetite',
  '#e75480': 'pink warmth and creativity', '#6c4fd8': 'purple imagination and luxury',
  '#2e7d32': 'green growth and health', '#111111': 'black elegance and power', '#ffffff': 'clean white simplicity',
};

export function parseBriefColours(brief: Brief): string[] {
  const list = (brief['colours'] ?? '').split(',').map(c => c.trim()).filter(c => /^#[0-9a-f]{6}$/i.test(c));
  const colours = list.length ? list.slice(0, 5) : ['#0f2a43', '#2ec4b6', '#f2b705'];
  // Colour harmony: derive a secondary tint and a warm accent so the
  // 60-30-10 rule works even when the client picks only one colour.
  if (colours.length === 1) colours.push(shade(colours[0]!, 0.3), '#f2b705');
  if (colours.length === 2) colours.push('#f2b705');
  return colours;
}

/** Typography by brand style: luxury serif, minimal light, bold heavy. */
function fontFor(brief: Brief): { family: string; headlineWeight: number } {
  switch ((brief['style'] ?? '').toLowerCase()) {
    case 'luxury': return { family: 'Georgia, Times New Roman, serif', headlineWeight: 700 };
    case 'minimal': return { family: 'Arial, Helvetica, sans-serif', headlineWeight: 600 };
    case 'playful': return { family: 'Comic Sans MS, Chalkboard SE, Arial, sans-serif', headlineWeight: 800 };
    case 'bold': return { family: 'Arial Black, Arial, Helvetica, sans-serif', headlineWeight: 900 };
    default: return { family: 'Arial, Helvetica, sans-serif', headlineWeight: 800 };
  }
}

function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars && line) { lines.push(line); line = w; if (lines.length === maxLines) break; }
    else line = (line + ' ' + w).trim();
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines.length ? lines : [''];
}

function textBlock(lines: string[], x: number, y: number, size: number, fill: string, weight = 800, anchor = 'start', spacing = 1.12, letterSpacing = 0, family = 'Arial, Helvetica, sans-serif'): string {
  return lines.map((l, i) => `<text x="${x}" y="${y + i * size * spacing}" font-family="${esc(family)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${letterSpacing}">${esc(l)}</text>`).join('');
}

async function aiBackground(ai: { run: (m: string, i: Record<string, unknown>) => Promise<unknown> } | undefined, colours: string[], concept: number, note: string, subject = ''): Promise<string> {
  if (!ai) return '';
  const moods = colours.map(c => COLOUR_PSYCHOLOGY[c.toLowerCase()] ?? 'modern brand colour').join(', ');
  const styles = ['soft flowing gradient waves with subtle geometric circles', 'minimal abstract shapes with generous empty space', 'dynamic diagonal light streaks and soft glow', 'elegant layered curves with fine grain texture'];
  try {
    const result = await ai.run('@cf/black-forest-labs/flux-1-schnell', {
      prompt: `Photorealistic premium design background with real world objects and icons related to ${subject || 'the brand'}: real products, tools, symbols and props arranged at the edges, ${styles[(concept - 1) % 4]}, colours ${colours.join(' ')}, mood ${moods}. Real materials, natural light, sharp detail, not abstract AI fluff. Absolutely no text, no letters, no words, no logo, clean empty centre area for headline text. ${note}`.slice(0, 900),
      steps: 4,
    }) as { image?: string };
    return result?.image ? `data:image/jpeg;base64,${result.image}` : '';
  } catch { return ''; }
}

interface Layout { w: number; h: number; headline: string; support: string; brand: string; cta: string; }

function renderDesign(slug: string, brief: Brief, concept: number, bg: string, transparent = false): string {
  const colours = parseBriefColours(brief);
  const primary = colours[0]!, secondary = colours[1] ?? shade(primary, 0.25), accent = colours[2] ?? colours[1] ?? '#f2b705';
  const isLogo = slug === 'logo-design';
  const layout: Layout = ['feed-starter-pack','story-highlight-covers','brand-book-kit','packaging-mockups','ledger-dashboard-kit'].includes(slug)
    ? { w: 1080, h: 1080, headline: brief['headline'] ?? brief['businessName'] ?? '', support: brief['caption'] ?? brief['subtext'] ?? '', brand: brief['businessName'] ?? 'Grow & Graphics', cta: brief['cta'] ?? '' }
    : slug === 'facebook-banner'
    ? { w: 1640, h: 624, headline: brief['headline'] ?? '', support: brief['subtext'] ?? '', brand: brief['businessName'] ?? '', cta: '' }
    : slug === 'instagram-post'
      ? brief['size'] === 'story'
        ? { w: 1080, h: 1920, headline: brief['headline'] ?? '', support: brief['caption'] ?? '', brand: brief['businessName'] ?? '', cta: brief['cta'] ?? '' }
        : { w: 1080, h: 1080, headline: brief['headline'] ?? '', support: brief['caption'] ?? '', brand: brief['businessName'] ?? '', cta: brief['cta'] ?? '' }
      : { w: 1200, h: 1200, headline: brief['logoText'] || brief['businessName'] || '', support: brief['tagline'] ?? '', brand: brief['businessName'] ?? '', cta: '' };
  const { w, h } = layout;
  const dark = concept !== 2 && !transparent; // variant 2 light, transparent has no background
  const bgColour = dark ? shade(primary, -0.25) : '#f7f8fa';
  const fg = dark ? '#ffffff' : '#101828';
  const muted = dark ? 'rgba(255,255,255,0.82)' : 'rgba(16,24,40,0.72)';
  const margin = Math.round(w * 0.08);
  const headlineSize = Math.round(Math.min(w, h) * (layout.headline.length > 42 ? 0.072 : layout.headline.length > 24 ? 0.088 : 0.105));
  const supportSize = Math.round(headlineSize * 0.42);
  const brandSize = Math.round(headlineSize * 0.36);
  const maxChars = Math.max(12, Math.floor((w - margin * 2) / (headlineSize * 0.56)));
  const headLines = wrap(layout.headline, maxChars, 3);
  const supportLines = layout.support ? wrap(layout.support, Math.floor(maxChars * 1.9), 2) : [];
  const headBlockH = headLines.length * headlineSize * 1.12;
  const supportBlockH = supportLines.length ? supportLines.length * supportSize * 1.35 + headlineSize * 0.35 : 0;
  const totalH = headBlockH + supportBlockH + (layout.cta ? headlineSize * 1.1 : 0);
  const centred = concept === 2 || concept === 4 || isLogo;
  const x = centred ? w / 2 : margin + (slug === 'facebook-banner' ? Math.round(w * 0.1) : 0); // keep FB profile area clear
  const anchor = centred ? 'middle' : 'start';
  let y = (h - totalH) / 2 + headlineSize * 0.85;
  const parts: string[] = [];
  if (!transparent) {
    parts.push(`<rect width="${w}" height="${h}" fill="${bgColour}"/>`);
    if (bg) parts.push(`<image href="${bg}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" opacity="${dark ? 0.55 : 0.28}"/>`);
    parts.push(`<rect width="${w}" height="${h}" fill="url(#shade)"/>`);
  }
  // Decorative geometry, kept away from the text focal point
  if (!transparent && concept === 1) parts.push(`<circle cx="${w * 0.92}" cy="${h * 0.08}" r="${Math.min(w, h) * 0.34}" fill="${secondary}" opacity="0.35"/><circle cx="${w * 0.98}" cy="${h * 0.02}" r="${Math.min(w, h) * 0.2}" fill="${accent}" opacity="0.5"/>`);
  if (!transparent && concept === 3) parts.push(`<polygon points="${w * 0.68},0 ${w},0 ${w},${h} ${w * 0.52},${h}" fill="${secondary}" opacity="0.28"/><rect x="0" y="${h - Math.max(10, h * 0.022)}" width="${w}" height="${Math.max(10, h * 0.022)}" fill="${accent}"/>`);
  if (!transparent && concept === 4) parts.push(`<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) * 0.42}" fill="none" stroke="${accent}" stroke-width="${Math.max(3, w * 0.006)}" opacity="0.65"/>`);
  if (isLogo) {
    const initial = (layout.brand.trim()[0] ?? 'G').toUpperCase();
    const cx = w / 2, cy = h * 0.34, r = Math.min(w, h) * 0.16;
    const shapes = [
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${primary}"/>`,
      `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="${r * 0.32}" fill="${primary}"/>`,
      `<polygon points="${cx},${cy - r} ${cx + r * 0.87},${cy - r * 0.5} ${cx + r * 0.87},${cy + r * 0.5} ${cx},${cy + r} ${cx - r * 0.87},${cy + r * 0.5} ${cx - r * 0.87},${cy - r * 0.5}" fill="${primary}"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${primary}" stroke-width="${r * 0.14}"/>`,
    ];
    parts.push(shapes[(concept - 1) % 4]!);
    parts.push(`<circle cx="${cx + r * 0.72}" cy="${cy - r * 0.72}" r="${r * 0.16}" fill="${accent}"/>`);
    parts.push(textBlock([initial], cx, cy + r * 0.38, Math.round(r * 1.05), concept === 4 ? primary : textOn(primary), 800, 'middle'));
    y = h * 0.62;
  } else if (!centred) {
    parts.push(`<rect x="${x}" y="${y - headlineSize * 1.25}" width="${headlineSize * 1.4}" height="${Math.max(6, headlineSize * 0.14)}" rx="4" fill="${accent}"/>`);
  }
  const font = fontFor(brief);

  // Real-world icon symbols, chosen by product and industry
  const iconSets: Record<string, string[]> = {
    'feed-starter-pack': ['\u2605', '\u2665', '\u25B6', '\u2726'],
    'story-highlight-covers': ['\u2605', '\u2665', '\u25CF', '\u2726'],
    'brand-book-kit': ['\u25C6', '\u25CF', '\u25A0', '\u2726'],
    'packaging-mockups': ['\u2615', '\u25A0', '\u2726', '\u2605'],
    'ledger-dashboard-kit': ['\u25B2', '\u25CF', '\u25A0', '\u2726'],
    'logo-design': ['\u2726', '\u25C6', '\u2605', '\u25CF'],
    'instagram-post': ['\u2665', '\u2605', '\u25B6', '\u2726'],
    'facebook-banner': ['\u2605', '\u2726', '\u25CF', '\u25C6'],
  };
  const icons = iconSets[slug] ?? ['\u2726', '\u2605', '\u25CF', '\u25C6'];
  if (!isLogo && !transparent) {
    const iconSize = Math.round(headlineSize * 0.52);
    const startX = centred ? w / 2 - iconSize * 1.8 : x;
    icons.forEach((glyph, i) => {
      const cx = startX + i * iconSize * 1.25 + iconSize / 2;
      const cy = margin * 0.85;
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${iconSize * 0.62}" fill="${accent}" opacity="0.92"/>`);
      parts.push(textBlock([glyph], cx, cy + iconSize * 0.36, iconSize, textOn(accent), 800, 'middle'));
    });
  }
  const font2 = fontFor(brief);
  parts.push(textBlock(headLines, x, y, headlineSize, fg, font.headlineWeight, anchor, 1.12, 0, font.family));
  y += headBlockH;
  if (supportLines.length) { y += headlineSize * 0.35; parts.push(textBlock(supportLines, x, y + supportSize * 0.4, supportSize, muted, 500, anchor, 1.35)); y += supportBlockH - headlineSize * 0.35; }
  if (layout.cta) {
    const ctaW = Math.min(w - margin * 2, layout.cta.length * supportSize * 0.62 + headlineSize * 1.2);
    const ctaH = headlineSize * 0.78, ctaX = centred ? w / 2 - ctaW / 2 : x, ctaY = y + headlineSize * 0.25;
    parts.push(`<rect x="${ctaX}" y="${ctaY}" width="${ctaW}" height="${ctaH}" rx="${ctaH / 2}" fill="${accent}"/>`);
    parts.push(textBlock([layout.cta], ctaX + ctaW / 2, ctaY + ctaH * 0.66, Math.round(supportSize * 1.05), textOn(accent), 800, 'middle'));
  }
  if (!isLogo && layout.brand) {
    const brandY = h - margin * 0.72;
    parts.push(`<circle cx="${centred ? w / 2 - layout.brand.length * brandSize * 0.34 : x + brandSize * 0.32}" cy="${brandY - brandSize * 0.32}" r="${brandSize * 0.32}" fill="${accent}"/>`);
    parts.push(textBlock([layout.brand.toUpperCase()], centred ? w / 2 + brandSize * 0.5 : x + brandSize * 0.95, brandY, brandSize, fg, 700, centred ? 'middle' : 'start', 1.1, 2));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${dark ? shade(primary, -0.45) : '#ffffff'}" stop-opacity="${dark ? 0.72 : 0.55}"/><stop offset="1" stop-color="${dark ? shade(secondary, -0.3) : shade(primary, 0.75)}" stop-opacity="${dark ? 0.45 : 0.35}"/></linearGradient></defs>${parts.join('')}</svg>`;
}

export async function buildDesignSvg(
  ai: { run: (m: string, i: Record<string, unknown>) => Promise<unknown> } | undefined,
  slug: string, brief: Brief, concept: number, note = '',
): Promise<Uint8Array> {
  const colours = parseBriefColours(brief);
  const transparent = /remove.*\b(bg|background)\b|transparent|no background|without background/i.test(note)
    || (slug === 'logo-design' && concept === 2);
  const bg = transparent ? '' : await aiBackground(ai, colours, concept, note, `${brief['headline'] ?? ''} ${brief['industry'] ?? ''} ${slug.replace(/-/g, ' ')}`);
  return new TextEncoder().encode(renderDesign(slug, brief, concept, bg, transparent));
}
