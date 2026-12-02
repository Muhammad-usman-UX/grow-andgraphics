<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Free launch uses zero-priced orders with partial unique indexes per product/contact; draft service prices live separately so launch orders never overwrite them.
- Service claim eligibility is independent of an optional normal price; unpriced free-launch services never display a fabricated price or delivery deadline.
- Final files use private order-deliveries storage and token-authorized downloads; reviews require a persisted download and admin approval before public display.
- Product brief schemas and field configuration are shared between validation and the customer form to keep required details consistent.
- Generation uses token-authorized streaming TanStack routes, a database single-flight lease and durable error state; drafts and ZIP deliverables stay private until admin approval.
- Generated raster files are resized with pure JavaScript codecs for Worker compatibility; reviews require client approval plus final download rather than draft downloads.
- Contact submissions are saved server-side before optional email; the admin inbox is role-gated so public visitors cannot read messages.
- When generated versions exist, admins must explicitly select one before sending or regenerating it so clients never receive an unintended draft.
