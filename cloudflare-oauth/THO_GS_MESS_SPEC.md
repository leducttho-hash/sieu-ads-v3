# Thọ · GS MESS setup


## Current approved setup · two Pages, no exclusions · 2026-12-09

This latest approval supersedes the three-Page mapping below. Source: `MESS_GS_09-12 (4).xlsx`, SHA-256 `8ce5afbf2954342cdf99bd250dea00dbdf8539c44c75b8184ac43bded5240473`. The user explicitly confirms using these two Pages and leaving all excluded audiences blank for now, to add later.

| Page | Allowed existing type keys |
|---|---|
| `728323133706364` — Gia Sư Vuihoc - Giải Pháp Giúp Con C1 C2 Giỏi Toàn Diện | three, common, one |
| `107782810582724` — Gia Sư Toán Nhóm Nhỏ - Học Kèm Với Giáo Viên Chuyên | math, one, math-science-one |

- Run `pilotApplyThoGsApprovedConfig` once after the GS clone, original replacement and typed welcome initialization. Do not run the superseded three-Page cleanup in startup. Its function and the older migrations also recognize the latest marker so imported backups cannot resurrect the old Page set automatically.
- Apply only to `ThoLD / gia-su-toan-khtn / MESS`. Set the two active Page memberships explicitly, preserve names/aliases and per-type Titles, and set a default only for types with one eligible Page. Toán 1 kèm 1 has two eligible Pages, retains valid per-row choices, and needs explicit selection if no choice exists.
- Update an existing registry draft while preserving unrelated draft edits. Keep welcome texts, type assignments, THOLD naming configuration, budget, targeting locations/age/Advantage, Body, media placeholders, Scale, reports and all other profiles/warehouses unchanged.
- Set only the GS template's `Excluded Custom Audiences` field to a fixed empty value once, and repair the same field in its draft. Clear stale per-row exclusion overrides so they cannot reintroduce inherited Huyền IDs. Invalidate only this template's stale test receipt.
- Keep valid Daily and export Page choices for the two retained IDs. For removed IDs, map only where the selected type has exactly one eligible Page. Otherwise clear only the obsolete Page choice/explicit export ID so the existing selection check asks the user to choose. Never infer Page/type from K1/GM/GMK1 suffixes.
- `pilotThoGsApprovedConfigV1` backs up active/draft registries, template/draft/test and affected row choices/fields. Re-running must preserve exclusions, drafts and Page choices added deliberately after migration, even if older migration markers are absent in an imported backup.
- Acceptance includes the approved 18-row routing pattern (14 rows to 728323..., 4 to 107782...), all five type-based greetings, Toán 1 kèm 1 on either Page, blank exclusions, later saved exclusions across reload, migration from old 3/5-Page state, and unchanged unrelated profiles/scopes. Placeholder media `123456789` / `987654321` are explicitly approved and must remain.

## Editable Page saving · 2026-12-09

The two-Page approved setup is an initial migration, not a permanent Page lock. Later user edits may add a third Page or move type memberships. Preserve those choices.

- Scope the Save Page correction to `ThoLD / gia-su-toan-khtn / MESS` and leave other profiles/scopes on their existing validation path.
- Before the existing save action, validate a cloned draft atomically. Normalize the V3 compatibility `pageTypeId` to the first ID in the selected `pageTypeIds`. Do not add, remove or reorder user-selected memberships.
- Clear only a type default whose Page is missing, inactive, or no longer has that type. Leave valid defaults intact and report which defaults were cleared. A removed default is not permission to select another Page silently.
- Keep names, aliases, added Pages, per-type Titles, presets/type assignments, exclusions added later and all unrelated settings. A successful save uses the existing persistence and render flow. Subsequent initialization recognizes the existing approval marker and must not restore the initial two-Page set over saved edits.
- Require at least one valid type for every stored Page. Preserve the draft and active registry on any failed validation. Provide a readable validation message instead of exposing only `INVALID_REQUEST`.
- Reproduce the screenshot's edited three-Page draft (107782... Toán + Toán 1 kèm 1; 621803... KHTN chung + Toán–KHTN 1 kèm 1; 728323... 3 môn), prove that the old handler rejects stale defaults, and verify real Save Page succeeds and reloads without restoring the old mapping.
- Also make the initial two-Page migration emit canonical primary membership order for pre-existing Pages. The strict Registry validator remains enabled.

## Historical setup and migrations

Approved scope: Thọ uses his own ad account, with campaign owner `THOLD`. His GS setup starts as an independent copy of Huyền’s repaired configuration. The subsequent approved Page 3 môn replacement below changes only that specific Page mapping. Extension reporting is deferred.

- Reuse the existing `gia-su-toan-khtn / MESS` content warehouse and shared Sheet sync configuration. No duplicate corporate content source or changes to another person's source link.
- Once, after bundled repairs, Huyền's MESS template repair, Page-welcome migration and GS targeting repair, deep-copy that local Huyền profile's Active GS template, Page registry, welcome presets/assignments, master data, configuration and MESS workflow into Thọ's GS scope. Preserve Page IDs, type membership, per-type Titles, per-Page message assignments and targeting strings exactly. Set the copied configuration/workflow owner to `THOLD`.
- Original Thọ profile ID remains `ThoLD`. His global config/master/workflow, THCS and MOET remain intact. Keep the existing default warehouse selection; choosing GS is explicit.
- Config/master reads, drafts, activation, rollback and saved-build metadata use the scope copy in GS. Workflow activation is also scoped. Existing template/Page/welcome editors already save by user and warehouse. Later edits are independent of Huyền and survive reloads.
- Marker `pilotThoGsV1` contains the previous target template, registry, drafts, receipt, welcome and scope setup. Re-running cannot overwrite later user edits. Missing required source/target data delays initialization without creating partial setup.
- Never copy Huyền's Daily, Build/Scale work, reports, costs, Google identity, authentication, Meta account ID or runtime ad IDs. Scale continues its existing source-clone behavior.
- Local browser profiles are the source of configuration; this does not introduce remote cross-machine config synchronization. A fresh browser uses the bundled Huyền baseline plus current Pilot repairs.
- No Meta API action or ad publication. Page/custom-audience availability on Thọ's ad account still needs a draft-import check in Meta.

Acceptance: real generated application syntax, original root blob unchanged, migration backup/idempotence/isolation, real Daily→Build including compound Page mappings and THOLD names, scoped save/rollback and workflow edits, shared source reuse, custom Page welcome copy, and unchanged existing Thọ scope output. Run the complete Pilot suite and isolated prepare/build.


## Approved Page 3 môn replacement · 2026-12-09

- After the initial GS clone, run `pilotSetupThoThreeSubjectsPage` once for `ThoLD / gia-su-toan-khtn / MESS`.
- Set the existing Page 3 môn type’s default Page to `728323133706364` — Gia Sư Vuihoc - Giải Pháp Giúp Con C1 C2 Giỏi Toàn Diện. Add that type to an existing local Page with the same ID without removing its other memberships, custom name or aliases; otherwise add a new Page with only the approved type.
- Remove that type’s membership from the inaccessible `103883902429403` Page. Preserve that Page if it still has unrelated memberships.
- Apply the same narrow correction to an existing registry draft, preserving all other draft edits.
- Back up the active registry, registry draft, Page welcome state and changed Daily/export Page choices in `pilotThoGsThreeSubjectsPageV1`. Remap saved choices only where the old Page/type unambiguously refers to Page 3 môn; preserve other types, unrelated work, content, budgets, media and saved exports/history.
- Keep welcome preset texts and the existing per-Page assignment policy. Carry the old assignment to the new Page only if it has no saved assignment of its own. This is not approval of new welcome content or type-based welcome routing.
- Preserve My, Huyền, Thọ THCS/MOET and all other GS Page types. Keep the bundled root index unchanged. Marker idempotence protects later local edits.
- The later approved type-based welcome implementation is documented in `THO_GS_WELCOME_PROPOSAL.md` and scoped to Thọ GS MESS. The Page replacement step itself does not change message text.


## Confirmed minimal Page set · 2026-12-09

Keep the three Huyền-based Pages only, with the previously approved 1–9 replacement: `105136344184283` (Toán and Toán 1 kèm 1), `621803714346488` (Toán KHTN Page chung), `728323133706364` (Page 3 môn). Welcome initialization must not add Facebook Pages or infer additional memberships. Repair the two accidentally added IDs `107782810582724` and `175059809334230` in saved Thọ GS data once, with backups. Retain the new math/science one-to-one type and template without choosing a Page for it. See the welcome specification for migration and acceptance details.
