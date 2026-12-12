# Threshold Math

**Live:** https://thresholdmath.lailarallc.com

A volume rebate threshold decides two things at once: what the program pays, and who sits just short of the next tier. Threshold Math lets a program owner drag the tier thresholds, rates, methods and growth bonus of the Galewick distributor rebate and see the total payout, each distributor's payout, and who is within reach of a threshold, all computed in the browser on Galewick's 2025 volumes. Galewick and its 20 distributors are invented; the rebate arithmetic matches the Payout Math and Reserve Math engines to the cent.

## What it does

- Published rules pay $396,508.76 for 2025, the figure Payout Math and Reserve Math both reach, matched for every distributor in every quarter.
- Five views: the verdict, the rules panel, who gets what, the cliff map, and method and limits.
- Quarterly reset (published) or annual reset; annual mode has no published figure to check against.
- The design lives in the URL; nothing leaves the page.

## Stack

- SvelteKit 2 with adapter-static, Svelte 5, Vite 8 (static site on Cloudflare Pages)
- Engine in plain JavaScript, integer cents and rates in millionths
- Python standard library oracle in CI, cross-checked against the vendored Payout Math engine
- playwright-core for the browser design gate (test only)
- lailara-frame v1.5.1 styling

## Run

```
npm ci
npm test
python -I -m unittest discover -s tests
npm run build
npm run test:browser
npm run dev
```

---

Built by [Lailara LLC](https://lailarallc.com) — data hygiene and analytics consulting for specialty food brands scaling into national retail.
