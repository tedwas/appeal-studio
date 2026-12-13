<div align="center">

# ⚓ Appeal Studio

### From property assessment to a clearer case.

A Halifax, Nova Scotia property research tool that turns official assessment records and nearby sales into a report homeowners can review, understand, and use to prepare an appeal.

**Official open data · Explainable comparisons · Designed PDF reports**

[Product walkthrough](#a-three-step-workflow) · [Sample report](docs/examples/halifax-assessment-report.pdf) · [Engineering](docs/ENGINEERING.md) · [Run locally](#run-it-locally)

</div>

> **Personal result: almost CAD $250,000 off my assessed property value.**
>
> I used Appeal Studio to support my own property assessment appeal and was able to reduce my assessed value by almost $250,000.
>
> — Theodore Wasserman, creator of Appeal Studio

![Appeal Studio landing page, with Halifax harbour artwork and an invitation to compare a property assessment](docs/images/product-home.jpg)

## The problem

An assessment notice gives a homeowner a number. Understanding whether nearby sales support that number takes more work: finding records, checking which homes are comparable, reconciling missing details, and assembling evidence someone else can follow.

Appeal Studio brings that work into one guided flow. It retrieves public PVSC records, makes differences and unknowns visible, and produces a branded PDF with the comparison, charts, property details, and linked sources.

## A three-step workflow

| 01 — Select & confirm | 02 — Compare | 03 — Prepare |
| :--- | :--- | :--- |
| Search a Halifax address or assessment account number. Confirm the assessment period and property characteristics. | Review suggested sales by size, rooms, lot, and other known details. Keep or swap the default ten homes. | Read the assessment comparison, inspect the evidence, and download the finished PDF. |

**The details that make it useful**

- **Less manual entry.** Official assessment, dwelling, land, and sale records load from PVSC. Available public listing facts can fill gaps, with distinct source labels and user overrides.
- **Dates that reflect the assessment cycle.** The notice year and valuation date are separate. An editable sales window defaults to six months either side of the valuation date, including sales across calendar years.
- **Comparisons you can inspect.** Known-detail match and data coverage are separate measures. Straight-line distance, missing fields, and unusual transaction flags stay visible.
- **A focused default, with room to investigate.** Ten suggestions per page, optional columns, direct property-ID additions, manual entry, and CSV import. Final reports include at most ten homes.
- **A report built for reading.** A finding up front, price and coverage charts, credited photos where available, comparable fact cards, and a linked source register.

<details>
<summary><strong>See the comparable-sales review screen</strong></summary>

![Comparable-sales review showing the subject property alongside nearby sales, with size, bedrooms, bathrooms, lot and straight-line distance](docs/images/comparable-review.jpg)

The subject anchors the first row. The table scrolls horizontally for additional fields; selection, column settings, and advanced research controls remain available in the workflow.

</details>

## The finished report

The nautical identity carries through from the application to the downloaded document. Summary, analysis, and detailed evidence each have their own page layout.

<table>
<tr>
<td width="33%"><a href="docs/images/report-cover.png"><img src="docs/images/report-cover.png" alt="Report cover with Appeal Studio branding, Halifax illustration and preliminary assessment comparison"></a></td>
<td width="33%"><a href="docs/images/report-charts.png"><img src="docs/images/report-charts.png" alt="Report charts comparing sale prices to the assessment, and showing match separately from data coverage"></a></td>
<td width="33%"><a href="docs/images/report-evidence.png"><img src="docs/images/report-evidence.png" alt="Supporting evidence page with comparable property cards, inclusion status, review flags and source references"></a></td>
</tr>
<tr><td><strong>A clear opening</strong><br>Finding, context, and next step.</td><td><strong>Visual analysis</strong><br>Prices, match, and information gaps.</td><td><strong>Traceable evidence</strong><br>Facts, exclusions, and references.</td></tr>
</table>

**[Open the complete sample report →](docs/examples/halifax-assessment-report.pdf)**

The comparison screen and PDF export use fictional addresses, property details, and sale figures. The credited photograph appears as an illustration. [Capture details and source credits](docs/SCREENSHOTS.md).

## Engineering behind the experience

**JavaScript ES modules · HTML & CSS · Node.js 22 · Cloudflare-compatible Worker · jsPDF**

| Decision | Why it matters |
| :--- | :--- |
| Separate retrieval, comparison, and reporting modules | Data-source changes can be handled independently of ranking and report presentation. |
| Shared report model | The browser preview and PDF use the same findings, selected sales, and evidence. |
| Field-level provenance | Official records, listing fallbacks and user corrections remain distinguishable. |
| Explicit data-quality handling | Oversized searches fail visibly; ambiguous records and missing characteristics are not silently treated as reliable evidence. |
| Local PDF generation | The document is assembled in the browser without sending report contents to a PDF service. |
| Constrained listing retrieval | Exact-address checks, allowed hosts, redirect controls, response limits, and archive dates govern supplementary retrieval. |

[Read the architecture, tradeoffs, and validation case study →](docs/ENGINEERING.md)

## Run it locally

Requires **Node.js 22 or later**. No package installation or API keys are needed.

```sh
git clone https://github.com/tedwas/appeal-studio.git
cd appeal-studio
node scripts/dev-server.mjs
```

Open **[localhost:8765](http://127.0.0.1:8765)**. Public-source lookups require internet access.

For deployment, run `node scripts/build-worker.mjs`. See the [setup and deployment guide](README_2026-11-28.md#run-or-deploy) for the generated Worker, static-host limitations, and hosting configuration.

## Scope & data

Built for **Halifax Regional Municipality, Nova Scotia, Canada**. PVSC provides the official open data; listing details and photos are supplementary, with incomplete source coverage and no licensed MLS feed. User-provided records are supported. Nova Scotia dates and the editable research window are not universal assessment rules.

The comparison uses transparent product heuristics and unadjusted sale prices. It is a research aid, not a formal appraisal, a forecast of tax savings, or a guarantee of appeal success. Session data is held in browser memory and clears on refresh; external lookups contact their respective providers.

[Detailed methodology, sources, and limitations](README_2026-11-28.md) · [PVSC assessment appeals](https://www.pvsc.ca/assessment-appeals)

---

<div align="center">
<strong>Appeal Studio</strong><br>
Halifax, Nova Scotia · Independent research tool · Not affiliated with HRM or PVSC
</div>
