export interface BlogPost {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  readingMinutes: number;
  body: string[];
}

/**
 * Studio notes on design, written generally: no client names, results,
 * dates or testimonials are claimed here.
 */
export const blogPosts: BlogPost[] = [
  {
    slug: 'what-makes-a-logo-work',
    title: 'What makes a logo work',
    category: 'Brand identity',
    excerpt:
      'A good logo is not the fanciest mark in the room. It is the one people can recognise, read and remember after seeing it once.',
    readingMinutes: 4,
    body: [
      'A logo has one job first: to identify a business quickly. Before it is clever or detailed, it has to be readable at a small size, in one colour, and on a phone screen.',
      'That is why simple shapes and clear type usually win. A mark with too many details turns into a blur on a business card or a social profile picture. Test every logo at the size it will actually be used, not just on a large screen.',
      'Colour matters, and it works best when it is limited. Pick one main colour, one or two supporting colours, and use them the same way everywhere. When a brand changes colours on every post, people stop recognising it.',
      'A logo also has to fit where it will live. A wide wordmark may look good on a website and fail on a shop sign. That is why we ask where a logo will be used before we design it, and why the final files include versions for print and for screens.',
      'If you are starting a logo, begin with the words: the business name, what it does, and who it is for. The drawing comes after the thinking.',
    ],
  },
  {
    slug: 'picking-colours-for-your-brand',
    title: 'Picking colours for your brand',
    category: 'Brand identity',
    excerpt:
      'Two or three colours, used the same way every time, do more for a brand than a different colour on every post.',
    readingMinutes: 3,
    body: [
      'Colour is one of the fastest ways people recognise a brand. They may not remember a business name straight away, but they remember the colour of its posts, its packaging and its shop sign.',
      'Start with one main colour that fits the feeling of the business. A calm blue suits a clinic or a finance business. A warm orange suits food and energy. A dark green suits a business that wants to look steady and natural.',
      'Then add one or two supporting colours. One can be a lighter or darker version of the main colour, and one can be an accent that is used sparingly, for buttons and prices. More than five colours in regular use usually makes a brand look messy.',
      'Check contrast before you publish. Light text on a light background is hard to read, however good the colours look in a palette. If the headline cannot be read in a second, the design has not done its job.',
      'Finally, write the colours down with their hex codes and use the same codes every time. That small habit is what turns a nice palette into a recognisable brand.',
    ],
  },
  {
    slug: 'instagram-posts-that-get-read',
    title: 'Instagram posts that get read',
    category: 'Social content',
    excerpt:
      'People scroll fast. A post has about a second to earn a second look, and the headline does most of that work.',
    readingMinutes: 4,
    body: [
      'Most Instagram posts fail in the same place: the headline is too small, too long, or hidden behind the image. Put the main message first, in large type, and keep it to a few words.',
      'One post should say one thing. An offer, a date, a new product, or a single tip. When a post tries to say everything, people read nothing and move on.',
      'The image and the words have to agree. If the headline says a sale starts Friday, the image should not look like a quiet announcement. If the post is about a calm service, a loud design sends the wrong message.',
      'Size matters too. A square post and a story are different shapes, and a design made for one will be cropped or stretched in the other. Make the design for the place it will be posted.',
      'Before you post, look at it as a stranger would: at phone size, while scrolling. If the message is clear in one second, it is ready.',
    ],
  },
  {
    slug: 'a-simple-way-to-check-your-website',
    title: 'A simple way to check your website',
    category: 'UI/UX',
    excerpt:
      'You do not need fancy tools to find the biggest problems on a website. Watch one visitor try to do one thing.',
    readingMinutes: 4,
    body: [
      'The best website check is simple: give someone a task, such as finding a price or booking a service, and watch them do it without helping. Where they pause, your website has a problem.',
      'Start on the homepage. In a few seconds, a visitor should know what the business does, who it is for, and what to do next. If the next step is not obvious, the page is asking the visitor to work too hard.',
      'Then follow the main path: the page people land on, the page where they decide, and the page where they pay or contact you. Every extra step on that path loses people. Remove steps before you add features.',
      'Check the site on a phone, because that is where most visitors will see it. Buttons should be easy to tap, text should be easy to read without zooming, and the contact button should be easy to find.',
      'Write down the problems in order: what stops people first, what confuses them, and what is only a small annoyance. Fix them in that order, and check again after each fix.',
    ],
  },
];

export function getBlogPost(slug: string) {
  return blogPosts.find((p) => p.slug === slug);
}
