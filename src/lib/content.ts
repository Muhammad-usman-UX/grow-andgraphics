import coffee from "@/assets/work-coffee.jpg";
import fintech from "@/assets/work-fintech.jpg";
import wall from "@/assets/work-social.jpg";
import hero from "@/assets/hero.jpg";
import toico from "@/assets/work-toico.jpg.asset.json";
import aidecode from "@/assets/work-aidecode.jpg.asset.json";
import louvray from "@/assets/work-louvray.jpg.asset.json";
import h2hats from "@/assets/work-h2hats.jpg.asset.json";
import animalRush from "@/assets/work-animal-rush.jpg.asset.json";
import heartza from "@/assets/work-heartza.jpg.asset.json";
import jrreed from "@/assets/work-jrreed.jpg.asset.json";
import tinySeat from "@/assets/work-tiny-seat.jpg.asset.json";
import fullcustom from "@/assets/work-fullcustom.jpg.asset.json";

export const services = [
  {
    title: "Brand identity",
    text: "Logo, colours, type and the rules that hold them together. We test everything at business-card size before we call it done.",
    points: ["Logo design", "Visual identity", "Brand guidelines", "Packaging"],
  },
  {
    title: "Websites",
    text: "Fast, clear sites that people can actually find their way around. Designed and built in-house, no hand-offs.",
    points: ["UX & UI design", "Development", "Landing pages", "Online stores"],
  },
  {
    title: "Social content",
    text: "Monthly content that looks like it came from one brand, not five freelancers. Templates included so you can post between drops.",
    points: ["Post design", "Campaigns", "Reels covers", "Ad creatives"],
  },
  {
    title: "Growth marketing",
    text: "The 'grow' half of our name. Ads, email and a bit of honest reporting so you know what's working.",
    points: ["Paid social", "Email design", "Analytics", "A/B testing"],
  },
];

export const work = [
  { title: "TOICO × Sanman", tags: "Co-branded identity · Trade-show walls", image: toico.url },
  { title: "AI Decode", tags: "Website · Editorial design", image: aidecode.url },
  { title: "Louvray Jewelry", tags: "Identity · Guidelines · Packaging", image: louvray.url },
  { title: "H2 Hats", tags: "Social campaign · Merch graphics", image: h2hats.url },
  { title: "Animal Rush Wildlife Co.", tags: "Logo design · Apparel", image: animalRush.url },
  { title: "Heartza", tags: "Logo design · Kitchen products", image: heartza.url },
  { title: "J.R. Reed Booster Club", tags: "Business cards · Print", image: jrreed.url },
  { title: "The Tiny Seat Company", tags: "Logo design · Badge", image: tinySeat.url },
  { title: "Full Custom AI", tags: "Logo design · Dark & light marks", image: fullcustom.url },
];
