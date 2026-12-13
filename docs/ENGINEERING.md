# Building Appeal Studio

[← Product overview](../README.md)

Appeal Studio connects a homeowner's question—“Do comparable sales support my assessment?”—to a repeatable research workflow. The engineering challenge is as much about incomplete evidence as it is about retrieving records: unknown bathrooms, conflicting listing details, different reference dates, and unusual transactions all affect what a comparison can honestly say.

## System at a glance

```mermaid
flowchart LR
    PVSC[PVSC public datasets] --> Adapter[Record normalization]
    User[User corrections and CSV input] --> Review[Property and sales review]
    Adapter --> Review
    Listings[Public listings and archives] --> Worker[Constrained retrieval Worker]
    Worker --> Review
    Review --> Engine[Screening and explainable ranking]
    Engine --> Model[Shared report model]
    Model --> Preview[Browser preview]
    Model --> PDF[Local PDF generation]
```

The application uses browser-native ES modules. A small Node.js server supports local development; a build script packages static assets and the listing API into a Cloudflare-compatible Worker. The ranking logic does not require a server or an external model.

## Four decisions worth looking at

### 1. Separate similarity from completeness

A home can match all three known characteristics while still lacking critical information. Appeal Studio therefore displays **known-detail match** and **data coverage** separately. Missing fields reduce coverage rather than becoming fabricated zeroes. Scores are withheld when too little is known.

Distance is a search filter based on Haversine straight-line distance. It does not contribute to similarity, and the interface explicitly notes that nearby coordinates can cross Halifax's harbour or the North West Arm. The match is a transparent heuristic, not a trained valuation model or a confidence score.

Explore: [comparison engine](../dist/engine.js) · [comparison tests](../comparison-test.mjs)

### 2. Preserve the origin of each fact

PVSC fields take priority. Supplementary listing metadata fills blank characteristics only when the property matches, and users can override values. Conflicting official and listing values remain reviewable. Bathroom totals never imply a full/half split; saved listing references are distinguished from current retrievals.

Explore: [property-detail reconciliation](../dist/property-details.js) · [provenance and conflict tests](../property-details-test.mjs)

### 3. Treat time as part of the data model

Assessment year, valuation date, physical-state date, and sale date describe different things. Sales queries support an inclusive date range across calendar years. The default is six calendar months before and after the valuation date, with month-end handling and retained user overrides. The same range governs retrieval and report eligibility.

Explore: [assessment-period helpers](../dist/assessment-period.js) · [PVSC adapter](../dist/pvsc.js) · [date-window tests](../sales-window-test.mjs)

### 4. Design the evidence as part of the product

The report is generated from a shared model so its finding agrees with the preview. Its visual hierarchy moves from conclusion to charts to supporting facts. Comparable cards retain inclusion status, missing facts, transaction flags, and source references. Photos have credits and capture context when available; missing photos are not replaced with unrelated property imagery.

Explore: [report model](../dist/report-model.js) · [PDF layout](../dist/report-pdf.js) · [evidence pages](../dist/report-evidence.js)

## Validation

The repository includes focused executable checks for ranking, input validation, retrieval failures and limits, suggestion screening, pagination, the ten-property report cap, date boundaries, provenance, report findings, PDF generation, and listing retrieval restrictions.

Run the checks from the repository root:

```sh
node scripts/build-worker.mjs
for suite in test pvsc-test comparison-test pagination-test screening-test report-test photo-test property-details-test sales-window-test; do
  node "$suite.mjs" || exit 1
done
```

`report-test.mjs` writes an explicitly fictional QA PDF to the system temporary directory; it does not represent a real transaction. The sample in this repository was exported from the working app with fictional records, then rendered and visually reviewed. Live lookup, comparison selection, preview, and PDF download have also been exercised in the browser.

This is local test coverage and documented browser validation; it is not a claim of exhaustive device testing or a configured CI pipeline.

## Current tradeoffs

- **No persistent project store.** Browser memory keeps the workflow simple, but refresh clears the session. The PDF is the durable output.
- **Limited supplementary sources.** Public listing retrieval is best effort, not a comprehensive real-estate search or MLS integration. Address matches and source dates help prevent misleading attachments.
- **No appraisal adjustments.** Sale prices are not adjusted for time, condition, waterfront, or size. The finding is descriptive and may be preliminary when transaction terms remain unverified.
- **No automatic neighbourhood boundary model.** Straight-line proximity does not establish equivalent location or water access.

See the [complete operating guide](../README_2026-11-28.md) for thresholds, licensing, provider behavior, and deployment details.
