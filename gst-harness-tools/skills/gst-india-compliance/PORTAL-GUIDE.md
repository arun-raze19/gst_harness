# India GST & CA Portal Playbook

What can be automated end-to-end (data -> computation -> payload), what
must stay human (OTP, DSC, payment), and the exact click-path for each
portal. The gst-harness agent uses this file when guiding a filing.

## Legal & practical guardrails

- Government portals (gst.gov.in, incometax.gov.in, traces.tdscpc.gov.in,
  mca.gov.in) require OTP/EVC/DSC at decisive steps. **Those steps stay
  with the human.** No stored passwords without the user's explicit
  instruction; no CAPTCHA solving; never claim a return is "filed"
  unless the portal confirmation number was seen.
- Bulk machine submission is only legitimate through official APIs
  (GSP or the GST Public/API portal, apiportal.gst.gov.in). This
  toolkit produces payload files; a GSP account submits them.
- Payment (challan) is out of scope for automation: generate PMT-06
  details, let the human pay.

## Onboarding a business (first visit)

0. `doctor --data <dir>` - confirms identifiers, catches duplicates and
   tax/rate mismatches before any computation; never proceed on errors.
1. `import --file <export> --kind sales --dry-run` (repeat for

1. `import --file <export> --kind sales --dry-run` (repeat for
   purchase/tds/twob) - confirm the column mapping, then convert.
2. Validate identifiers: `validate --data <dir>`.
3. Run one historical month end-to-end (`all`) and compare GSTR-3B
   figures with the last actually-filed return before trusting the
   pipeline for a live period.

## What is due next

`gstauto.cli calendar --months 3` prints every statutory date in the
window: GSTR-1 (11th), GSTR-3B (20th; QRMP 22nd/24th by state), TDS
deposit (7th), TDS returns (quarter-end), advance tax (15 Jun/Sep/Dec,
15 Mar), ITR (31 Jul / 31 Oct audit), GSTR-9/9C (31 Dec). Use it at the
start of each visit to plan the month.

## The monthly command

`gstauto month --data <dir> --out out --as-of <date> --fy <year>` runs
the doctor gate, the full computation pack (GSTR-1/3B + portal
artifacts, e-invoice, e-way bill, 2B reconcile, ITC rule check, TDS),
reads the filings ledger for missing confirmations, restricts ITC to
2B-present invoices (Sec 16(2)(aa); each exclusion gets a chase-the-
supplier checklist step), quantifies late exposure when a return is
past due and unfiled, and writes `month_end_checklist.md` - artifacts,
due dates, and the numbered
portal steps with every OTP/EVC/DSC/payment point marked as yours.
Follow that one page; record ARNs at the end.

## Monthly GST cycle (normal taxpayer)

| step | tool | deadline |
|---|---|---|
| 1. Collect registers in DATA/ | templates in DATA/templates | ongoing |
| 2. Compute GSTR-1 + review | `python3 -m gstauto.cli gstr1 --data DATA/<biz> --out out` | 11th |
| 3. Upload on portal | GSTR-1 offline tool import of out/gstr1.json -> generate -> upload | 11th |
| 4. Download GSTR-2B, reconcile | `gstauto.cli reconcile` -> out/reconcile.json | 14th |
| 5. Compute GSTR-3B | `gstauto.cli gstr3b` -> out/gstr3b.json | 20th |
| 6. File 3B + pay | portal table entry from report.txt; human pays | 20th |

### GSTR-1 portal click-path
1. gst.gov.in -> Login (GSTIN/username + password -> OTP to registered mobile/email).
2. Services -> Returns -> Dashboard -> Financial Year + Month -> GSTR-1 -> Prepare Online.
3. Either upload section JSONs produced by the offline tool, or import
   `out/gstr1.json` via the offline utility (download it from the portal
   page) and upload the generated file.
4. Verify liabilities across sections vs `out/report.txt`, then Submit ->
   File with DSC/EVC. Record the ARN in DATA/filings.json (append).

### Payment (PMT-06)

`out/pmt06_challan.json` (written with every 3B/month run) carries the
head-wise split: tax under IGST/CGST/SGST, and interest/late fee split
equally between CGST and SGST (IGST never carries fee or interest -
portal rule). Create the challan on the portal with these exact heads,
pay, then complete 3B filing. Pay by the due date to avoid Sec 50
interest and Sec 47 late fee entirely.

### GSTR-3B click-path

`gstauto gstr3b` (also part of `all`) writes three artifacts:
- `gstr3b.json` - full computation (tables 3.1 to 6);
- `gstr3b_offline.json` - offline-utility-style import file (ty codes
  IMPG/IMPS/ISRC/ISD/OTHR). VERIFY the schema against your utility
  version before direct import - key names shift between releases;
- `gstr3b_entry.csv` - table/row/value list (3.1(a)...6) a human can
  key into the online form in minutes; identical numbers.

Old flow (Returns -> GSTR-3B -> prepare online): open the entry CSV
alongside, key table by table, then offset liability via electronic
credit/cash ledger in Table 6 and file with OTP/EVC.
1. Returns Dashboard -> GSTR-3B -> Prepare Online.
2. Enter Table 3.1/3.2/4/5/6 figures straight from `out/gstr3b.json` +
   report.txt payment block.
3. Offset liability (Table 6 auto-fills from electronic credit ledger;
   verify it matches the computed set-off), pay net cash via PMT-06,
   then File. Record ARN.

### e-invoice (turnover > 5 crore or inter-state B2B to large buyers)
- Payloads: `out/einvoice/INV-*.json` (IRP v1.03 shape).
- Submission routes: (a) GSP/API bulk, (b) portal "e-Invoice > Bulk
  Generation" upload (JSON up to a limit per file), (c) ERP integration.
- Response: IRN + signed QR per invoice; store under out/einvoice-responses/.

### e-way bill (movement > Rs 50,000)
- `gstauto.cli ewaybill` flags every invoice over Rs 50,000 (with the
  reason: inter/intra, registered/unregistered) and writes Part A
  payloads to `out/ewaybill/`.
- ewaybillgst.gov.in (same login as GST portal): Generate New ->
  For Own Reference paste/attach, or use Bulk Generation upload
  (out/ewaybill/*.json) for many invoices. Part B (vehicle number)
  is filled at dispatch - or by the transporter via ENR.
- Exports: TransType 2; keep shipping-bill linkage for EPWG refund.

### TDS / 26Q / 24Q (quarterly)

`gstauto tds` writes `tds_26q_entry.csv` (one row per deductible
payment: PAN, name, section, date, amount, rate, TDS) and
`tds_challan_plan.csv` (quarter deposit totals for challan ITNS-281).
Key the entry rows into RPU's deductee annexure; the RPU owns the
conso-file format. Deposit by the 7th, file by the quarter-end date
the CLI prints (24Q salary + 26Q non-salary).

### Preflight with `doctor`
- `gstauto.cli tds --data DATA/<biz> --fy 2026` computes section-wise
  TDS with cumulative thresholds, no-PAN 20% (206AA), quarter totals
  and statutory dates. Deposit via TIN/NSDL challan 281 by the 7th
  (March quarter: 30 April; March salary: 7 May).
- Return filing: TRACES RPU (rpu.tdscpc.gov.in) - enter the deductee
  rows from `out/tds.json` (PAN, section, payment date, amount, TDS),
  validate with FVU, upload at incometax.gov.in. Salary goes to 24Q,
  everything else to 26Q. Q4 due dates: 24Q 15 May, 26Q 31 May.
- Verify the FY 2025-26 rate table with the CA before filing (rates
  were amended 1 Oct 2024).

## Annual

One command does the whole year (monthly packs + GSTR-9 + GSTR-9C +
year-end checklist):

    python3 -m gstauto.cli year --data DATA/<biz> --out out \
        --books-turnover <audited> --books-itc <books ITC>

It expects the same monthly data directories used all year
(`042026/`, `052026/`, ...), so nothing needs re-organising in
December. Outputs: `gstr9.json` (tables 4-9 + 9==9A+9B check),
`gstr9c.json` (tables 6/7 with differences and direction),
`year_end_checklist.md`. Without `--books-*` the 9C is skipped with a
clear message. GSTR-9 is due 31 December after the FY.

## ITC hygiene (before every 3B)

Run `gstauto itc --as-of <month-end>`:
- Rule 37 flags invoices unpaid past 180 days - reverse the ITC in 3B
  table 4(B)(2) and pay Sec 50(3) interest via DRC-03 if late;
- Rule 42/43 computes the exempt-use reversal ratio from your exempt
  turnover and common credit;
- the credit ledger must tie to the electronic credit ledger on the
  portal before utilising credit in 3B table 6.

## Annual cycle (December-January)

- GSTR-9: `year` (or `gstr9 --months-dir` over existing monthly
  outputs); verify 9 = 9A + 9B, then file on the portal
  (Returns -> Annual Return).
- GSTR-9C (turnover > 2 crore, reconciliation mandatory): `gstr9c
  --months-dir ... --twob-dir ... --books-turnover ... --books-itc`
  computes tables 6 and 7 with differences and direction. The CA
  classifies the reasons; Part B certification belongs to the auditor.
  File via Returns -> Reconciliation Statement after GSTR-9.
- Ledger audit: `filings` lists every ARN recorded for the year; any
  month without GSTR-1/GSTR-3B records must be resolved before 9/9C.

## CA-side portals (income tax, TDS, MCA, payroll)

`gstauto calendar` now carries the full compliance year: GST (1/3B/9),
TDS (deposit + 24Q/26Q), advance tax, ITR dates, PF/ESI (15th monthly;
amounts from payroll software), and the MCA annual cycle (AGM 30 Sep,
DIR-3 KYC 30 Sep, ADT-1 15 Oct, AOC-4 30 Oct, MGT-7/7A 29 Nov - assumes
AGM by 30 Sep for a March FY-end; verify for your company).

## CA-side portals (income tax, TDS, MCA)

- incometax.gov.in: `gstauto.cli itr --fy <year>` computes the ITR-6
  (company) or proprietor liability (out/itr.json): tax, surcharge,
  cess, MAT/MAT-credit, TDS/advance-tax credits, net payable or refund,
  and the advance-tax schedule with 234B/234C. Portal flow: e-File ->
  Income Tax Returns -> File; enter the computed figures (or prepare in
  the offline utility JSON), verify prefilled 26AS/AIS credit against
  the credits block, then submit with EVC (Aadhaar OTP) or DSC.
  Belated filing: penalty 234F via `gstauto.cli penalty --itr-234f`.
- traces.tdscpc.gov.in: TDS return (24Q/26Q) correction flows; RPU file
  preparation is roadmap. Deductee rows for RPU entry come from
  out/tds.json; late-filing fee via `penalty --tds-234e`.
- mca.gov.in: AOC-4/MGT-7 filings need DSC + role checks; roadmap.

## Penalty & interest quick checks

- `penalty --gst-return GSTR-1 <due> <filed> [--nil]` - Sec 47 late fee
  (Rs 50/day, Rs 5,000 cap; Rs 20/day, Rs 1,000 nil; turnover-tiered
  caps from Oct 2022 flagged).
- `penalty --gst-interest <amount> <from> <to> [--interest-24]` - Sec 50
  simple interest 18% (50(1) delayed payment) or 24% (50(3) wrongly
  availed and utilised ITC).
- `penalty --itr-234f <income> <due> <filed>` - belated ITR fee.

## Data security

DATA/ holds business-critical financial data. Keep the directory local;
never commit it; the toolkit writes nothing outside --data/--out.
