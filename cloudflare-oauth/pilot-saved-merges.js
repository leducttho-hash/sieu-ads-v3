// Confirmed CRM -> Meta pairs are configuration, separate from report inputs.
// Keep report.mappings as the compatible interface used by existing reporting.
function pilotSavedMergeKey(){return key(db.session.user,db.session.channel);}
function pilotBindSavedMerges(r,k=pilotSavedMergeKey()){
  db.reportCodeMappings??={};
  // Only migrate the current report, never old checkpoints: an explicitly
  // deleted pair must not reappear just because a historical copy exists.
  db.reportCodeMappings[k]??=clone(r.mappings||{});
  r.mappings=db.reportCodeMappings[k];
  return r;
}
function pilotSetSavedMerges(r,mappings){
  const k=pilotSavedMergeKey();
  db.reportCodeMappings??={};
  db.reportCodeMappings[k]=clone(mappings||{});
  r.mappings=db.reportCodeMappings[k];
}
function pilotRestoreReportWithMerges(snapshot){
  // Explicit report-session/checkpoint restores retain their existing meaning.
  const restored=clone(snapshot),k=pilotSavedMergeKey();
  db.reports[k]=restored;
  pilotSetSavedMerges(restored,restored.mappings);
  return restored;
}
