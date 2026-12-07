# Thọ · GS MESS setup

Approved scope: Thọ uses his own ad account and the same Pages/settings as Huyền, with campaign owner `THOLD`. Extension reporting is deferred.

- Reuse the existing `gia-su-toan-khtn / MESS` content warehouse and shared Sheet sync configuration. No duplicate corporate content source or changes to another person's source link.
- Once, after bundled repairs, Huyền's MESS template repair, Page-welcome migration and GS targeting repair, deep-copy that local Huyền profile's Active GS template, Page registry, welcome presets/assignments, master data, configuration and MESS workflow into Thọ's GS scope. Preserve Page IDs, type membership, per-type Titles, per-Page message assignments and targeting strings exactly. Set the copied configuration/workflow owner to `THOLD`.
- Original Thọ profile ID remains `ThoLD`. His global config/master/workflow, THCS and MOET remain intact. Keep the existing default warehouse selection; choosing GS is explicit.
- Config/master reads, drafts, activation, rollback and saved-build metadata use the scope copy in GS. Workflow activation is also scoped. Existing template/Page/welcome editors already save by user and warehouse. Later edits are independent of Huyền and survive reloads.
- Marker `pilotThoGsV1` contains the previous target template, registry, drafts, receipt, welcome and scope setup. Re-running cannot overwrite later user edits. Missing required source/target data delays initialization without creating partial setup.
- Never copy Huyền's Daily, Build/Scale work, reports, costs, Google identity, authentication, Meta account ID or runtime ad IDs. Scale continues its existing source-clone behavior.
- Local browser profiles are the source of configuration; this does not introduce remote cross-machine config synchronization. A fresh browser uses the bundled Huyền baseline plus current Pilot repairs.
- No Meta API action or ad publication. Page/custom-audience availability on Thọ's ad account still needs a draft-import check in Meta.

Acceptance: real generated application syntax, original root blob unchanged, migration backup/idempotence/isolation, real Daily→Build including compound Page mappings and THOLD names, scoped save/rollback and workflow edits, shared source reuse, custom Page welcome copy, and unchanged existing Thọ scope output. Run the complete Pilot suite and isolated prepare/build.
