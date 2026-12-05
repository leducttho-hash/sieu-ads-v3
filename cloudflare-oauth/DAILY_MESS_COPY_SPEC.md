# Daily MESS: Copy Link

Only the Pilot Daily MESS screen gains the existing Daily CĐ permalink input
(paste Ad Name + Permalink, file upload, drag/drop, clear) and Copy Link button.
Use the same two-column responsive input layout and existing controls.

- `Copy Link (x/y)`: x selected rows with a matched post permalink; y selected rows.
- Copy uses the existing current-scope Daily rows and shared copy action.
- Preserve row order and blank lines between the first and last selected rows,
  exactly as CĐ currently does, so pasting keeps row alignment.
- No selection warns without copying. Missing or ambiguous links remain blank;
  do not invent a link or substitute landing/Messenger URLs.
- Checking rows and importing/changing links use the existing refresh path.
- Links remain in the existing user + warehouse + channel workspace.

Runtime change: three presentation replacements in `prepare.mjs` only. Root
index, copy/matching functions, storage schema, CĐ behavior, ADS, Scale, Page,
welcome messages, and Siêu BC MESS link mapping remain unchanged.

Validation: render the real modern Daily view in both channels; run its existing
copy action/helper against selection gaps, missing links and no selection; check
existing matching and scoped compute; prove no generated code outside Daily
view differs. Browser clipboard and visual acceptance remain user checks.
