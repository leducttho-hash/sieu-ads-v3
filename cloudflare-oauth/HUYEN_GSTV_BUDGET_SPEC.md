# Huyền · MESS GS Tiếng Việt · ad-set budget


## Current approval: normal GS Toán strategy · export_20261209_1650.xlsx

The user supplied a manually corrected Meta export with Ad Set Daily Budget = 300000 and Ad Set Bid Strategy = Highest volume or value, with no bid amount or ROAS constraints, and explicitly approved using this strategy field. This supersedes the earlier instruction to omit all strategy columns. The V1 omission remains documented below as history.

- After the one-time budget correction, run `pilotRepairHuyenGsTvNormalStrategy` once per recognized Huyền GS TV MESS scope. Add the exact normal strategy field after Billing Event. Do not reintroduce campaign-level budget/strategy, bid limits or ROAS fields.
- Repair the same strategy field in an existing draft, invalidate only the matching test receipt and remove stale strategy/bid-limit/ROAS row overrides once. Preserve existing ad-set budgets and later budget edits.
- Keep all other active/draft fields unchanged, including the three intentionally blank columns, Use Page as Actor = Yes, Page/welcome, audiences, locations, titles, captions, media and Huyenbtt owner names. The Meta reference's Link Description, Instagram Account ID and actor setting are outside this approved correction.
- Marker `pilotHuyenGsTvStrategyV2.scopes[scope]` backs up the previous active/draft/test and changed row fields. Startup must migrate profiles that already have the V1 marker; re-running or reloading must preserve subsequent deliberate edits.
- Validate all eight codes and the serialized XLSX: 65 headers, 300000 at ad-set level, normal strategy exactly Highest volume or value, no Bid Amount/Bid Constraints/ROAS fields, and unchanged remaining fields. Actual Meta import remains the final acceptance step.

## Earlier V1 budget-only correction

Approved scope: only Huyenbtt's local GS Tiếng Việt MESS template. The user explicitly wants 300,000 VND/day at the ad-set level and no explicit bidding/ROAS setup. This latest clarification overrides the original reference file's campaign-level budget and Campaign Bid Strategy column.

Sources reviewed: `MESS_GSTV_09-12.xlsx` (eight Pilot rows, 65 columns) and `export_20261209_1400.xlsx` (reference). The current Pilot workbook has empty Campaign Daily Budget on all eight rows. The user explicitly confirms that Brand Safety Inventory Filtering Levels, Instagram Account ID and Link Description are intentionally blank. Preserve them, as well as Use Page as Actor = Yes, the GS TV Page `1548782654975864`, welcome JSON, Titles, targeting, campaign owner, captions and placeholder media.

## Repair

- Locate local custom warehouse scopes from the Huyenbtt MESS template's GS Tiếng Việt greeting/name plus the matching registered Page ID. Do not guess a warehouse slug or update every Huyền MESS template. Missing or unrecognized GS TV configuration delays the repair rather than affecting GS Toán, another owner or CD.
- Change Campaign Daily Budget to Ad Set Daily Budget at 300000. Remove Campaign Bid Strategy; do not introduce Ad Set Bid Strategy, bid amount, bid constraints or ROAS columns. Remove other explicit lifetime/campaign-budget and bidding fields in this target scope to avoid conflicting budget modes.
- Keep the ad-set budget as a required NUMBER field and a fixed initial value 300000 in the active template. Existing budget-input and per-row edit behavior remains available. A saved workspace starts at 300000; a new workspace reads 300000 from the active template's output.
- Apply the same narrow transformation to an existing template draft and clear only stale campaign/ad-set budget and bidding overrides in the matching workspace. Do not change captions, media, names or Page/type choices. Invalidate only this template's previous test receipt.
- Save the active template/draft/test and affected workspace edits under `pilotHuyenGsTvBudgetV1.scopes[scope].before`. Run once per matched scope; later manual budget changes and reloads retain the user's chosen values.
- No Meta calls or ad publication. The regression checks verify exported file structure and values. Whether Meta reports error 2490487 after import still requires checking the actual draft in that ad account; do not claim it is resolved from XLSX validation alone.

## Acceptance

- Actual eight GS TV content codes, 4 image/4 video: budget at ad-set level equals 300000, headers total 64, no campaign budget or bidding/ROAS columns.
- Read back the actual XLSX serialization and verify all eight budget cells, intentional blanks and absent headers.
- Keep source settings and unrelated profiles/warehouses identical. Preserve future budget edits across reload; zero, blank and negative budget inputs block export.
- Run the full Pilot suite and isolated build; preserve the original root index.
