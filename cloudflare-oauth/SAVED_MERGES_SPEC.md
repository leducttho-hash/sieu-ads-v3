# Preserve confirmed merge pairs when clearing a report

Bug: `clear-report` replaced the entire report object, including confirmed CRM
to Meta mappings. “Gộp & ghi nhớ” consequently disappeared during the normal
workflow of clearing last week's report and importing the next one.

Confirmed pairs now live in `db.reportCodeMappings[user|channel]`, persisted by
the existing IndexedDB/localStorage and full-backup mechanisms. `report.mappings`
remains a compatible reference to that dictionary. Existing report pairs migrate
lazily, including legacy backups; no pairs are invented from old checkpoints.
Profile and CĐ/MESS isolation retain the current behavior (reports span warehouses).

- Clear report inputs, drafts, link data and acknowledgements normally, retaining
  confirmed code pairs. Repeated clear/reload/import of source data keeps them.
- Confirm single/batch pairs and explicit deletion update the same dictionary.
  Batch integrity failure rolls back both report and saved configuration.
- Explicit checkpoint/undo/report-session restoration still restores that
  snapshot's confirmed pairs, as before. Full-backup restore remains replacement.
- Never resurrect a deleted pair from historical checkpoints automatically.
- Existing totals, normalization, 8B validation, CRM, link mapping, Daily, ADS,
  Scale, and template/profile configuration remain unchanged.

Validate real report and clear/merge/restore actions, disk round-trip, isolation,
rollback and legacy/full backups. No cloud synchronization or new permissions.
Historical pairs already lost on a user's machine require an available backup
or checkpoint and an explicit restore; this patch does not claim to recover them.
