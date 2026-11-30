Garnish Farms Dashboard — Production at a Glance refinement
Date: 2026-11-29

Changes in this package:
- Restored the three stage summary cards at the top of the strain Production at a Glance view by removing the unsupported custom summary markup override and allowing the established shared panel and stage-breakdown styles to render.
- The production timeline list now displays recorded ACTUAL stage progress only. Targeted timeline bars have been removed from this list.
- Each timeline row remains a direct link to that container's standard detailed card page, where the complete actual and targeted timeline and stage controls remain available.
- No page-specific CSS was added; existing centralized styles and shared components are reused.
- Retains the prior global strain filter and All Batches update included in the previous ZIP.

Validation:
- JavaScript syntax checks passed for gf3-app.js and gf3-ui.js.
- ZIP integrity checked after packaging.

This is a local ZIP deliverable. It does not update GitHub or the live site.
