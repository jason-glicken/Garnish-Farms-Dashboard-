GARNISH FARMS DASHBOARD — GLOBAL STRAIN FILTER UPDATE

This ZIP contains the complete dashboard root file set. It includes the
previously approved All Batches layout plus a centralized, site-wide strain
filter implementation.

GLOBAL STRAIN FILTER
- The strain ribbon selection remains active while navigating between pages.
- Selecting a strain filters production records, batches, harvest history,
  yield totals, cultures, activities, upcoming tasks, calendar, and home view.
- Header batch counts, inventory KPIs, and lifetime yield reflect the selected
  strain.
- The selected strain is preselected when opening New Batch.
- The filter is preserved in internal navigation links and can be cleared with
  All Strains.
- On an individual strain detail page, the ribbon selection updates that page's
  strain and the global filter together.
- Settings remain farm-wide and are not hidden by the filter.

ALL BATCHES
- Groups batch cards under start-date headings, newest date first.
- Batches started on the same date share a heading.
- Each batch card is expanded by default.
- Expanded batches show full individual container cards with existing timeline
  and stage-management controls.
- Summary shows container count, stage mix, start date, forecast harvest date,
  and attention-item count.
- Reuses shared components and existing site-wide CSS; no page-specific CSS.

SOURCE
Repository: jason-glicken/Garnish-Farms-Dashboard-
Branch snapshot: main
Base commit: 54bd4356f1a120dedf554b5b37ba91f727f2d59f
Base snapshot: latest successful GitHub Pages build 46305211592 (2026-11-29)

IMPORTANT
These changes are included in this ZIP only. GitHub previously rejected the
attempted direct write with HTTP 403, so this package has not been pushed to
GitHub and the live site is not changed by this ZIP alone.

Keep all files together in the same folder when deploying. The Supabase
JavaScript client is loaded from jsDelivr by index.html.

Included files:
- index.html
- gf3-styles.css
- gf3-data.js
- gf3-production.js
- gf3-ui.js (updated: centralized persistent strain filter and scoped KPIs)
- gf3-app.js (updated: apply global filter across page data and new-batch form)
- gf3-v69-list-separation.js
- gf3-v71-timeline-groups.js
