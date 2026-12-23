# M13 Stop 12 fix1: Green `npm run check && npm run knip`

Fixes the three test failures that prevented `npm run check` from passing after Stop 12.

## Changes

- `tests/unit/production_owner_seed.spec.ts` — cleared `users` inside the global transaction in `group.each.setup` so earlier tests that commit a seeded owner (`6281298765432`) do not leak into the D160 production owner seed scenarios. No assertion weakened; no production code changed.
- `tests/browser/payments_flow.spec.ts` — updated `/staf/proses` selector from the removed `tab` role to the Stop 10 filter pill `getByRole('button', { name: /^Bayar \(/ })` and `'Terima tunai'`.
- `tests/browser/settings_flow.spec.ts` — profiling showed zero hanging waits (360 px: 21.5 s, 390 px: 19.1 s, 1440 px reached step 6 at 58.0 s across 21 page visits + axe audits + screenshots); added `.timeout(90_000)` on that test only, matching D154/D155.

## Verification

| Criterion | Status | Log |
| --- | --- | --- |
| `npm run check && npm run knip` | PASS | `tmp/evidence/M13-stop12-fix1/logs/check-and-knip.log` (exit 0) |

Exact excerpt from `tmp/evidence/M13-stop12-fix1/logs/check-and-knip.log`:

```text
ok   lint (49s)
ok   typecheck (16s)
ok   test (830s)

> umimaclean@1.0.0 knip
> knip

Configuration hints (2)
database/schema.ts  Remove from knip.json → ignore (no issues)                               
.css                Compiled extension excluded by knip.json → project (imports not followed)

exit 0
```
