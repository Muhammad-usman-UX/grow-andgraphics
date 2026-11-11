import { describe, it, expect } from 'vitest';
import { briefSchemas, auditBriefSchema, instagramBriefSchema, canRequestChanges } from '@/lib/launch-schemas';
import { draftIsVisible, reviewIsAllowed, outputSize, MAX_GENERATIONS } from '@/lib/order-rules';
describe('project approval flow',()=>{
 for(const [slug,schema] of Object.entries(briefSchemas))it(`${slug} rejects empty details`,()=>expect(schema.safeParse({}).success).toBe(false));
 it('hides drafts before studio approval',()=>{for(const s of ['Client Confirmed','Details Submitted','Draft Ready for Admin Review','Needs Work'])expect(draftIsVisible(s)).toBe(false);expect(draftIsVisible('First Draft Ready for Client Review')).toBe(true);});
 it('requires client approval and final download for reviews',()=>{expect(reviewIsAllowed('Delivered',true,true)).toBe(true);expect(reviewIsAllowed('Delivered',false,true)).toBe(false);expect(reviewIsAllowed('Delivered',true,false)).toBe(false);expect(reviewIsAllowed('First Draft Ready for Client Review',true,true)).toBe(false);});
 it('limits free orders to two changes',()=>{expect(canRequestChanges(1)).toBe(true);expect(canRequestChanges(2)).toBe(false);expect(MAX_GENERATIONS).toBe(3);});
 it('delivers a Facebook banner at 820 by 312',()=>expect(outputSize('facebook-banner')).toEqual([820,312]));
 it('delivers square Instagram at 1080 by 1080',()=>expect(outputSize('instagram-post','square')).toEqual([1080,1080]));
 it('delivers story Instagram at 1080 by 1920',()=>expect(outputSize('instagram-post','story')).toEqual([1080,1920]));
 it('requires Instagram business name',()=>expect(instagramBriefSchema.safeParse({headline:'Offer',caption:'Free',colours:'green',size:'square'}).success).toBe(false));
 const audit={url:'https://example.com',auditArea:'Homepage',reason:'Improve checkout',userFlow:'Browse then buy',visitors:'Mobile shoppers',mainGoal:'More sales'};
 it('validates audit website URLs',()=>{expect(auditBriefSchema.safeParse(audit).success).toBe(true);expect(auditBriefSchema.safeParse({...audit,url:'not a URL'}).success).toBe(false);});
 for(const key of ['reason','userFlow','visitors'])it(`requires audit ${key}`,()=>expect(auditBriefSchema.safeParse({...audit,[key]:''}).success).toBe(false));
 it('requires a specific page URL when chosen',()=>{expect(auditBriefSchema.safeParse({...audit,auditArea:'Specific page'}).success).toBe(false);expect(auditBriefSchema.safeParse({...audit,auditArea:'Specific page',specificUrl:'https://example.com/cart'}).success).toBe(true);});
});