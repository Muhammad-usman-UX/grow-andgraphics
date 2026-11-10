import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { briefFields, briefSchemas, type BriefSlug } from '@/lib/launch-schemas';
import { submitBrief } from '@/lib/orders.functions';

export function ProjectBrief({ slug, token, initial = {}, onSaved }: { slug: BriefSlug; token: string; initial?: Record<string,string>; onSaved: () => void | Promise<void> }) {
 const [values,setValues]=useState<Record<string,string>>(initial);
 const [errors,setErrors]=useState<Record<string,string>>({});
 const [file,setFile]=useState<File>();
 const [busy,setBusy]=useState(false);
 const submit=useServerFn(submitBrief);
 const input='mt-2 w-full rounded-lg border border-border bg-card p-3 text-sm';
 const set=(key:string,value:string)=>setValues(v=>({...v,[key]:value}));
 async function save(e:React.FormEvent){
  e.preventDefault();const parsed=briefSchemas[slug].safeParse(values);
  if(!parsed.success){setErrors(Object.fromEntries(parsed.error.issues.map(i=>[String(i.path[0]),i.message])));return;}
  setBusy(true);setErrors({});
  try{
   let referenceFilePath: string|undefined;
   if(file){const form=new FormData();form.set('token',token);form.set('file',file);const r=await fetch('/api/public/order-reference',{method:'POST',body:form});const result=await r.json();if(!r.ok)throw new Error(result.message||'Could not upload your reference.');referenceFilePath=result.path;}
   await submit({data:{token,slug,brief:parsed.data,...(referenceFilePath?{referenceFilePath}:{})}});
   await onSaved();
  }catch(e){setErrors({form:e instanceof Error?e.message:'Could not save your details.'});}finally{setBusy(false);}
 }
 return <form onSubmit={save} noValidate className="mt-8 space-y-6">
  <p className="eyebrow">Step 2 · Project details</p>
  <h2 className="text-2xl font-bold">Tell us about your project</h2>
  {slug==='facebook-banner'&&<p className="text-sm text-muted-foreground">820×312 px · JPG + PNG</p>}
  {briefFields[slug].filter(f=>f.key!=='specificUrl'||values['auditArea']?.includes('Specific page')).map(f=><div key={f.key}>
   <label htmlFor={f.key} className="block text-sm font-semibold">{f.label}{f.required?' *':' (optional)'}</label>
   {f.choices?<fieldset id={f.key} className="mt-3 flex flex-wrap gap-x-6 gap-y-3">{f.choices.map(c=><label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={(values[f.key]||'').split(', ').includes(c)} onChange={e=>{const selected=(values[f.key]||'').split(', ').filter(Boolean);set(f.key,(e.target.checked?[...selected,c]:selected.filter(v=>v!==c)).join(', '));}} />{c}</label>)}</fieldset>:
   f.options?<select id={f.key} className={input} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)}><option value="">Select…</option>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:
   f.textarea?<textarea id={f.key} rows={4} maxLength={500} className={input} placeholder={f.placeholder} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)} />:
   <div className="flex items-center gap-3">{f.type==='colour'&&<input type="color" aria-label="Choose a colour" className="mt-2 h-11 w-12 shrink-0 cursor-pointer" onChange={e=>set(f.key,e.target.value)} />}<input id={f.key} type={f.type==='colour'?'text':f.type||'text'} className={input} maxLength={500} placeholder={f.placeholder} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)} /></div>}
   {errors[f.key]&&<p role="alert" className="mt-2 text-sm text-destructive">{errors[f.key]}</p>}
  </div>)}
  {slug!=='ui-ux-audit'&&<div><label htmlFor="reference" className="block text-sm font-semibold">{slug==='logo-design'?'Current logo or reference image':'Logo or photo'} (optional)</label><input id="reference" type="file" accept="image/png,image/jpeg" className={input} onChange={e=>{const f=e.target.files?.[0];if(f&&(!['image/png','image/jpeg'].includes(f.type)||f.size>5*1024*1024)){setErrors({reference:'Choose a JPG or PNG smaller than 5 MB.'});e.target.value='';return;}setFile(f);}} />{errors['reference']&&<p role="alert" className="text-sm text-destructive">{errors['reference']}</p>}</div>}
  {errors['form']&&<p role="alert" className="text-sm text-destructive">{errors['form']}</p>}
  <Button type="submit" disabled={busy} className="w-full py-6">{busy?'Saving project details…':'Submit project details'}</Button>
 </form>;
}