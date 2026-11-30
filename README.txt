Garnish Farms Dashboard — Home Production Overview + Supporting Sections
Date: 2026-11-30

Homepage updates:
- Kept the mobile-first, newest-first, collapsible production batch list as the main homepage body.
- Removed the three Jars / Bags / Fruiting count cards from the homepage because those counts are already present in the global header.
- Restored the Production Calendar directly below the batch list, including month navigation, stage-date markers, care-task counts, and selected-day task details.
- Restored a compact Last 5 Activities section below the calendar. It combines recorded harvests, culture updates, and container stage-history events, sorted newest first, with links to the related record or page.
- Styled the calendar and activity feed using the site's existing shared panel, border, spacing, and typography system. Added only small reusable activity-row styles to the central stylesheet.
- Preserved global strain filtering, Home navigation behavior, and the existing container detail timelines and controls.

Validation:
- JavaScript syntax check passed for gf3-app.js.
- ZIP integrity test passed.
- This is a local ZIP deliverable; GitHub and the live site were not updated.


Header total-count correction (2026-11-30): Header KPI counts (batches, jars, bags, fruiting), cloud-synced batch count, and Total Farm Yield now always use whole-farm data, even while a strain filter is selected. The strain filter continues to scope page content and retain its selected-state styling.
