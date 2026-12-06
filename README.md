# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/hamdantzy21/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/hamdantzy21/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar ranks pre-token DeFi protocols by what their token would be worth if their record stayed as it is — and shows a reader how to farm each one. It reads a sealed DefiLlama snapshot (758 protocols, as of 2026-11-14), covers all 40 protocols on the watchlist plus 163 early pre-token finds below the $50M floor, and renders a sortable, filterable dashboard with a detail view for every protocol.

## How the value is scored (model radar-2)

Implied value = TVL × category multiple × growth × maturity × breadth. Every factor comes from the snapshot itself; no protocol name is special-cased.

1. **Comparables anchor.** The base multiple for a category is the median market-cap-to-TVL ratio of the live-token protocols in that same category, in this snapshot (snapshot-wide median 0.169 where a category has fewer than 4 live tokens). Multiples are clamped to 0.05–1.00.
2. **Momentum.** Seven-day TVL change, clamped to −60%…+120%, weighted 0.6.
3. **Maturity.** Age since first tracked: 0.70 + min(age, 1460 days) / 1460 × 0.30. Unknown age counts as 365 days.
4. **Breadth.** Each extra chain adds 2%, up to 5 extra chains.

Exchanges, bridges and wrapped/staked products are never ranked on their own — they are not protocols waiting on a launch. Live-token protocols are shown separately, at the market's own value, never mixed into the board.

An implied value is this radar's own claim about what a token would be worth if the protocol's record stayed as it is. It does not predict whether or when a token is issued.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

`main.ts` runs on Node 22 (standard library only), reads the snapshot, writes `board.json`, `data.js`, `dashboard/` and `screenshots/` to the output directory, and writes `dossier.json` with the vendored make.fun library. The dashboard is a static page with no network: open `out/dashboard/index.html` in a browser.

## Layout

- `main.ts` — entrypoint: reads the snapshot, builds the board, writes the outputs
- `lib/model.ts` — the radar-2 model: comparables, scoring, farm plans
- `dashboard/` — the static dashboard (index.html, app.css, app.js)
- `screenshots/` — board, detail view and filtered view
- `vendor/makefun-board.ts` — make.fun's dossier builder
