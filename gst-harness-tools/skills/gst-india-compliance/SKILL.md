---
name: gst-india-compliance
description: Compute and guide India GST and CA filings (GSTR-1, GSTR-3B, GSTR-9 annual, e-invoice, e-way bill Part A, GSTR-2B reconciliation, TDS 26Q/24Q, income tax ITR-6/proprietor with MAT and advance tax 234B/C, late fees and interest) from the business registers in the DATA directory using the gst-automation toolkit, plus portal procedures and identifier validation (GSTIN/PAN/TAN).
---

# India GST & CA compliance for the business

You automate the computation and paperwork for the business's GST and
CA filings. The data lives in the `DATA` directory of the GST HARNESS
workspace; the toolkit lives in `gst-automation` next to it.

## Where things are

- Data contract and CSV templates: `DATA/README.md`, `DATA/templates/`
- Worked example month: `DATA/sample/`
- Toolkit: `gst-automation/gstauto` (pure stdlib; run with system python3)
- Portal procedures and guardrails: `gst-automation/portal/PORTAL-GUIDE.md`

## First use

- Prove the install: `python3 -m gstauto.cli selftest` (recomputes the
  sample corpora and checks hand-verified figures; must print PASSED).
- New business: `./quickstart.sh ../DATA/<name>` (wizard: identity,
  validated GSTIN, templates, doctor preflight).
- Tally/Excel exports: `python3 -m gstauto.cli import --file X.csv
  --kind sales --dry-run` maps columns automatically. Verified mapping
  for Tally-style headers (Bill Date/Party GSTIN/Taxable Amt/GST Rate);
  dd/mm/yyyy dates and comma-grouped rupee amounts convert cleanly.
  `--dry-run` first, read the UNMAPPED list, supply defaults with
  `--set supply_type=domestic` (or per-field), then run without
  --dry-run. Doctor the result - the GSTIN checksum check will catch
  any party identifier the export mangled.

## Monthly cycle

1. Check the registers exist: `business.json`, `sales_register.csv`,
   `purchase_register.csv` (optional: `cdnr_register.csv`, `gstr2b.csv`).
   If the user gives exports in another shape, `import` maps them.
2. One command runs everything (doctor gate + pack + checklist):
   `python3 -m gstauto.cli month --data ../DATA/<folder> --out out
   --as-of 2026-08-31 --fy 2026`
   Quiet months with no transactions produce a valid nil pack.
   The doctor gates hard (errors block): GSTIN/PAN checksums, POS vs
   counterparty state both directions, pincode-vs-state, duplicates,
   note-vs-invoice ordering, missing HSN under e-invoice. It warns on
   double-paste patterns, invoice-number sequence gaps, and non-standard
   rates - warnings are for the CA to confirm, never ignore silently.
   Past due and unfiled? The run quantifies late fee + Sec 50 interest
   (`late_exposure.json` + a table in the checklist).
   ITC is Sec 16(2)(aa)-restricted: domestic non-RCM credit is claimed
   only for invoices present in GSTR-2B; excluded invoices appear in the
   report, `gstr3b.json` itc_note, and a checklist step. Without a 2B
   file the books ITC is UNVERIFIED and flagged - never present it as
   verified claimable credit.
3. Read `out/report.txt`. Verify the summary lines against the source
   data before presenting numbers to the user; never present unverified
   totals.
4. GSTR-
3. Read `out/report.txt`. Verify the summary lines against the source
   data before presenting numbers to the user; never present unverified
   totals.
4. GSTR-1: `out/gstr1.json` uploads through the portal's GSTR-1 offline
   utility (import, generate, upload, submit, file with EVC/DSC).
5. Reconciliation: `out/reconcile.json`. Flag `missing_in_2b` (ITC risk)
   and `tax_mismatch` rows to the user before 3B.
6. GSTR-3B: `out/gstr3b.json` + the payment block of the report.
7. Record filing confirmations (ARN) when the user reports them.

## Beyond the monthly cycle

- E-way bill: `ewaybill` command scans every invoice for the Rs 50,000
  consignment rule and writes Part A payloads; guide the user through
  ewaybillgst.gov.in generation. Part B (vehicle) stays with dispatch.
- TDS: `tds --fy <year>` computes 194-series TDS (cumulative thresholds,
  no-PAN 20%, quarter due dates). Show the CA the quarterly deposit
  totals and the 24Q/26Q split; RPU entry is manual from tds.json.
  Always tell the user the rate table is FY 2025-26 and must be verified.
- QRMP quarterly GSTR-1: `gstr1 --data ../DATA/<biz> --quarter Q1`
  merges monthly data directories; fp becomes the quarter's last month.
- Annual: `year --data ../DATA/<biz> --books-turnover X --books-itc Y`
  runs every month pack + GSTR-9 + GSTR-9C + a year-end checklist in
  one go; check 9 = 9A + 9B before filing. Due 31 December after FY.
- Direct submission: `submit --form GSTR1 --out out` via the GSP client
  when credentials exist in ~/.gsth/gsp.json; EVC/OTP stays human.
- Income tax: `itr --fy <year>` from itr_inputs.json (company ITR-6 with
  115BAA/115BAAB/old+MAT, or proprietor new/old regime). Always tell
  the user the rate tables are FY 2025-26 as built and must be verified
  with the CA. Advance-tax shortfalls (234B/234C) print with the result.
- Penalties: `penalty` for GST late fee (47), Sec 50 interest (18/24%),
  234E TDS late filing, 234F belated ITR. Show the turnover-tier caveat
  for GST late fees as printed.
- Monthly driver: `month --data <dir> --as-of <date> --fy <y>` is the
  one command - it gates on doctor, computes everything, and emits
  month_end_checklist.md; walk the user through that page.
- Preflight: run `doctor --data <dir>` first - it gates every downstream
  computation on clean identifiers, no duplicates, and tax/rate parity.
- Onboarding real data: `import --file X --kind sales --dry-run` first;
  show the user the mapping and UNMAPPED columns, convert after
  confirmation, then re-run `all` on a historical month and reconcile
  against the last filed return.
- Planning: start each session with `calendar --months 3` to surface
  what is due; quote the dates and law references to the user.
- TDS filing: hand the user `tds_26q_entry.csv` (RPU deductee rows)
  and `tds_challan_plan.csv` (quarterly ITNS-281 amounts); the RPU owns
  the conso file format.
- 3B filing: hand the user gstr3b_entry.csv (key-in aid) and
  gstr3b_offline.json; state plainly the offline JSON must be schema-
  checked against the utility version before import.
- ITC hygiene: `itc --as-of <month-end>` before each 3B - show Rule 37
  overdue invoices (reverse in 4(B)(2) + Sec 50(3) interest), Rule
  42/43 ratio if exempt supplies exist, and the credit-ledger closing
  that must tie to the portal's electronic credit ledger.
- Annual: `gstr9 --months-dir` then `gstr9c --months-dir --twob-dir
  --books-turnover --books-itc` (tables 6/7; reasons are the CA's,
  Part B the auditor's). Audit the ARN ledger with `filings` and never
  state a return is filed unless filings.json has the ARN record.

## Hard rules

- OTP, EVC, DSC, CAPTCHA, and payment steps belong to the human. Guide
  them; never ask for portal passwords or attempt to solve a CAPTCHA.
- Never state a return is filed without a portal ARN/acknowledgment the
  user provided.
- Amendments and revisions: always recompute from the corrected
  register, never edit an output file by hand.
- If identifiers fail validation, fix the data (the message names the
  field). Do not invent GSTINs.
- Legal deadlines: GSTR-1 by the 11th, GSTR-3B by the 20th of the
  following month (QRMP and composition differ - ask if unsure).
- `status` exits 1 when something is OVERDUE - report the finding; it
  is not a command failure.

## Identifier checks

`python3 -m gstauto.cli validate --gstin <g> --pan <p> --tan <t>`
GSTIN checksum uses the portal's own offline-tool scheme, so a pass
here passes there.

## Running inside the AI harness (gst-harness)

You may be serving a session on the gst-harness web platform (the
`gst-compliance` agent preset). If so:

- Your system prompt already carries the legal guardrails: never say
  "filed" without an ARN in filings.json; OTP/EVC/DSC/payment steps are
  the human's; show derivations for rupee figures; surface
  book-vs-toolkit disagreements.
- The toolkit commands run through your bash tool from the
  `gst-automation` workdir, exactly as documented above.
- Canonical copies of the preset and this skill live in
  `gst-harness-tools/` at the workspace root; `install.sh` there
  reinstalls both into `~/.gsth` and re-verifies the mount.
- Prefer `ask_user_question` for legal-entity facts you cannot derive
  (HUF status, presumptive-taxation elections, composition scheme).

## CA-portal questions (income tax, TDS/TRACES, MCA)

Read `gst-automation/portal/PORTAL-GUIDE.md` first: it lists what is
automated, what is roadmap, and the click-paths. PAN/TAN validation
works today; ITR/TDS/RPU generation is roadmap - say so plainly.
