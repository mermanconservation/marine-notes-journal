# Review responsiveness
- [x] Run independent review checks concurrently and verify references in bounded batches.
- [x] Persist progress and errors, prevent overlapping reviews, and refresh author/editor progress automatically.
- [x] Verify the stalled manuscript through all six checks in the authenticated editor dashboard; repaired Word/PDF input mismatch and confirmed saved completion.

# Manuscript volume folders
- [x] Move both Volume 2 PDFs to 2027 and update public links and issue year.
- [x] Apply volume-based years to future manuscript paths and verify the two downloads.

# Updated manuscript and publication tracking
- [x] Replace the coral article PDF with the updated manuscript, preserving its 2027 location and supplementary links.
- [x] Add a confirmed, saved “Published already” action to accepted submissions and verify it through the signed-in admin page and reload.

# Editor publication emails
- [ ] Send the editor a publication notice with the article link and supplementary file links; blocked pending sender-domain setup.

# PDF publication
- [x] Fix submission category validation during publishing, including hyphenated submission keys.
- [x] Replace the editor's manual PDF-path step with volume/issue selection and final PDF upload; use selected-volume folders across upload screens.
- [x] Run 10 regression tests and verify the dialog, PDF selection, invalid-file recovery, and live category validation with an editor session; no real article published during testing.

# Missing archive publication
- [x] Diagnose and correct the National Marine Week article ID collision without changing the coral publication.
- [x] Commit the new publication and its files to the Volume 2 archive, verify public views and downloads.
- [x] Prevent reuse of committed publication IDs across all publishing entry points and run regression tests.
# AI-led editorial model
- [x] Publish the "AI-led editorial model" page and link it from the footer and Editorial Board.
- [x] Add the indexing readiness section to the admin panel, with conflicts against the AI-led model stated explicitly.
- [ ] Cite the evidence for the "first" claim on the AI-led editorial model page; waits on the publisher sending it.
- [x] State on the page and dashboard that editorial board members act as the reviewers.

# Open metadata and scientific metrics
- [x] Expose the PDF as the second dc:identifier and direct harvesters to script-free citation pages with manuscript-verified author affiliations; all eight live records, preview pages without scripts, and login-free public PDFs verified. Website tags reach the live site on publication.
- [x] OAI-PMH 2.0 endpoint with oai_dc and oai_openaire, validated against the official schemas; all 8 published articles harvestable.
- [x] Static metadata page per article, public metadata export, corrected article tags and sitemap entries.
- [x] Scientific metrics page with measured usage, verified-only citations and yearly statistics; admin integration settings.
- [x] Register the journal in OpenAIRE PROVIDE; confirmed by the publisher on 22/12/2026, with all 8 records available from the live endpoint.
- [x] Add the exact Keywords lines from the seven published PDFs that contain them to OAI subjects, metadata pages and article tags; leave MNJ-2026-007 without invented subjects. Live records verified against the PDFs and official schemas on 22/12/2026.
- [x] Show verified OpenAlex and OpenCitations counts on every published article page, with unavailable data stated explicitly; verified counts, zero, missing data and phone layout checked on 22/12/2026.
- [ ] Confirm OpenAIRE validation, aggregation and indexing; waits on OpenAIRE and must not be inferred from registration.
- [ ] Enable OpenAIRE UsageCounts and enter its assigned Matomo site ID and authentication token; waits on OpenAIRE credentials.
- [ ] Check the admin integration settings on screen as an administrator; waits on an administrator session.

# Manuscript usage counts
- [x] Display recorded article views and PDF downloads beneath manuscripts on the homepage, archive, issue and article pages; verified per-article counts, missing/error states, visit and download refresh, and phone layout with controlled test data. All 33 regression tests passed.

# Indexing directory
- [x] Add confirmed OpenAlex profile and a public Indexing and Abstracting page.
- [x] Add administrator-managed index entries, official logo links and sourced metrics, preserving registered versus indexed status.
- [x] Verify public profiles, live automatic metrics, administrator create/edit/delete/reload, signed-out and non-administrator restrictions, sourced zero metrics and phone layout using a temporary test account; all 37 regression tests pass.
- [x] Connect automatic OpenAlex source metrics; show other indexes as awaiting a provider-specific connection rather than claiming arbitrary integrations exist.

# Author names in indexing metadata
- [x] Remove academic titles from machine-readable author names (OpenAlex recommendation, 24/12/2026). Approved by the publisher; applied, regenerated and verified in both live harvesting formats, with visible bylines and PDFs unchanged.
# Briefing Papers
- [x] Add Briefing Paper to author and editor submission forms, publishing categories and archive filters.
- [x] Add automated review rules for literature synthesis, public accessibility, the 3–4 page total length and non-mandatory multi-author teams.
- [x] Publisher clarified on 30/12/2026 that 3–4 pages is the complete Briefing Paper length; removed the separate-summary and 10,000-word main-review rules.
# Index Copernicus registration
- [x] Add the registered ICI World of Journals profile to the indexing directory, with its eISSN and official profile button.
- [x] Verify that no indexed status or ICV score is shown and existing cards remain unchanged.
# Manual indexing metrics
- [x] Replace automatic OpenAlex checks with an administrator-only manual button.
- [x] Require administrator authentication in the checking function and verify that the public indexing page makes no metrics request.
