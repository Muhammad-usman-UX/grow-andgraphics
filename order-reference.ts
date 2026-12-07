import { createFileRoute } from '@tanstack/react-router';
import { tokenSchema } from '@/lib/launch-schemas';
export const Route=createFileRoute('/api/public/order-reference')({server:{handlers:{POST:async({request})=>{
 const form=await request.formData();const parsed=tokenSchema.safeParse({token:form.get('token')});const file=form.get('file');
 if(!parsed.success||!(file instanceof File)||file.size>5*1024*1024||!['image/png','image/jpeg'].includes(file.type))return Response.json({message:'Choose a JPG or PNG smaller than 5 MB.'},{status:400});
 const bytes=new Uint8Array(await file.arrayBuffer());const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78;const jpg=bytes[0]===255&&bytes[1]===216;
 if(!png&&!jpg)return Response.json({message:'This is not a valid JPG or PNG.'},{status:400});
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:order}=await supabaseAdmin.from('orders').select('id,order_status').eq('access_token',parsed.data.token).maybeSingle();
 if(!order||!['Client Confirmed','Free Order','New'].includes(order.order_status))return Response.json({message:'Project details are already submitted.'},{status:403});
 const path=`${order.id}/reference-${crypto.randomUUID()}.${png?'png':'jpg'}`;
 const {error}=await supabaseAdmin.storage.from('order-deliveries').upload(path,bytes,{contentType:png?'image/png':'image/jpeg'});
 if(error)return Response.json({message:'Could not save your reference.'},{status:503});return Response.json({path});
}}}});