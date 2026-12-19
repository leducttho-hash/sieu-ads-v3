# Preserve confirmed merge pairs when clearing a report

Bug: `clear-report` replaced the entire report object, including confirmed CRM
to Meta mappings. “Gộp & ghi nhớ” consequently disappeared during the normal
workflow of clearing last week's report and importing the next one.

CĐ uses one report and one mapping dictionary per profile and channel.
MESS keys include the warehouse for the report, confirmed pairs and links.
A legacy MESS session may contain multiple warehouses. Keep it under the
old key for explicit review in Dữ liệu cũ. Never infer ownership from the
warehouse that happened to be active during upgrade. Only an API entry with
a matching full key migrates automatically, once. Scoped snapshots reject
the wrong warehouse or profile. Old unscoped snapshots enter review.

- Clear report inputs, drafts, link data and acknowledgements normally, retaining
  confirmed code pairs. Repeated clear/reload/import of source data keeps them.
- Confirm single/batch pairs and explicit deletion update the same dictionary.
  Batch integrity failure rolls back both report and saved configuration.
- Explicit checkpoint/undo/report-session restoration still restores that
  snapshot's confirmed pairs, as before. Full-backup restore remains replacement.
- Never resurrect a deleted pair from historical checkpoints automatically.
- Use the same normalization, 8B validation and export schemas across the migration.

Validate real report and clear/merge/restore actions, disk round-trip, isolation,
rollback and legacy/full backups. No cloud synchronization or new permissions.
Historical pairs already lost on a user's machine require an available backup
or checkpoint and an explicit restore; this patch does not claim to recover them.
