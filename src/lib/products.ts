import social from "@/assets/p-social.jpg";
import brandbook from "@/assets/p-brandbook.jpg";
import icons from "@/assets/p-icons.jpg";
import deck from "@/assets/p-deck.jpg";
import coffee from "@/assets/work-coffee.jpg";
import fintech from "@/assets/work-fintech.jpg";
import wall from "@/assets/work-social.jpg";
import hero from "@/assets/hero.jpg";

export type Category = "Templates" | "Branding" | "Icons" | "UI Kits" | "Print";

export interface Product {
  slug: string;
  name: string;
  blurb: string;
  description: string;
  price: number;
  category: Category;
  image: string;
  badge?: "Popular" | "New";
  added: number; // higher = newer
  includes: string[];
  format: string;
}

export const categories: Category[] = ["Templates", "Branding", "Icons", "UI Kits", "Print"];

export const products: Product[] = [
  {
    slug: "feed-starter-pack",
    name: "Feed Starter Pack",
    blurb: "60 Instagram layouts we actually use with clients.",
    description:
      "Most template packs look great in the preview and fall apart once your own photos go in. We built this one out of real client feeds, so the layouts survive messy product shots and long captions.",
    price: 39,
    category: "Templates",
    image: social,
    badge: "Popular",
    added: 9,
    includes: ["60 post layouts", "20 story frames", "Caption cheat-sheet"],
    format: "Figma + Canva",
  },
  {
    slug: "brand-book-kit",
    name: "Brand Book Kit",
    blurb: "A 48-page guidelines doc you fill in, not build.",
    description:
      "The same structure we hand over at the end of every identity project: logo rules, colour, type, tone of voice and a do/don't spread. Swap your assets in over an afternoon.",
    price: 79,
    category: "Branding",
    image: brandbook,
    badge: "Popular",
    added: 7,
    includes: ["48 editable pages", "Logo clearspace grids", "Print-ready PDF export"],
    format: "Figma + InDesign",
  },
  {
    slug: "line-icons-vol-1",
    name: "Line Icons, Vol. 1",
    blurb: "240 icons on a 24px grid. Two weights.",
    description:
      "Drawn by hand, checked at 16px, and named sensibly so you can find 'invoice' without scrolling through 'document-3'.",
    price: 24,
    category: "Icons",
    image: icons,
    badge: "New",
    added: 12,
    includes: ["240 icons", "Regular + bold", "SVG, PNG, Figma components"],
    format: "SVG / Figma",
  },
  {
    slug: "raise-pitch-deck",
    name: "Raise Pitch Deck",
    blurb: "18 slides in the order investors expect.",
    description:
      "Problem, solution, traction, ask. We've helped a few founders through seed rounds and this is the deck skeleton we keep coming back to.",
    price: 49,
    category: "Templates",
    image: deck,
    added: 8,
    includes: ["18 master slides", "Chart templates", "Speaker notes guide"],
    format: "Keynote, PowerPoint, Google Slides",
  },
  {
    slug: "packaging-mockups",
    name: "Kraft Packaging Mockups",
    blurb: "Bags, boxes and labels, shot on stone.",
    description:
      "Photographic mockups with smart objects, so your label wraps the way paper actually does. Originally made for a coffee roaster we worked with.",
    price: 32,
    category: "Print",
    image: coffee,
    badge: "New",
    added: 11,
    includes: ["14 scenes", "Smart-object labels", "4K resolution"],
    format: "PSD",
  },
  {
    slug: "ledger-dashboard-kit",
    name: "Ledger Dashboard Kit",
    blurb: "Finance UI with charts that aren't just decoration.",
    description:
      "Components for balance cards, transaction lists and spending breakdowns, with light and dark versions and auto-layout throughout.",
    price: 89,
    category: "UI Kits",
    image: fintech,
    badge: "Popular",
    added: 6,
    includes: ["120+ components", "Desktop + mobile screens", "Design tokens"],
    format: "Figma",
  },
  {
    slug: "campaign-poster-set",
    name: "Campaign Poster Set",
    blurb: "Bold type-led posters for launches and events.",
    description:
      "Big headlines, tight grids. Set up in A-sizes and social crops so one campaign covers the wall and the feed.",
    price: 29,
    category: "Print",
    image: wall,
    added: 5,
    includes: ["12 poster layouts", "A1–A4 + social sizes", "Font pairing notes"],
    format: "Figma + Illustrator",
  },
  {
    slug: "stationery-suite",
    name: "Stationery Suite",
    blurb: "Letterhead, cards, folders. The boring bits, done well.",
    description:
      "Every new brand needs these and nobody wants to design them. Bleed and crop marks are already sorted for most print shops.",
    price: 35,
    category: "Branding",
    image: hero,
    added: 4,
    includes: ["Business cards", "Letterhead + envelope", "Presentation folder"],
    format: "InDesign + PDF",
  },
  {
    slug: "story-highlight-covers",
    name: "Highlight Covers",
    blurb: "80 tidy covers for your Instagram profile.",
    description: "Small detail, big difference on a profile page. Colour-matchable in two clicks.",
    price: 12,
    category: "Icons",
    image: social,
    badge: "New",
    added: 10,
    includes: ["80 covers", "Editable colours", "PNG + Figma"],
    format: "Figma / PNG",
  },
  {
    slug: "landing-page-blocks",
    name: "Landing Page Blocks",
    blurb: "Hero, pricing, FAQ, footer. Snap them together.",
    description:
      "Sections we've refined over dozens of client sites. Responsive variants are included, so you're not guessing at mobile.",
    price: 59,
    category: "UI Kits",
    image: fintech,
    added: 3,
    includes: ["70 sections", "Responsive variants", "Copywriting prompts"],
    format: "Figma",
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc";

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
    case "price-asc":
      out = [...out].sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      out = [...out].sort((a, b) => b.price - a.price);
      break;
  }
  return out;
}
