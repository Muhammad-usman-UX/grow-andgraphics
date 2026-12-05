import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { tokenSchema } from '@/lib/launch-schemas';
export const Route=createFileRoute('/api/public/order-generate')({server:{handlers:{POST:async({request})=>{
 const bodySchema=tokenSchema.extend({draftId:z.string().uuid().optional()});
 const parsed=bodySchema.safeParse(await request.json());if(!parsed.success)return Response.json({message:'Invalid order link'},{status:400});
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:order}=await supabaseAdmin.from('orders').select('id,brief,order_status,admin_note,client_change_request,draft_prompt,generation_count').eq('access_token',parsed.data.token).maybeSingle();
 if(!order?.brief||!['Details Submitted','Needs Work'].includes(order.order_status))return Response.json({message:'No generation is pending.'},{status:409});
 const {data:claimed}=await supabaseAdmin.rpc('claim_order_generation',{_order_id:order.id});if(!claimed)return Response.json({message:'Generation is already running, paused, or at its limit.'},{status:409});
 const stream=new ReadableStream({start(controller){
  const send=(data:unknown)=>controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`));
  send({state:'running'});
  const heartbeat=setInterval(()=>controller.enqueue(new TextEncoder().encode(': working\n\n')),15000);
  (async()=>{try{
   const {runDraftGeneration}=await import('@/lib/drafts.server');
   await runDraftGeneration(order.id,{note:order.admin_note||order.client_change_request||'',...(order.order_status==='Needs Work'&&order.draft_prompt?{promptOverride:order.draft_prompt}:{}),...(parsed.data.draftId?{targetDraftId:parsed.data.draftId}:{})});send({state:'complete'});
  }catch(e){const message=e instanceof Error?e.message:'AI generation failed.';const status=e&&typeof e==='object'&&'status'in e?Number(e.status):500;
   await supabaseAdmin.from('orders').update({generation_state:[402,403].includes(status)?'paused':'failed',generation_error:message,generation_lease_until:null}).eq('id',order.id);
   if([402,403].includes(status))await supabaseAdmin.from('ai_generation_control').upsert({id:1,paused:true,reason:message});
   send({state:'failed',message});
  }finally{clearInterval(heartbeat);controller.close();}})();
 }});
 return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform'}});
}}}});