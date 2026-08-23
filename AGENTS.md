# GST HARNESS workspace

This workspace automates Indian CA + GST compliance for a business.

## Layout

- `gst-automation/` - the compliance engine (pure-Python stdlib, own git
  repo, 26 modules). Run as `python3 -m gstauto.cli <cmd>` from that
  directory. 23 commands; `selftest` proves the install, `status` shows
  what is due, `doctor` validates registers.
- `DATA/` - business registers. `README.md` documents the data contract,
  `templates/` holds blank register CSVs, `sample/` a worked month.
- `gst-harness/` - the AI agent platform (own git repo, rebranded fork).
  Web UI: `pnpm gsth web` (default http://127.0.0.1:3080).
- `gst-harness-tools/` - canonical GST Compliance agent preset + skill
  and their install/verify scripts (tracked in the workspace repo).
- `OPERATIONS.md` - the compliance operating handbook.
- `AGENT-QUICKSTART.md` - how to activate the compliance agent.

## Working rules for any agent here

1. Run `python3 -m gstauto.cli selftest` from `gst-automation/` before
   trusting computed figures on a given day.
2. `doctor` before compute: never build a return from unvalidated
   registers.
3. Money is Decimal, paise-exact. Show the derivation of every rupee
   figure you present.
4. Never claim a return is "filed" without an ARN in the business's
   `filings.json`. OTP/EVC/DSC/payment steps belong to the human.
5. `DATA/` may contain sample corpora (`sample`, `sample_year`,
   `templates`) - those are not business data. Real registers live in
   `DATA/<business-name>/`.
6. Rate tables are labeled "as built - verify with CA"; when a Finance
   Act or notification may have changed a rate, say so.
7. `status` exits 1 when something is OVERDUE - that is a compliance
   signal, not a command failure. Read its stdout; do not "retry" or
   treat the tool as broken.
