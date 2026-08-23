# OPERATIONS HANDBOOK
## Automating GST + CA compliance for a business

Everything in this handbook is built, tested, and verified in
`gst-automation/` (193 tests, all figures hand-checked on multiple
sample corpora; every constants table verified against ground truth
and regression-pinned). The only missing input is the business's real
registers.

**AI harness**: the `gst-harness/` web platform (http://127.0.0.1:3080)
now runs a **GST Compliance** agent preset (`gst-compliance` in
`~/.gsth/.agent-presets/`, mounted and verified live end-to-end) that
operates this toolkit through bash with the legal guardrails baked into
its system prompt. Activate it by adding a model API key on the web
Models page; sessions see the `gst-india-compliance` skill
automatically.

---

## 0. Running commands (from anywhere)

`gst.sh` at the workspace root wraps the toolkit; paths stay relative to
wherever you run it:

    ./gst.sh month --data DATA/<biz> --out out --as-of 2026-08-31 --fy 2026
    ./gst.sh selftest
    ./gst.sh year --data DATA/<biz> --out out --books-turnover X --books-itc Y

(Equivalent without the wrapper: `cd gst-automation && python3 -m gstauto.cli ...`.)

## 1. One-time onboarding (10 minutes)

```bash
cd "GST HARNESS/gst-automation"
./quickstart.sh ../DATA/<business-name>
```

The wizard collects name / GSTIN (checksum-validated) / city /
pincode, drops register templates (`.template` files), and runs the
data doctor.

### ### Prove the install first

```bash
python3 -m gstauto.cli selftest
```

Recomputes every sample corpus and checks the hand-verified reference
figures (42,510 net cash after the Sec 16(2)(aa) 2B restriction; 3,500/6,500/500; QRMP 420,000; GSTR-9 tables).
`PASSED` means this machine reproduces the reference numbers exactly.

If your data is in Tally / Excel / any export

```bash
python3 -m gstauto.cli import --file <export.csv> --kind sales --dry-run
#   check the printed column mapping + UNMAPPED list
python3 -m gstauto.cli import --file <export.csv> --kind sales --set pos=27
```

Repeat with `--kind purchase | tds | twob`. Delimiters (tab/;/|),
Indian number formats (1,00,000), and state names/codes
(Maharashtra/MH -> 27) are handled automatically.

---

## 2. Every month

Start with status (OVERDUE items exit non-zero and must be resolved first):

    ./gst.sh status --data DATA/<biz> --as-of 2026-09-15

Then the one-command pack:

```bash
python3 -m gstauto.cli month --data ../DATA/<biz> --out out --as-of 2026-08-31 --fy 2026
```

This runs the doctor gate (blocks on errors; the full gate matrix is in
`gst-automation/README.md` - checksums, POS-vs-state both directions,
pincode-vs-state, duplicates, double-paste patterns, sequence gaps,
HSN-under-e-invoice, note-vs-invoice ordering), computes everything, and
writes `out/month_end_checklist.md`. If a return is past due and unfiled,
the run also quantifies the exposure (per-day late fee + Sec 50 interest
on the cash component) into `late_exposure.json` and the checklist.
Follow that page top to bottom:

| artifact | what to do with it |
|---|---|
| `report.txt` | the month at a glance; filing checklist with live [x] status |
| `gstr1.json` | import in the GSTR-1 offline tool -> upload -> file |
| `gstr3b_entry.csv` | key into the 3B online form (zero ambiguity) |
| `gstr3b_offline.json` | schema-check vs your utility version, then import |
| `pmt06_challan.json` | create the challan with these exact heads; pay |
| `einvoice/*.json` | submit via IRP/GSP; attach IRN+QR to invoices |
| `ewaybill/` | Part A per consignment > Rs 50,000 |
| `reconcile.json` | 2B vs books; fix mismatches before claiming ITC |
| `itc.json` | Rule 37 (180-day) check ran automatically |
| `tds.json` + `tds_26q_entry.csv` + `tds_challan_plan.csv` | ITNS-281 deposit + RPU rows |
| `tds --deposited dep.csv` | Sec 201(1A) interest @1.5%/month on late deposits (dep.csv: deductee_pan,section,payment_date,deposit_date) |

When each return is filed, record the ARN:

```bash
python3 -m gstauto.cli filings --add GSTR-1 082026 AA080226123456K 2026-09-10
```

Nothing is ever "filed" without an ARN in the ledger.

---

## 3. Quarterly / annual

```bash
# QRMP quarterly GSTR-1 (monthly data dirs merged)
python3 -m gstauto.cli gstr1 --data ../DATA/<biz> --quarter Q1 --out out/q1

# Year-end in ONE command (monthly packs + GSTR-9 + 9C + checklist
# + year_summary.md + itr_inputs_starter.json):
python3 -m gstauto.cli year --data ../DATA/<biz> --out out \
    --books-turnover <audited> --books-itc <books ITC>

# (manual alternative, e.g. re-running just the annual part)
python3 -m gstauto.cli gstr9  --data ../DATA/<biz> --months-dir out/months --out out
python3 -m gstauto.cli gstr9c --months-dir out/months --twob-dir out/twob \
    --books-turnover <audited> --books-itc <books ITC> --out out

# TDS quarterly: tds command already splits 24Q/26Q and prints due dates
# Income tax: the year command writes out/itr_inputs_starter.json with the
# GST turnover prefilled from GSTR-1; fill net_profit/book_profit from the
# audited P&L, then: gstauto itr --file out/itr_inputs_starter.json --out out
```

---

## 4. What stays human (by design)

- OTP / EVC / DSC verification
- Portal payment entry (amounts are prepared; you click pay)
- GSTR-9C reason classification and Part B certification (CA/auditor)
- Rate confirmations: TDS FY 2025-26 table, GST late-fee turnover tiers,
  MAT/slab rates - all flagged "verify with CA" in the outputs
- Portal passwords are never requested or stored

---

## 5. Safety nets built in

- **doctor gate**: GSTIN/PAN checksums, POS vs counterparty state both
  directions, pincode vs state, duplicate lines and note numbers,
  double-paste patterns, invoice-number sequence gaps, tax != rate x
  taxable, missing HSN (error when e-invoice applies), note-before-invoice
  ordering, domestic purchases without supplier GSTIN
- **Sec 16(2)(aa) ITC restriction**: domestic non-RCM ITC is claimed only
  for invoices present in GSTR-2B (Jan-2022 Rule 36(4)); exclusions are
  listed everywhere (report, JSON, checklist) with the rupee cost, and
  each gets a chase-the-supplier step. Without a 2B file the books ITC is
  claimed UNVERIFIED and flagged as such
- **strict enums**: unknown supply_type errors with the invoice number -
  a supply can never silently misclassify
- **strict periods**: a register spanning two months is rejected, never
  silently merged
- **filings ledger**: no "filed" claim without an ARN
- **cumulative 2B view**: multi-month 2B files are reconciled with a
  warning note so at-risk ITC is never over- or under-counted

---

## 6. Command reference (22 commands)

validate - doctor - import - gstr1 - gstr3b - einvoice - ewaybill -
reconcile - tds - itr - penalty - gstr9 - gstr9c - filings - calendar -
itc - month - year - selftest - submit - all  (21 commands)

Every command: `python3 -m gstauto.cli <command> --help`

## 7. Roadmap (needs your input)

| item | blocked on |
|---|---|
| First real month end-to-end | your registers in `DATA/<biz>/` |
| Direct GSP API submission | GSP credentials -> `~/.gsth/gsp.json` then `gstauto submit --form GSTR1 --out out` (client scaffold ready, 187 tests) |
| FY-specific rate sign-off | your CA confirming tables |
