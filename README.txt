Garnish Farms Dashboard — Mobile Home Production Overview
Date: 2026-11-30

Homepage redesign:
- Replaced the previous multi-section home dashboard with a focused production overview.
- Added three compact, linked stage cards for active Jars, Bags, and Fruiting counts.
- Made the homepage body a date-grouped production batch list, newest start dates first.
- Batch cards are collapsed by default. Their summaries show the start date, batch count, jar/bag/fruiting quantities, and median expected harvest date.
- Expanded date cards show parent batch headings and compact individual container rows.
- Each row shows the container ID, strain, stage icon, actual-only lifecycle line, current-stage day count/progress, and an attention marker when a task is due/approaching/overdue.
- Selecting a container row opens its existing standard detailed container page, retaining the full Actual and Targeted timelines and existing stage controls.
- Kept styling in the shared stylesheet and added mobile-first reusable homepage classes.
- Preserved global strain filtering and ensured both Home links clear the strain filter and return to All Strains.

Validation:
- JavaScript syntax checks passed for gf3-app.js and gf3-ui.js.
- ZIP integrity test passed.
- This is a local ZIP deliverable; GitHub and the live site were not updated.
