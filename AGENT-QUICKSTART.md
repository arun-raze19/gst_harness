# Starting the GST Compliance Agent

The web UI is at http://127.0.0.1:3080 (production: `docker compose -f
deploy/compose.yaml up -d`; **session and workspace state live in PostgreSQL**
(`gst-postgres` container, volume `gsth-pgdata`) — the filesystem stores
`~/.gsth/sessions/` and `~/.gsth/storages/` are obsolete (pre-PG data is in
`~/.gsth/fs-backup-20260824/`). The workspace mount under `GST HARNESS/`
holds only the business engine + registers. Production: `docker compose -f
deploy/compose.yaml up -d` from the workspace root; the app runs in the
`gst-web` container and routes the `gst-official` model to host Ollama
`qwen27b-abl-32k` = hf.co/Grimxlock/Qwen3.8-27B-Abliterated-GGUF:Q2_K with
32k context). The **GST Compliance** preset is the default for new sessions.

## One-time setup (2 minutes)

1. Open the web UI, go to **Models**, and store your model API key
   (`GST_API_KEY` for the built-in gst-official route; or add a provider
   profile on the Models page).
2. Drop the business's registers into `DATA/<business-name>/`
   (templates in `DATA/templates/`; a wizard can scaffold them:
   `cd gst-automation && ./quickstart.sh ../DATA/<name>`).

## First prompt to paste into a new session

```
Run the compliance status for this workspace: from gst-automation,
execute `python3 -m gstauto.cli selftest` to prove the install, then
`python3 -m gstauto.cli status --data DATA/<business-name> --as-of <today>`.
Summarize what is due, what is overdue, and what data is missing.
```

## What the agent will and will not do

- It computes, validates, reconciles, and prepares every GST/CA artifact.
- It never claims a return is filed without an ARN recorded in
  `filings.json`, and it never touches OTP/EVC/DSC/payment steps - those
  are yours by design.
- Monthly cycle: status -> doctor -> month -> portal artifacts -> you file
  -> it records the ARN -> status goes green.
