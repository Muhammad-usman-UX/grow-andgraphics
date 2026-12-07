import { describe, it, expect } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { createRouter, rootRouteId } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { briefSchemas, coloursSchema, parseColours } from '@/lib/launch-schemas';
import { buildConceptPrompt, conceptNumberFromFileName, CONCEPT_DIRECTIONS } from '@/lib/draft-selection';
import { blogPosts } from '@/lib/blog';
import { pricingPlans } from '@/lib/pricing';

describe('multi-colour selection', () => {
  it('accepts one colour, the old single-colour value', () => {
    expect(coloursSchema.safeParse('#001dfa').success).toBe(true);
    expect(parseColours('#001dfa')).toEqual(['#001dfa']);
  });
  it('accepts several colours at once, as a list or an array', () => {
    expect(coloursSchema.safeParse('#001dfa, #f2b705, #0e7c7b').success).toBe(true);
    expect(coloursSchema.safeParse(['#001dfa', '#f2b705']).success).toBe(true);
    expect(parseColours('#001dfa, #f2b705')).toEqual(['#001dfa', '#f2b705']);
  });
  it('rejects no colours, an invalid colour, and more than 5 colours', () => {
    expect(coloursSchema.safeParse('').success).toBe(false);
    expect(coloursSchema.safeParse('not-a-colour').success).toBe(false);
    expect(coloursSchema.safeParse('#001dfa, #f2b705, #0e7c7b, #f4842c, #e75480, #6c4fd8').success).toBe(false);
  });
  it('accepts multiple colours in every brief that has a colour field', () => {
    const base = { businessName: 'Test Bakery', headline: 'Fresh every day', caption: 'Free delivery', colours: '#001dfa, #f2b705', size: 'square' as const };
    expect(briefSchemas['logo-design'].safeParse({ ...base, industry: 'Food', style: 'minimal', usage: 'Website' }).success).toBe(true);
    expect(briefSchemas['instagram-post'].safeParse(base).success).toBe(true);
    expect(briefSchemas['facebook-banner'].safeParse({ businessName: 'Test Bakery', headline: 'Fresh every day', colours: '#001dfa, #f2b705' }).success).toBe(true);
    // The UI/UX audit has no colour field, so it must not gain one.
    const auditParsed = briefSchemas['ui-ux-audit'].safeParse({ url: 'https://example.com', auditArea: 'Homepage', reason: 'Improve', userFlow: 'Browse then buy', visitors: 'Shoppers', mainGoal: 'More sales', colours: '#001dfa' });
    expect(auditParsed.success).toBe(true);
    expect(auditParsed.success && 'colours' in auditParsed.data).toBe(false);
  });
});

describe('four separate drafts for every product', () => {
  for (const slug of Object.keys(CONCEPT_DIRECTIONS)) {
    it(`creates 4 distinct concept prompts for ${slug}`, () => {
      const prompts = [1, 2, 3, 4].map((n) => buildConceptPrompt('Brief', slug, n));
      expect(prompts).toHaveLength(4);
      expect(new Set(prompts).size).toBe(4);
    });
  }
  it('reads the concept number from every product file name', () => {
    expect(conceptNumberFromFileName('logo-design-concept-2-v1.png')).toBe(2);
    expect(conceptNumberFromFileName('instagram-post-concept-3-v1.png')).toBe(3);
    expect(conceptNumberFromFileName('facebook-banner-concept-4-v1.png')).toBe(4);
    expect(conceptNumberFromFileName('ui-ux-audit-draft-1-v1.pdf')).toBe(1);
    expect(conceptNumberFromFileName('ui-ux-audit-draft-v1.pdf')).toBeNull();
  });
});

describe('blog and pricing pages', () => {
  it('has at least 4 blog posts with unique slugs', () => {
    expect(blogPosts.length).toBeGreaterThanOrEqual(4);
    expect(new Set(blogPosts.map((p) => p.slug)).size).toBe(blogPosts.length);
    for (const post of blogPosts) expect(post.body.length).toBeGreaterThanOrEqual(3);
  });
  it('has exactly the four pricing plans given, products only, no services', () => {
    expect(pricingPlans).toEqual([
      expect.objectContaining({ name: 'Weekly', priceUsd: 50, productsPerPeriod: 'Up to 10 products' }),
      expect.objectContaining({ name: 'Monthly', priceUsd: 100, productsPerPeriod: 'Up to 30 products' }),
      expect.objectContaining({ name: 'Yearly', priceUsd: 1000, productsPerPeriod: 'Up to 200 products' }),
      expect.objectContaining({ name: 'Lifetime', priceUsd: 10000 }),
    ]);
    // No per-period product limit has been stated for Lifetime yet.
    expect(pricingPlans.find((p) => p.slug === 'lifetime')?.productsPerPeriod).toBeUndefined();
    // Every plan is products only, no services.
    for (const plan of pricingPlans) expect(plan.tagline).toContain('Products only, no services.');
  });
  it('matches /blog, /pricing and a blog post instead of falling back to not found', () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const path of ['/blog', '/pricing', '/blog/what-makes-a-logo-work']) {
      expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });
});
