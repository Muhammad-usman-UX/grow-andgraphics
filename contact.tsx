import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageIntro } from '@/components/site';
import { submitContactMessage } from '@/lib/contact.functions';

export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: [
      { title: 'Contact — Grow & Graphics' },
      { name: 'description', content: 'Tell Grow & Graphics about your project. We usually reply within a working day.' },
      { property: 'og:title', content: 'Contact — Grow & Graphics' },
      { property: 'og:description', content: 'Tell us about your project.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: Contact,
});

const field = 'w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none transition-colors focus:border-ring';

function Contact() {
  const sendMessage = useServerFn(submitContactMessage);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await sendMessage({ data: { name, email, whatsapp, topic, message } });
      setEmailSent(result.emailSent);
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send your message. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageIntro eyebrow="Contact" title="Tell us what you're working on.">
        A rough idea is plenty. We'll ask the right questions on a call.
      </PageIntro>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:px-8 lg:grid-cols-[1.3fr_0.7fr]">
        {sent ? (
          <div className="space-y-4 rounded-lg border border-border bg-card p-8">
            <h2 className="text-2xl font-bold">Message sent.</h2>
            <p className="text-muted-foreground">Thank you, {name}. We usually reply within a working day.</p>
            {!emailSent && (
              <p className="text-sm text-muted-foreground">
                Your message is saved. For a faster reply, email{' '}
                <a href="mailto:meet.withmuhammad1@gmail.com" className="font-semibold text-primary underline">meet.withmuhammad1@gmail.com</a>{' '}
                or WhatsApp <a href="https://wa.me/923273915504" className="font-semibold text-primary underline">0327 3915504</a>.
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5 rounded-lg border border-border bg-card p-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <input className={field} placeholder="Your name" required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} autoComplete="name" />
              <input className={field} type="email" placeholder="Email" required maxLength={255} value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" />
            </div>
            <input className={field} type="tel" placeholder="WhatsApp number (optional)" maxLength={20} value={whatsapp} onChange={event => setWhatsapp(event.target.value)} autoComplete="tel" />
            <select className={field} value={topic} onChange={event => setTopic(event.target.value)}>
              <option value="">What do you need?</option>
              <option>Brand identity</option>
              <option>Website</option>
              <option>Social content</option>
              <option>Not sure yet</option>
            </select>
            <textarea className={`${field} min-h-40`} placeholder="A few lines about your business and the project…" required maxLength={2000} value={message} onChange={event => setMessage(event.target.value)} />
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="btn-primary">{busy ? 'Sending…' : 'Send message'}</Button>
            <p className="text-xs text-muted-foreground">
              Prefer to reach us directly? Email{' '}
              <a href="mailto:meet.withmuhammad1@gmail.com" className="font-semibold text-primary underline">meet.withmuhammad1@gmail.com</a>{' '}
              or WhatsApp <a href="https://wa.me/923273915504" className="font-semibold text-primary underline">0327 3915504</a>.
            </p>
          </form>
        )}
        <aside className="space-y-8">
          <div className="flex gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint-soft text-primary"><Mail className="h-5 w-5" /></span>
            <div><p className="eyebrow">Email</p><p className="mt-1 font-semibold"><a href="mailto:meet.withmuhammad1@gmail.com">meet.withmuhammad1@gmail.com</a></p></div>
          </div>
          <div className="flex gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint-soft text-primary"><Phone className="h-5 w-5" /></span>
            <div><p className="eyebrow">WhatsApp</p><p className="mt-1 font-semibold"><a href="https://wa.me/923273915504" className="hover:text-mint">+923273915504</a></p></div>
          </div>
          <div className="flex gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-mint-soft text-primary"><MapPin className="h-5 w-5" /></span>
            <div><p className="eyebrow">Studio Location</p><p className="mt-1 font-semibold">Remote/Ryk Pakistan</p></div>
          </div>
        </aside>
      </section>
    </>
  );
}