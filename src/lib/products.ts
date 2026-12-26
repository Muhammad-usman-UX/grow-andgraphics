import social from "@/assets/p-social.jpg";
import brandbook from "@/assets/p-brandbook.jpg";
import icons from "@/assets/p-icons.jpg";
import coffee from "@/assets/work-coffee.jpg";
import fintech from "@/assets/work-fintech.jpg";
import hero from "@/assets/hero.jpg";

export type Category = "Services" | "Templates" | "Branding" | "Icons" | "UI Kits" | "Print";

export interface Product {
  slug: string;
  name: string;
  blurb: string;
  description: string;
  category: Category;
  image: string;
  badge?: "Popular" | "New";
  added: number; // higher = newer
  includes: string[];
  format: string;
  /** Set only on buyable services, in PKR. */
  pricePkr?: number;
  /** Normal price in USD, crossed out while free launch is on. */
  priceUsd?: number;
  /** Launch services can be free even before a normal price is set. */
  freeLaunch?: boolean;
  /** Human-readable delivery time, e.g. "3 days". */
  delivery?: string;
  /** Preview kits: visible in the shop but not purchasable. */
  comingSoon?: boolean;
  /** Paddle Sandbox price id for paid kits. */
  paddlePriceId?: string;
}

export const categories: Category[] = ["Services", "Templates", "Branding", "Icons", "UI Kits", "Print"];

/** Optional checkout add-on, in PKR. */
export const AGENT_HELP_PRICE_PKR = 2000;
export const AGENT_HELP_LABEL = "Agent Help — Let our AI agent do it for you";

/** Public Google review link, shown after a project is completed and in the footer. */
export const GOOGLE_REVIEW_URL = "https://g.page/r/CezGoiZtjb_sECE/review";

export function formatPkr(amount: number) {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}

export function formatUsd(amount: number) {
  return `$${amount.toFixed(2)}`;
}

export const products: Product[] = [
  {
    slug: "logo-design",
    priceUsd: 4.99,
    freeLaunch: true,
    name: "Logo Design",
    blurb: "A logo built around your brand, not a template.",
    description:
      "Tell us about your business and we design a logo that fits it — not a recycled mark with your name typed in. You get the final files in PNG and JPG, including a transparent-background version, and two rounds of revisions to get it right.",
    category: "Services",
    image: hero,
    badge: "Popular",
    added: 12,
    includes: ["PNG + JPG files", "Transparent background version", "2 revisions"],
    format: "PNG / JPG",
    pricePkr: 5000,
    delivery: "3 days",
  },
  {
    slug: "instagram-post",
    priceUsd: 4.99,
    freeLaunch: true,
    name: "Instagram Post",
    blurb: "One post, designed properly, in 24 hours.",
    description:
      "A single Instagram post designed to match your brand — sized at 1080×1080 and delivered as both JPG and PNG. Two revisions included, so you're not stuck with the first draft.",
    category: "Services",
    image: social,
    badge: "New",
    added: 11,
    includes: ["1080×1080 design", "JPG + PNG files", "2 revisions"],
    format: "JPG / PNG",
    pricePkr: 1500,
    delivery: "24 hours",
  },
  {
    slug: "facebook-banner",
    priceUsd: 4.99,
    freeLaunch: true,
    name: "Facebook Banner",
    blurb: "A page cover that looks like you mean it.",
    description:
      "Your Facebook page cover (820×312) designed to fit your brand, delivered as JPG and PNG. Two revisions included.",
    category: "Services",
    image: brandbook,
    added: 10,
    includes: ["820×312 cover design", "JPG + PNG files", "2 revisions"],
    format: "JPG / PNG",
    pricePkr: 2000,
    delivery: "48 hours",
  },
  {
    slug: "ui-ux-audit",
    priceUsd: 9.99,
    name: "UI/UX Audit",
    blurb: "Find the friction in your website or app.",
    description:
      "A fresh look at your website or app: what feels confusing, what gets in the way, and what to fix first. We'll get in touch for your link and send you a PDF with clear, practical recommendations.",
    category: "Services",
    image: fintech,
    added: 13,
    includes: ["Usability and visual design review", "Prioritised recommendations", "PDF audit report"],
    format: "PDF",
    freeLaunch: true,
  },
  {
    slug: "feed-starter-pack",
    priceUsd: 19.99,
    paddlePriceId: "pri_01m9ax8j2dws4nhfpdjq6aqz9k",
    name: "Feed Starter Pack",
    blurb: "60 Instagram layouts we actually use with clients.",
    description:
      "Most template packs look great in the preview and fall apart once your own photos go in. We built this one out of real client feeds, so the layouts survive messy product shots and long captions.",
    category: "Templates",
    image: social,
    badge: "Popular",
    added: 9,
    includes: ["60 post layouts", "20 story frames", "Caption cheat-sheet"],
    format: "Figma + Canva",
  },
  {
    slug: "brand-book-kit",
    priceUsd: 19.99,
    paddlePriceId: "pri_01m9ax8k2108yp58p0hnamn1h8",
    name: "Brand Book Kit",
    blurb: "A 48-page guidelines doc you fill in, not build.",
    description:
      "The same structure we hand over at the end of every identity project: logo rules, colour, type, tone of voice and a do/don't spread. Swap your assets in over an afternoon.",
    category: "Branding",
    image: brandbook,
    badge: "Popular",
    added: 7,
    includes: ["48 editable pages", "Logo clearspace grids", "Print-ready PDF export"],
    format: "Figma + InDesign",
  },
  {
    slug: "packaging-mockups",
    priceUsd: 9.99,
    paddlePriceId: "pri_01m9ax8m1kg6y375pw7j48t6mb",
    name: "Kraft Packaging Mockups",
    blurb: "Bags, boxes and labels, shot on stone.",
    description:
      "Photographic mockups with smart objects, so your label wraps the way paper actually does. Originally made for a coffee roaster we worked with.",
    category: "Print",
    image: coffee,
    badge: "New",
    added: 6,
    includes: ["14 scenes", "Smart-object labels", "4K resolution"],
    format: "PSD",
  },
  {
    slug: "ledger-dashboard-kit",
    priceUsd: 19.99,
    paddlePriceId: "pri_01m9ax8n1dkt4xx8spaf1vxgem",
    name: "Ledger Dashboard Kit",
    blurb: "Finance UI with charts that aren't just decoration.",
    description:
      "Components for balance cards, transaction lists and spending breakdowns, with light and dark versions and auto-layout throughout.",
    category: "UI Kits",
    image: fintech,
    badge: "Popular",
    added: 5,
    includes: ["120+ components", "Desktop + mobile screens", "Design tokens"],
    format: "Figma",
  },
  {
    slug: "story-highlight-covers",
    priceUsd: 9.99,
    paddlePriceId: "pri_01m9ax8p0vbnjj08a5b68bhj87",
    name: "Highlight Covers",
    blurb: "80 tidy covers for your Instagram profile.",
    description: "Small detail, big difference on a profile page. Colour-matchable in two clicks.",
    category: "Icons",
    image: social,
    badge: "New",
    added: 4,
    includes: ["80 covers", "Editable colours", "PNG + Figma"],
    format: "Figma / PNG",
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

/**
 * Free launch phase: only the free services are live. Paid template kits
 * and paid plans are hidden until the studio has a few free users, then
 * flip this to false to bring the paid shop back. Nothing is deleted,
 * the paid products, prices and Paddle ids all stay in this file.
 */
export const FREE_LAUNCH_ONLY = true;

/** Products a visitor can see right now. During the free launch, only the free services. */
export function visibleProducts(): Product[] {
  return FREE_LAUNCH_ONLY ? products.filter((p) => p.freeLaunch === true) : products;
}

export function isBuyable(p: Product): boolean {
  return (p.freeLaunch === true || typeof p.pricePkr === "number") && !p.comingSoon;
}

export type SortKey = "featured" | "newest";

export function filterProducts(list: Product[], opts: { q?: string; category?: string; sort?: SortKey }) {
  const q = (opts.q ?? "").trim().toLowerCase();
  let out = list.filter(
    (p) =>
      (!opts.category || opts.category === "All" || p.category === opts.category) &&
      (!q || p.name.toLowerCase().includes(q) || p.blurb.toLowerCase().includes(q)),
  );
  switch (opts.sort) {
    case "newest":
      out = [...out].sort((a, b) => b.added - a.added);
      break;
  }
  return out;
}
