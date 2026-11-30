GARNISH FARMS DASHBOARD — ALL BATCHES UPDATE

This ZIP contains the complete current root file set for the dashboard, with
one local source update in gf3-app.js implementing the approved All Batches
page design.

ALL BATCHES UPDATE
- Groups batch cards under start-date headings, newest date first.
- Batches started on the same date share a heading.
- Each batch card is expanded by default.
- Expanded batches show the existing full individual container cards, including
their existing timeline and stage-management controls.
- The batch summary shows container count, stage mix, start date, forecast
harvest date, and attention-item count.
- Reuses the existing shared U.panel, U.cards, .batch-group, and site-wide CSS.
- No page-specific CSS or separate header was added.

SOURCE
Repository: jason-glicken/Garnish-Farms-Dashboard-
Branch snapshot: main
Base commit: 54bd4356f1a120dedf554b5b37ba91f727f2d59f
Base snapshot: latest successful GitHub Pages build 46305211592 (2026-11-29)

IMPORTANT
The All Batches change is included in this ZIP only. GitHub rejected the
attempted direct write with HTTP 403, so this package has not been pushed to
GitHub and the live site is not changed by this ZIP alone.

Keep all files together in the same folder when deploying. The Supabase
JavaScript client is loaded from jsDelivr by index.html.

Included files:
- index.html
- gf3-styles.css
- gf3-data.js
- gf3-production.js
- gf3-ui.js
- gf3-app.js (updated)
- gf3-v69-list-separation.js
- gf3-v71-timeline-groups.js
