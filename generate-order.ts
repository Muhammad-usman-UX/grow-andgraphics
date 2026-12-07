export async function generateOrder(token:string,draftId?:string){
 const res=await fetch('/api/public/order-generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,...(draftId?{draftId}:{})})});
 if(!res.ok){const result=await res.json();throw new Error(result.message||'Could not start generation.');}
 if(!res.body)throw new Error('Generation response was empty.');
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();let buffer='';let error='';let complete=false;
 for(;;){const {done,value}=await reader.read();if(done)break;buffer+=value;const frames=buffer.split('\n\n');buffer=frames.pop()||'';for(const frame of frames){const line=frame.split('\n').find(l=>l.startsWith('data: '));if(line){const event=JSON.parse(line.slice(6));if(event.state==='failed')error=event.message;if(event.state==='complete')complete=true;}}}
 if(error)throw new Error(error);
 if(!complete)throw new Error('Generation connection ended. Check your order status before trying again.');
}