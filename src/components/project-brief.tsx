import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { briefFields, briefSchemas, COLOUR_OPTIONS, MAX_COLOURS, isValidColour, parseColours, type BriefSlug } from '@/lib/launch-schemas';
import { submitBrief } from '@/lib/orders.functions';

/** Multi-colour picker: palette swatches, a custom colour, and removable chips. Stored as a comma-separated list. */
function MultiColourField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const selected = parseColours(value);
  const [custom, setCustom] = useState('#001dfa');
  const toggle = (hex: string) => {
    const lower = hex.toLowerCase();
    const next = selected.some((c) => c.toLowerCase() === lower)
      ? selected.filter((c) => c.toLowerCase() !== lower)
      : selected.length >= MAX_COLOURS
        ? selected
        : [...selected, hex];
    onChange(next.join(', '));
  };
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose colours">
        {COLOUR_OPTIONS.map((c) => {
          const active = selected.some((s) => s.toLowerCase() === c.hex.toLowerCase());
          return (
            <button key={c.hex} type="button" aria-pressed={active} title={`${c.name} ${c.hex}`} onClick={() => toggle(c.hex)}
              className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${active ? 'border-primary ring-2 ring-primary/40' : 'border-border'}`}
              style={{ backgroundColor: c.hex }}>
              {active && <span className="text-xs font-bold" style={{ color: c.hex === '#ffffff' || c.hex === '#f2b705' ? '#111111' : '#ffffff' }}>✓</span>}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">Custom colour
          <input type="color" aria-label="Choose a custom colour" className="h-10 w-12 cursor-pointer" value={/^#[0-9a-fA-F]{6}$/.test(custom) ? custom : '#001dfa'} onChange={(e) => setCustom(e.target.value)} />
        </label>
        <Button type="button" variant="outline" size="sm" disabled={selected.length >= MAX_COLOURS || !isValidColour(custom)} onClick={() => toggle(custom)}>Add custom colour</Button>
        <span className="text-xs text-muted-foreground">Choose up to {MAX_COLOURS} colours.</span>
      </div>
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Selected colours">
          {selected.map((c) => (
            <li key={c} className="flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-sm">
              <span className="h-4 w-4 rounded-full border border-border" style={{ backgroundColor: /^#/.test(c) ? c : undefined }} aria-hidden />
              {c}
              <button type="button" aria-label={`Remove ${c}`} onClick={() => toggle(c)} className="font-bold">×</button>
            </li>
          ))}
        </ul>
      )}
      <input type="text" aria-label="Selected colours, comma separated" className="mt-2 w-full rounded-lg border border-border bg-card p-3 text-sm" placeholder="#001dfa, #f2b705" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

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
   f.type==='colour'?<MultiColourField value={values[f.key]||''} onChange={v=>set(f.key,v)} />:
   f.options?<select id={f.key} className={input} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)}><option value="">Select…</option>{f.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:
   f.textarea?<textarea id={f.key} rows={4} maxLength={500} className={input} placeholder={f.placeholder} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)} />:
   <div className="flex items-center gap-3"><input id={f.key} type={f.type||'text'} className={input} maxLength={500} placeholder={f.placeholder} value={values[f.key]||''} onChange={e=>set(f.key,e.target.value)} /></div>}
   {errors[f.key]&&<p role="alert" className="mt-2 text-sm text-destructive">{errors[f.key]}</p>}
  </div>)}
  {slug!=='ui-ux-audit'&&<div><label htmlFor="reference" className="block text-sm font-semibold">{slug==='logo-design'?'Current logo or reference image':'Logo or photo'} (optional)</label><input id="reference" type="file" accept="image/png,image/jpeg" className={input} onChange={e=>{const f=e.target.files?.[0];if(f&&(!['image/png','image/jpeg'].includes(f.type)||f.size>5*1024*1024)){setErrors({reference:'Choose a JPG or PNG smaller than 5 MB.'});e.target.value='';return;}setFile(f);}} />{errors['reference']&&<p role="alert" className="text-sm text-destructive">{errors['reference']}</p>}</div>}
  {errors['form']&&<p role="alert" className="text-sm text-destructive">{errors['form']}</p>}
  <Button type="submit" disabled={busy} className="w-full py-6">{busy?'Saving project details…':'Submit project details'}</Button>
 </form>;
}