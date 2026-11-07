import { describe, expect, it } from 'vitest';
import { freeOrderSchema, reviewSchema } from '@/lib/launch-schemas';
import { getProduct, isBuyable, products } from '@/lib/products';
describe('free launch rules', () => {
  it('keeps Logo normal price 5000 and 3 day delivery', () => { expect(getProduct('logo-design')?.pricePkr).toBe(5000); expect(getProduct('logo-design')?.delivery).toBe('3 days'); });
  it('keeps Instagram normal price 1500 and 24 hour delivery', () => { expect(getProduct('instagram-post')?.pricePkr).toBe(1500); expect(getProduct('instagram-post')?.delivery).toBe('24 hours'); });
  it('keeps Facebook normal price 2000 and 48 hour delivery', () => { expect(getProduct('facebook-banner')?.pricePkr).toBe(2000); expect(getProduct('facebook-banner')?.delivery).toBe('48 hours'); });
  it('normalizes email and WhatsApp for the one-per-product limit', () => { const result = freeOrderSchema.parse({slug:'logo-design',name:'Customer',email:' TEST@example.com ',whatsapp:'+92 300-1234567'}); expect(result.email).toBe('test@example.com'); expect(result.whatsapp).toBe('923001234567'); });
  it('accepts UI/UX Audit as a free launch service', () => { const audit = getProduct('ui-ux-audit'); expect(audit?.name).toBe('UI/UX Audit'); expect(audit?.freeLaunch).toBe(true); expect(audit && isBuyable(audit)).toBe(true); expect(freeOrderSchema.safeParse({slug:'ui-ux-audit',name:'Customer',email:'a@b.com',whatsapp:'923001234567'}).success).toBe(true); });
  it('accepts only the four free products and keeps all six kits unavailable', () => { expect(products.filter(isBuyable).map(p=>p.slug)).toEqual(['logo-design','instagram-post','facebook-banner','ui-ux-audit']); for (const kit of products.filter(p=>p.comingSoon)) expect(freeOrderSchema.safeParse({slug:kit.slug,name:'Customer',email:'a@b.com',whatsapp:'923001234567'}).success).toBe(false); });
  it('requires a rating from 1 to 5', () => { const base={token:'a'.repeat(48),name:'Customer',comment:'Good work'}; for(const rating of [0,6,1.5])expect(reviewSchema.safeParse({...base,rating}).success).toBe(false); for(const rating of [1,5])expect(reviewSchema.safeParse({...base,rating}).success).toBe(true); });
  it('requires a review name', () => { expect(reviewSchema.safeParse({token:'a'.repeat(48),rating:5,name:'',comment:'Good'}).success).toBe(false); });
  it('requires a review comment', () => { expect(reviewSchema.safeParse({token:'a'.repeat(48),rating:5,name:'Customer',comment:'  '}).success).toBe(false); });
});