# ERP Experts Site — Repo Status

**This repo currently contains a BACKUP, not the editable source code.**

`site-backup/erpexperts.co.uk/` is a mirror of the live erpexperts.co.uk site, captured on 2026-07-05, straight from the production build (HTML + compiled/minified JS + CSS + icons). It's a safety copy — if the live site ever went down or the original project were lost, this could be redeployed to restore it looking identical to how it was on the capture date.

**It is NOT source code you can edit.** The site is a Vite/React single-page app; what's captured here is the compiled output, not the original component files. To make design or content changes, you need the real development project, which is believed to be held locally by the ERP Experts head of development — not yet added to this repo.

## Structure

- `site-backup/` — the captured production build (see above)
- `_backup-scripts/mirror.mjs` — the script used to capture it, kept for reference/re-running

## Next step

Once the real source project is located, it should replace/supplement this backup, and this README should be updated to describe the actual dev setup (framework, build steps, etc.), the way `regenovate-site-draft` and `RWS Site` already document theirs.
