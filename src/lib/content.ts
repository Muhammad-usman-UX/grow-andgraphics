import coffee from "@/assets/work-coffee.jpg";
import fintech from "@/assets/work-fintech.jpg";
import wall from "@/assets/work-social.jpg";
import hero from "@/assets/hero.jpg";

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
  { title: "Oceanik", tags: "Identity · Print · Website", image: hero },
  { title: "Verdant Coffee Co.", tags: "Packaging · Brand refresh", image: coffee },
  { title: "Mintly", tags: "Product design · Web app", image: fintech },
  { title: "Evergreen campaign", tags: "Social · Out-of-home", image: wall },
];
