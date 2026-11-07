import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { getApprovedReviews } from '@/lib/reviews.functions';
export const reviewsOptions = queryOptions({ queryKey: ['approved-reviews'], queryFn: () => getApprovedReviews() });
export function Reviews({ slug, homepage = false }: { slug?: string; homepage?: boolean }) {
  const { data } = useSuspenseQuery(reviewsOptions);
  const reviews = (data ?? []).filter(r => !slug || r.product_slug === slug);
  if (homepage && !reviews.length) return null;
  const groups = [...new Set(reviews.map(r => r.product_slug))];
  return <section className={homepage ? 'mx-auto max-w-7xl px-5 py-16 md:px-8' : 'mt-16 border-t border-border pt-10'}>
    <p className="eyebrow">Reviews</p><h2 className="mt-3 text-2xl font-extrabold">{homepage ? 'From our customers' : 'Customer reviews'}</h2>
    {groups.map(g => { const list = reviews.filter(r => r.product_slug === g); const average = list.reduce((sum,r) => sum+r.rating,0)/list.length; return <p key={g} className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold"><Star className="h-4 w-4 fill-mint text-mint" />{homepage && `${list[0]?.product_name}: `}{average.toFixed(1)} / 5 · {list.length} review{list.length === 1 ? '' : 's'}</p>; })}
    {!reviews.length && <p className="mt-4 text-muted-foreground">No reviews yet.</p>}
    <div className="mt-6 grid gap-6 md:grid-cols-3">{reviews.map(r => <article key={r.id} className="rounded-lg border border-border bg-card p-5"><p className="text-sm font-semibold text-mint">{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</p><p className="mt-3 break-words">{r.comment}</p><p className="mt-4 text-sm font-bold">{r.name}</p><p className="text-xs text-muted-foreground">{r.product_name}</p></article>)}</div>
  </section>;
}
