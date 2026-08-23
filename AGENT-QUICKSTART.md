# Starting the GST Compliance Agent

The web UI is at http://127.0.0.1:3080. The **GST Compliance** preset is
the default for new sessions.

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
