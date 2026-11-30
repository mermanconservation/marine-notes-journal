# Project rules
- Keep review execution bounded to three concurrent checks, persist completed checks and active stages in the submission, and use an atomic database lease to prevent duplicate runs; this reduces latency without losing progress or multiplying AI usage.
- Use the shared PipelineProgress view for authors and editors with quiet polling only for active reviews; progress must reflect saved work, never simulated elapsed-time percentages.
- Use the shared volumeYear utility for manuscript folder paths and new volume/issue defaults, rather than upload or publication dates, so all editorial entry points use the same annual volume schedule.
- Record manual publication acknowledgements through the admin-only atomic RPC and shared audit-note marker; retain the accepted decision and exclude acknowledged submissions from the admin publishing queue without creating duplicate articles.
- Normalize submission categories with the shared edge-function articleType utility in both publishing entry points and server validation; submission keys and publication labels must not diverge.
- Use publicationPdfPath for direct PDF publishing uploads so the editor's selected volume and issue determine the folder and filename, not today's year.
- Generate and validate publication IDs against both the committed article catalog and database records; database-only numbering can hide a new publication behind an existing static article.
- Copy explicitly published supplementary attachments into public manuscript storage before saving their public links; submission storage remains private.
- Generate the edge-function public catalog from the canonical article JSON alongside the sitemap before deployment; edge bundles cannot import frontend files.