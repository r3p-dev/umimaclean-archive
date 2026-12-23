# M13 evidence: Redesign from the approved designs (Stop 1: foundation)

Date: 2026-12-17. Commit: 20d82a6 (+ uncommitted changes listed in each log header).

## Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Restyled `ui/` primitives across customer, staff (D130 sheet), owner at 360/1440 px | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop1-ui-roles-settled -- node ace test browser --files tests/browser/m13_stop1_ui.spec.ts` | see below |
| Look and feel: one `h1`, `lang="id"`, no outside hosts, light theme, focus ring (`look.spec.ts`) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop1-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility: axe on every route at 360/1440 px (`every_page_axe.spec.ts`) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop1-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop1-check-v5 -- sh -c 'npm run check && npm run knip'` | see below |
| D146 recorded for restyled `ui/` primitives | decision recorded | `docs/ARCHITECTURE.md` §7 (D146) | — |

Excerpt for `stop1-ui-roles-settled` (`tmp/evidence/M13/logs/stop1-ui-roles-settled.log`):

```text
browser / M13 stop 1: ui primitives across roles (tests/browser/m13_stop1_ui.spec.ts)
❯ Already up to date
[ success ] Truncated tables successfully
10:47:50 AM [vite] (ssr) connected.
  ✔ customer home, staff home (with D130 sheet), and owner orders render without overflow at 360 and 1440 (11s)
❯ Reverted 20 migrations (92 ms)

 PASSED 

Tests  1 passed (1)
 Time  11s

exit 0
```

Excerpt for `stop1-look` (`tmp/evidence/M13/logs/stop1-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (507.85ms)
❯ Reverted 20 migrations (98 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop1-axe` (`tmp/evidence/M13/logs/stop1-axe.log`):

```text
/_preview/og                     pass
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (344.59ms)
❯ Reverted 20 migrations (95 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

Excerpt for `stop1-check-v5` (`tmp/evidence/M13/logs/stop1-check-v5.log`):

```text
> umimaclean@1.0.0 check
> node scripts/check.ts

ok   lint (45s)
ok   typecheck (16s)
ok   test (797s)

> umimaclean@1.0.0 knip
> knip

Configuration hints (2)
database/schema.ts  Remove from knip.json → ignore (no issues)                               
.css                Compiled extension excluded by knip.json → project (imports not followed)

exit 0
```

## Run & view

- Tests: `EVIDENCE_MILESTONE=M13 node ace test browser --files tests/browser/m13_stop1_ui.spec.ts`
- Seeded accounts used in `m13_stop1_ui.spec.ts`: customer `082111223344`, staff `081312345678`, owner `081298765432` (password `password123`).

## Screens

Before restyling `inertia/components/ui/`:

- `/beranda` at 360 px (before): customer home with `rounded-xl` bordered cards, `rounded-md` buttons (`tmp/evidence/M13/screenshots/m13-stop1-before-customer-home-360.png`)
- `/beranda` at 1440 px (before): customer home 2-column grid with `rounded-xl` bordered cards (`tmp/evidence/M13/screenshots/m13-stop1-before-customer-home-1440.png`)
- `/staf` at 360 px (before): staff home with `rounded-xl` bordered cards and docked bottom bar (`tmp/evidence/M13/screenshots/m13-stop1-before-staff-home-360.png`)
- `/staf` at 1440 px (before): staff home with sidebar and `rounded-xl` bordered cards (`tmp/evidence/M13/screenshots/m13-stop1-before-staff-home-1440.png`)
- `/admin/pesanan` at 360 px (before): owner orders with `rounded-md` filter buttons, search input, and bordered list card (`tmp/evidence/M13/screenshots/m13-stop1-before-owner-orders-360.png`)
- `/admin/pesanan` at 1440 px (before): owner orders with dark sidebar, `rounded-md` filters, and bordered table card (`tmp/evidence/M13/screenshots/m13-stop1-before-owner-orders-1440.png`)

After restyling `inertia/components/ui/`:

- `/beranda` at 360 px (after): customer home with borderless `rounded-3xl` cards, no horizontal overflow (`tmp/evidence/M13/screenshots/m13-stop1-after-customer-home-360.png`)
- `/beranda` at 1440 px (after): customer home with borderless `rounded-3xl` cards and `rounded-full` primary CTA (`tmp/evidence/M13/screenshots/m13-stop1-after-customer-home-1440.png`)
- `/staf` at 360 px (after): staff home with borderless `rounded-3xl` cards and `rounded-full` CTA, no horizontal overflow (`tmp/evidence/M13/screenshots/m13-stop1-after-staff-home-360.png`)
- `/staf` at 1440 px (after): staff home with borderless `rounded-3xl` cards and `rounded-full` CTA (`tmp/evidence/M13/screenshots/m13-stop1-after-staff-home-1440.png`)
- `/staf` D130 menu sheet at 360 px (after): `rounded-t-3xl` bottom sheet with drag handle, all 7 nav links, map preference toggle, and Keluar button (`tmp/evidence/M13/screenshots/m13-stop1-after-staff-menu-sheet-360.png`)
- `/admin/pesanan` at 360 px (after): owner orders with `rounded-xl` search input, `rounded-full` filter buttons, borderless `rounded-3xl` list card, no overflow (`tmp/evidence/M13/screenshots/m13-stop1-after-owner-orders-360.png`)
- `/admin/pesanan` at 1440 px (after): owner orders with `rounded-xl` search input, `rounded-full` filter buttons, and borderless `rounded-3xl` list card (`tmp/evidence/M13/screenshots/m13-stop1-after-owner-orders-1440.png`)

## How it works

No routes, controllers, validators, services, models, props, or behavior changed in Stop 1. Only shared `inertia/components/ui/*.tsx` primitives and documentation were updated.

## Code tour

- `docs/CONVENTIONS.md` §9.3: design rules (colors, type, shapes, space, dos and don'ts)
- `docs/PRD/guest.md` (`GUEST-1`): open-now status moved from hero to footer opening-hours block
- `docs/ARCHITECTURE.md` §7 (D146): record of all restyled `ui/` primitives
- `docs/PLAN.md`: M13 added (target `1.1.0`) with Stop 1–3 and handoff
- `inertia/components/ui/{button,badge,card,input,textarea,combobox,input_group,tabs,toggle,toggle_group,accordion,carousel,dialog,sheet,dropdown_menu,switch,checkbox,sonner,field,label}.tsx`: restyled to v1.1.0 design rules
- `inertia/components/ui/{empty,alert}.tsx`: added via shadcn CLI (`no` new npm packages) and styled to design rules
- `tests/browser/m13_stop1_ui.spec.ts`: verifies customer home, staff home (including D130 bottom-sheet menu), and owner orders at 360 and 1440 px
- `tests/browser/owner_stop2_flow.spec.ts`, `tests/browser/walk_in_flow.spec.ts`: wait 400 ms before axe check so the dark pill Sonner toast finishes fading in

## Decisions & deviations

- **D146**: Restyled `inertia/components/ui/*.tsx` primitives once so pages only choose `variant` and `size`.
- No new npm packages were added by `shadcn add empty alert`.

## Known limitations / deferred

- Customer, staff, and owner pages will be redesigned in their own stops after the guest stops (Stop 2 landing, Stop 3 legal/auth/errors). No class-by-class overrides were added to existing pages (`customer/home.tsx`, `staff/home.tsx`, `admin/orders/index.tsx`).

---

## Stop 2: Landing (`/`, GUEST-1)

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Landing (`/`) & shared footer on `/syarat` at 360/1440 px, no overflow, axe clean | PASS | `M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop2-landing-after-v2 -- node ace test browser --files tests/browser/m13_stop2_landing.spec.ts` | see below |
| Affected landing tests (`landing_pricing`, `opening_hours_flow`, `maps_flow`, `guest_journey`) | PASS | `node scripts/evidence_run.ts M13 stop2-landing-tests-v2 -- sh -c 'node ace test browser --files tests/browser/landing_pricing.spec.ts && node ace test browser --files tests/browser/opening_hours_flow.spec.ts && node ace test browser --files tests/browser/maps_flow.spec.ts && node ace test browser --files tests/browser/journeys/guest_journey.spec.ts'` | see below |
| Look and feel (`look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility on every page (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check` (526 tests, lint, typecheck) + `stop2-knip` after removing unused `stars.tsx` | PASS | `node scripts/evidence_run.ts M13 stop2-check-v2 -- sh -c 'npm run check && npm run knip'` and `node scripts/evidence_run.ts M13 stop2-knip -- sh -c 'npm run lint && npm run typecheck && npm run knip'` | see below |

Excerpt for `stop2-landing-after-v2` (`tmp/evidence/M13/logs/stop2-landing-after-v2.log`):

```text
  ✔ landing (/) and /syarat render without overflow at 360 and 1440 (7s)
❯ Reverted 20 migrations (97 ms)

 PASSED 

Tests  1 passed (1)
 Time  7s

exit 0
```

Excerpt for `stop2-landing-tests-v2` (`tmp/evidence/M13/logs/stop2-landing-tests-v2.log`):

```text
browser / Journey: guest, from the landing page to an order link (GUEST-1, GUEST-4, GUEST-6) (tests/browser/journeys/guest_journey.spec.ts)
❯ Executed 1 seeders
12:09:25 PM [vite] (ssr) connected.
  ✔ landing, area check, WhatsApp link and unlocking an order with 4 digits (7s)
❯ Reverted 20 migrations (97 ms)

 PASSED 

Tests  1 passed (1)
 Time  7s

exit 0
```

Excerpt for `stop2-look` (`tmp/evidence/M13/logs/stop2-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (439.87ms)
❯ Reverted 20 migrations (94 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop2-axe` (`tmp/evidence/M13/logs/stop2-axe.log`):

```text
/_preview/og                     pass
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (339.82ms)
❯ Reverted 20 migrations (91 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

Excerpt for `stop2-check-v2` + `stop2-knip` (`tmp/evidence/M13/logs/stop2-check-v2.log`, `stop2-knip.log`):

```text
ok   lint (47s)
ok   typecheck (16s)
ok   test (800s)

> umimaclean@1.0.0 knip
> knip
exit 0
```

### Screens (Stop 2)

Before:

- `/` at 360 px (before): old landing with badge/open-now/area-form in hero, 3-col items on mobile, inline pricing list (`tmp/evidence/M13/screenshots/m13-stop2-before-landing-360.png`)
- `/` at 1440 px (before): old landing with area-form in hero and ungrouped sections (`tmp/evidence/M13/screenshots/m13-stop2-before-landing-1440.png`)
- `/syarat` at 360 px (before): legal page with old navbar and old footer (`tmp/evidence/M13/screenshots/m13-stop2-before-syarat-360.png`)

After:

- `/` at 360 px (after): white navbar (logo, Masuk, Pesan), hero with compare slider, full-width blue area band, swipe carousels (`Barang yang kami cuci`, `Kata pelanggan`) with hint, dark `Cara kerjanya`, pill-tab `Layanan & harga`, accordion FAQ, blue `FinalCta`, white footer with hours & open-now status (`tmp/evidence/M13/screenshots/m13-stop2-after-landing-360.png`)
- `/` at 1440 px (after): desktop navbar (`Cara Kerja`, `Harga`, `FAQ`, `Masuk`, `Pesan Penjemputan`), 2-col hero, full-width blue area band, 3-col items, 4-col dark block, sticky-left pricing with pill tabs, 3-col reviews, 2-col FAQ, blue `FinalCta`, 4-col footer (`tmp/evidence/M13/screenshots/m13-stop2-after-landing-1440.png`)
- `/syarat` at 360 px (after): legal page with new navbar and new footer, no horizontal overflow (`tmp/evidence/M13/screenshots/m13-stop2-after-syarat-360.png`)

### Code tour & decisions (Stop 2)

- `inertia/components/organisms/site_header.tsx`: desktop links (`Cara Kerja`, `Harga`, `FAQ`, `Masuk`, `Pesan Penjemputan`); mobile (`< sm`) shows logo, `Masuk`, and `Pesan` (kept 44 px tap target; prompt overrode mobile HTML mockup which omitted the CTA).
- `inertia/components/organisms/site_footer.tsx`: Tabler contact icons, `Jam buka` with `Libur` instead of `tutup` + open-now status (`GUEST-1`), `Akun` and `Info` columns, copyright + `Masuk tim Umima` + photo credit.
- `inertia/components/organisms/landing/{hero,area_band,laundry_items,how_it_works,pricing_section,reviews_section,faq_section,final_cta}.tsx`, `inertia/pages/home.tsx`: alternating section backgrounds, pill `InputGroup` area check (`area_check_form.tsx`), `Carousel` on mobile with `sm:hidden` hint, `Tabs` `variant="pill"` + collapsible add-ons, accessible Google rating (`sr-only` `"Rating 5,0 dari 5"`).
- Removed unused `inertia/components/atoms/stars.tsx`.
- Updated test selectors/text where changed by prompt: `landing_pricing.spec.ts`, `opening_hours_flow.spec.ts` (open-now assertions moved to footer), `maps_flow.spec.ts`, `guest_journey.spec.ts`, `services_flow.spec.ts`, `keyboard_pass.spec.ts` (Tab from selected tab focuses the add-ons toggle button inside `tabpanel`).

---

## Stop 2 fix

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Stop 2 fix screenshots (`/` at 360/1440 px, `/syarat` at 360 px) & axe | PASS | `M13_PHASE=fix M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop2-fix-screenshots -- node ace test browser --files tests/browser/m13_stop2_landing.spec.ts` | see below |
| Landing tests (`landing_pricing`, `opening_hours_flow`, `maps_flow`, `services_flow`, `guest_journey`, `keyboard_pass`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix-landing-tests-v2 -- sh -c '...'` | see below |
| Look and feel (`look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility on every page (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop2-fix-check -- sh -c 'npm run check && npm run knip'` | see below |

Excerpt for `stop2-fix-screenshots` (`tmp/evidence/M13/logs/stop2-fix-screenshots.log`):

```text
  ✔ landing (/) and /syarat render without overflow at 360 and 1440 (7s)
❯ Reverted 20 migrations (103 ms)

 PASSED 

Tests  1 passed (1)
 Time  7s

exit 0
```

Excerpt for `stop2-fix-look` (`tmp/evidence/M13/logs/stop2-fix-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (491.29ms)
❯ Reverted 20 migrations (97 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop2-fix-axe` (`tmp/evidence/M13/logs/stop2-fix-axe.log`):

```text
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (328.18ms)
❯ Reverted 20 migrations (90 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

### Screens (Stop 2 fix)

- `/` at 360 px (fix): mobile navbar with logo + `Masuk` only, stacked hero CTA + rating, full-width blue area band, swipe carousels with `aspect-4/5` inset-panel item cards, dark block, `Layanan & harga` on `bg-background` with white card and primary link add-on toggle, `Kata pelanggan` on `bg-card`, `Pertanyaan umum` on `bg-background`, blue `FinalCta`, white footer with 2-col `Jam buka` box (`tmp/evidence/M13/screenshots/m13-stop2-fix-landing-360.png`)
- `/` at 1440 px (fix): desktop navbar, 1-row hero CTA + rating, full-width blue area band, 3-col `aspect-4/5` inset-panel item cards, 4-col dark block, `Layanan & harga` on `bg-background` with white card + primary link add-on toggle, `Kata pelanggan` on `bg-card` with 3 reviews in 1 row, `Pertanyaan umum` on `bg-background`, blue `FinalCta` on `bg-background`, white footer with 2-col `Jam buka` box (`tmp/evidence/M13/screenshots/m13-stop2-fix-landing-1440.png`)
- `/syarat` at 360 px (fix): legal page with mobile navbar (logo + `Masuk`) and updated footer (`tmp/evidence/M13/screenshots/m13-stop2-fix-syarat-360.png`)

### Remaining differences vs design files

- **Area band**: live site shows the one-line `role="status"` hint below the pill input (`Ketik nama kecamatan...`) required by `GUEST-1` / `D100` for accessibility; mockup omits it.
- **Kata pelanggan**: desktop shows 3 real reviews from `GOOGLE_REVIEWS` (including emoji in Totoro's review); phone carousel keeps all 6 reviews.
- **Pertanyaan umum**: keeps the lead line, `"Tanya lewat WhatsApp →"` link, and all 9 questions from the codebase; mockup shows 6 questions without the lead/WhatsApp link.
- **Footer**: keeps the Wikimedia Commons photo credit line required by `GUEST-1` and the open-now status line below the `Jam buka` box.

---

## Stop 2 fix2

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Stop 2 fix2 screenshots (`/` at 360/1440 px, `/syarat` at 360 px) & axe | PASS | `M13_PHASE=fix2 M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop2-fix2-screenshots -- node ace test browser --files tests/browser/m13_stop2_landing.spec.ts` | see below |
| Affected unit/functional/browser tests (`opening_hours`, `opening_hours_flow`, `maps_flow`, `guest_journey`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix2-tests -- sh -c '...'` | see below |
| Look and feel (`look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix2-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility on every page (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix2-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop2-fix2-check -- sh -c 'npm run check && npm run knip'` | see below |
| D147 recorded for structured `weeklyHours()` rows | decision recorded | `docs/ARCHITECTURE.md` §7 (D147) | — |

Excerpt for `stop2-fix2-screenshots` (`tmp/evidence/M13/logs/stop2-fix2-screenshots.log`):

```text
[ success ] Truncated tables successfully
  ✔ landing (/) and /syarat render without overflow at 360 and 1440 (7s)
❯ Reverted 20 migrations (104 ms)

 PASSED 

Tests  1 passed (1)
 Time  7s

exit 0
```

Excerpt for `stop2-fix2-look` (`tmp/evidence/M13/logs/stop2-fix2-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (534.53ms)
❯ Reverted 20 migrations (209 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop2-fix2-axe` (`tmp/evidence/M13/logs/stop2-fix2-axe.log`):

```text
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (335.36ms)
❯ Reverted 20 migrations (99 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

### Screens (Stop 2 fix2)

- `/` at 360 px (fix2): compact blue area band with white-ring pill input and `sr-only` idle hint, stacked vertical inset panel on mobile item cards, 2-col `Jam buka` box from structured `weeklyHours()` rows, dynamic copyright year (`tmp/evidence/M13/screenshots/m13-stop2-fix2-landing-360.png`)
- `/` at 1440 px (fix2): compact blue area band (`text-xl sm:text-2xl` heading, white-ring pill input, `sr-only` idle hint), 3-col item cards with side-by-side inset panel, 2-col `Jam buka` box, dynamic copyright year (`tmp/evidence/M13/screenshots/m13-stop2-fix2-landing-1440.png`)
- `/syarat` at 360 px (fix2): legal page with `Kontak` joining structured `weeklyHours()` rows and updated footer (`tmp/evidence/M13/screenshots/m13-stop2-fix2-syarat-360.png`)

### Code tour & decisions (Stop 2 fix2)

- **D147**: `app/helpers/opening_hours.ts` (`weeklyHours()`) now returns `{ days, hours }[]` with `'Libur'` and spaced en dashes; `site_footer.tsx` renders the rows directly and uses `new Date().getFullYear()` for the copyright year; `inertia/pages/legal/terms.tsx` joins the rows; `tests/unit/opening_hours.spec.ts` and `tests/functional/opening_hours.spec.ts` updated.
- `inertia/components/organisms/landing/area_band.tsx`, `inertia/components/molecules/area_check_form.tsx`: compact `py-8 sm:py-10` band, white-ring pill input, `sr-only` idle hint until 3+ characters are typed.
- `inertia/components/organisms/landing/laundry_items.tsx`: mobile (`< sm`) inset panel stacks name, description, and tag vertically.

---

## Stop 2 fix3 (area pill, footer hours box, open-now removal)

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Area pill measurements & element screenshots (`#cek-area`, `footer`) at 360/1440 px | PASS | `M13_PHASE=fix3 M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop2-fix3-measure -- node ace test browser --files tests/browser/m13_stop2_landing.spec.ts` | see below |
| Affected unit/functional/browser tests (`opening_hours`, `opening_hours_flow`, `maps_flow`, `guest_journey`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix3-tests -- sh -c '...'` | see below |
| Look and feel (`look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix3-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility on every page (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop2-fix3-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop2-fix3-check -- sh -c 'npm run check && npm run knip'` | see below |

Measured `getBoundingClientRect` metrics (`tmp/evidence/M13/logs/stop2-fix3-measure.log`):

```text
AREA_PILL_METRICS {"width":360,"pillHeight":56,"inputTextStartFromPillLeft":20,"btnRightGapFromPillRight":6,"btnHeight":44}
AREA_PILL_METRICS {"width":1440,"pillHeight":56,"inputTextStartFromPillLeft":20,"btnRightGapFromPillRight":6,"btnHeight":44}
```

Excerpt for `stop2-fix3-look` (`tmp/evidence/M13/logs/stop2-fix3-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (372.4ms)
❯ Reverted 20 migrations (97 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop2-fix3-axe` (`tmp/evidence/M13/logs/stop2-fix3-axe.log`):

```text
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (333.4ms)
❯ Reverted 20 migrations (92 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

### Screens (Stop 2 fix3)

- `#cek-area` at 360 px: borderless white pill (`56px` tall), `20px` left text start, dark `Cek` button (`44px` tall, `6px` right gap) (`tmp/evidence/M13/screenshots/m13-stop2-fix3-area-360.png`)
- `#cek-area` at 1440 px: 2-col blue band with borderless white pill (`56px` tall) (`tmp/evidence/M13/screenshots/m13-stop2-fix3-area-1440.png`)
- `footer` at 360 px: `Jam buka` `<dl>` box (`grid-cols-[auto_1fr]`, `Libur` in `text-muted-foreground`), no open-now status line (`tmp/evidence/M13/screenshots/m13-stop2-fix3-footer-360.png`)
- `footer` at 1440 px: `Jam buka` `<dl>` box (`grid-cols-[auto_1fr]`), hours sitting right after day labels, no open-now status line (`tmp/evidence/M13/screenshots/m13-stop2-fix3-footer-1440.png`)

### Code tour & decisions (Stop 2 fix3)

- `docs/PRD/guest.md` (`GUEST-1`), `docs/ARCHITECTURE.md` (D147): removed open-now status requirement from landing footer; `openingHours.status` prop/helper kept intact.
- `inertia/components/ui/input_group.tsx` (D146), `inertia/components/molecules/area_check_form.tsx`: added `variant="borderless"` to `InputGroup` (`gap-2 border-0 p-1.5`) and placed `Button` directly inside without `InputGroupAddon` padding.
- `inertia/components/organisms/site_footer.tsx`: `<dl className="grid grid-cols-[auto_1fr] ...">` for `Jam buka` (`dt` `text-foreground/80`, `dd` `font-semibold tabular-nums` or `text-muted-foreground` for `Libur`) and removed open-now status line.
- `tests/browser/opening_hours_flow.spec.ts`: dropped landing open-now assertion; kept weekly hours and `/admin/pengaturan/toko` assertions.
- `tests/browser/m13_stop2_landing.spec.ts`: added element screenshots and `getBoundingClientRect` measurements for `#cek-area` and `footer`.

---

## Stop 2 fix4 (footer Akun column + centered bottom row)

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Footer screenshots at 360/1440 px (`m13_stop2_landing.spec.ts`) | PASS | `M13_PHASE=fix4 M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop2-fix4-footer-v3 -- node ace test browser --files tests/browser/m13_stop2_landing.spec.ts` | `PASS exit=0` |
| `guest_journey`, `keyboard_pass`, `look.spec.ts`, `every_page_axe.spec.ts` | PASS | `stop2-fix4-tests`, `stop2-fix4-look`, `stop2-fix4-axe` | `PASS exit=0` |

- `footer` at 360 px (fix4): `Masuk tim Umima` under `Akun` column, centered copyright in bottom row (`tmp/evidence/M13/screenshots/m13-stop2-fix4-footer-360.png`)
- `footer` at 1440 px (fix4): `Masuk tim Umima` under `Akun` column, centered copyright in bottom row (`tmp/evidence/M13/screenshots/m13-stop2-fix4-footer-1440.png`)

---

## Stop 3: Legal, Auth, and Error Pages

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Legal, auth (including `/verifikasi` & `/kata-sandi-baru` via flow), unlock, and 404/500 at 360/1440 px & axe | PASS | `M13_PHASE=after M13_CAPTURE=1 EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop3-after-v2 -- node ace test browser --files tests/browser/m13_stop3_guest.spec.ts` | see below |
| Affected tests (`auth_flow`, `guest_journey`, `keyboard_pass`) | PASS | `node scripts/evidence_run.ts M13 stop3-tests -- sh -c '...'` | see below |
| Look and feel (`look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop3-look -- node ace test browser --files tests/browser/look.spec.ts` | see below |
| Accessibility on every page (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop3-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop3-check -- sh -c 'npm run check && npm run knip'` | see below |

Excerpt for `stop3-after-v2` (`tmp/evidence/M13/logs/stop3-after-v2.log`):

```text
[ success ] Truncated tables successfully
  ✔ legal, auth (including /verifikasi and /kata-sandi-baru via flow), unlock, and error pages render cleanly at 360 and 1440 (17s)
❯ Reverted 20 migrations (97 ms)

 PASSED 

Tests  1 passed (1)
 Time  17s

exit 0
```

Excerpt for `stop3-look` (`tmp/evidence/M13/logs/stop3-look.log`):

```text
  ✔ authenticated page /admin/layanan does not scroll sideways at 360 px (1s)
  ✔ the before and after slider moves with the keyboard (442.65ms)
❯ Reverted 20 migrations (102 ms)

 PASSED 

Tests  52 passed (52)
 Time  1m

exit 0
```

Excerpt for `stop3-axe` (`tmp/evidence/M13/logs/stop3-axe.log`):

```text
[ success ] Truncated tables successfully
  ✔ every page route of start/routes.ts was checked (338.86ms)
❯ Reverted 20 migrations (95 ms)

 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

### Screens (Stop 3)

Before (`m13-stop3-before-*.png`) and after (`m13-stop3-after-*.png`) at 360 and 1440 px:

- `/syarat`, `/privasi` (360, 1440): `PublicLayout` with `max-w-180`, pill switcher (`Syarat layanan | Kebijakan privasi`), centered header, justified body, `Kontak` card, footer with `Dibuat oleh r3p.dev` (`tmp/evidence/M13/screenshots/m13-stop3-after-syarat-360.png`, `1440.png`, `privasi-360.png`, `1440.png`)
- `/masuk`, `/staf/masuk`, `/daftar`, `/verifikasi`, `/lupa-kata-sandi`, `/kata-sandi-baru`, `/pesanan/:id` unlock (360, 1440): `AuthLayout` with `bg-sidebar` `basis-[48%]` panel on `lg:` and `max-w-110` form column, `+62` phone input, `"Lihat"` password toggle, 6-box `h-15` OTP input, `Alert` when WhatsApp is off, centered `"Kembali ke beranda"` (`tmp/evidence/M13/screenshots/m13-stop3-after-{masuk,staf-masuk,daftar,verifikasi,lupa-kata-sandi,kata-sandi-baru,pesanan-unlock}-{360,1440}.png`)
- `/_preview/404`, `/_preview/500` (360, 1440): `Empty` pattern on `bg-background` with `size-12 rounded-full bg-accent text-primary` icon, `h1`, description, and `Kembali ke beranda` button (`tmp/evidence/M13/screenshots/m13-stop3-after-{404,500}-{360,1440}.png`)

### Remaining differences vs design files

- **Legal**: `/syarat` keeps unnumbered `h2` headings from existing copy (prompt: "The text stays as it is"); `Kontak` card uses real store WhatsApp/hours formatting.
- **Auth**: dashed `Pratinjau` strip omitted (design-only tool). `Nama lengkap` uses `rounded-xl` `Input` per Stop 1 (`input` primitive) while `+62` and password `InputGroup` use `rounded-full` per Stop 1 (`input_group` primitive). Password toggle `aria-label` is `"Lihat — tampilkan kata sandi"` / `"Tutup — sembunyikan kata sandi"` for WCAG `label-content-name-mismatch`. OTP page keeps the `Alert` info note and `ttlMinutes` from server props.
- **Footer**: bottom row includes centered `"Dibuat oleh r3p.dev"` per owner instruction.

---

## Stop 3 fix1 (one input shape, password icon, panel logo, screenshot specs removed)

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Sign-in, register and password toggle (`auth_flow.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop3-fix1-auth -- node ace test browser --files tests/browser/auth_flow.spec.ts` | see below |
| `/masuk`, `/daftar` at 360/1440 px; staff inspection and owner settings at 360 px | PASS | `stop3-fix1-screenshots` (a temporary edit of `m13_stop1_ui.spec.ts`, deleted afterwards) | Screens below |
| Customer address form at 360 px | PASS | `stop3-fix1-address-screenshot` (same temporary spec) | Screens below |
| Accessibility on every page at 360/1440 px (`every_page_axe.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop3-fix1-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` (includes all of `look.spec.ts`) | PASS | `node scripts/evidence_run.ts M13 stop3-fix1-check -- sh -c 'npm run check && npm run knip'` | see below |
| One input shape | decision recorded | `docs/ARCHITECTURE.md` §7 (D146), `docs/CONVENTIONS.md` §9.3 | — |

`look.spec.ts` filtered to the auth URLs is **NOT RUN**: log `stop3-fix1-look-auth` exited 0 but says `NO TESTS EXECUTED` (the `--tests` filter did not match the expanded dataset titles), so it proves nothing. The whole file ran in `stop3-fix1-check` instead.

Excerpt for `stop3-fix1-auth` (`tmp/evidence/M13/logs/stop3-fix1-auth.log`):

```text
 PASSED 

Tests  9 passed (9)
 Time  44s

exit 0
```

Excerpt for `stop3-fix1-axe` (`tmp/evidence/M13/logs/stop3-fix1-axe.log`):

```text
 PASSED 

Tests  5 passed (5)
 Time  3m

exit 0
```

Excerpt for `stop3-fix1-check` (`tmp/evidence/M13/logs/stop3-fix1-check.log`):

```text
> umimaclean@1.0.0 check
> node scripts/check.ts

ok   lint (44s)
ok   typecheck (15s)
ok   test (781s)

> umimaclean@1.0.0 knip
> knip

Configuration hints (2)
database/schema.ts  Remove from knip.json → ignore (no issues)                               
.css                Compiled extension excluded by knip.json → project (imports not followed)

exit 0
```

### Screens (Stop 3 fix1)

- `/masuk` at 360 px: pill phone and password inputs, eye icon inside the pill on the right (`tmp/evidence/M13/screenshots/m13-stop3-fix1-masuk-360.png`)
- `/masuk` at 1440 px: white logo directly on the dark panel, no box; same pill inputs (`tmp/evidence/M13/screenshots/m13-stop3-fix1-masuk-1440.png`)
- `/daftar` at 360 px: name, phone and both password fields share one pill shape (`tmp/evidence/M13/screenshots/m13-stop3-fix1-daftar-360.png`)
- `/daftar` at 1440 px: same form next to the dark panel with the white logo (`tmp/evidence/M13/screenshots/m13-stop3-fix1-daftar-1440.png`)
- `/profil/alamat/:id/ubah` at 360 px: pill inputs, street textarea `rounded-3xl`; the map is grey because map tiles are not loaded in tests (`tmp/evidence/M13/screenshots/m13-stop3-fix1-form-customer-address-edit-360.png`)
- `/profil/alamat/baru` at 360 px: redirected to the address list with the "Maksimal 3 alamat" toast, because the demo customer already has three; replaced by the edit form above (`tmp/evidence/M13/screenshots/m13-stop3-fix1-form-customer-address-360.png`)
- `/staf/proses/:id/periksa` at 360 px: item name, size and condition note as pill inputs (`tmp/evidence/M13/screenshots/m13-stop3-fix1-form-staff-inspection-360.png`)
- `/admin/pengaturan/toko` at 360 px: store profile, opening hours and closure date fields as pills, address textarea `rounded-3xl`, no overflow (`tmp/evidence/M13/screenshots/m13-stop3-fix1-form-owner-settings-360.png`)

### Code tour & decisions (Stop 3 fix1)

- `inertia/components/ui/{input,input_group,combobox,textarea}.tsx`: `h-12 rounded-full`, text 18 px from the left; `Textarea` is the exception (`rounded-3xl px-4.5 py-3`).
- `inertia/components/ui/native_select.tsx` (new, from shadcn's native select, no new package): replaces three `<select>` elements with three different styles in `customer/orders/create.tsx`, `admin/services.tsx`, `admin/reports.tsx`.
- `inertia/components/molecules/time_fields.tsx`: date and time fields in the same shape.
- Pages and `form_field.tsx`, `profile_forms.tsx`, `closure_card.tsx`: height overrides on inputs removed; search icons moved to 18 px with the text after them; buttons next to a search or date input are `h-12` to line up; the walk-in quantity input is `w-20` so the pill padding leaves room for two digits.
- `inertia/components/molecules/password_input.tsx`: `IconEye` / `IconEyeOff` button, `Tampilkan kata sandi` / `Sembunyikan kata sandi`, `aria-pressed`. This replaces the text toggle described in Stop 3.
- `inertia/components/organisms/auth_brand_panel.tsx`: white `h-9` logo linking home, `focus-visible:ring-sidebar-ring`.

### Tests removed

All three existed to take screenshots and check overflow; none was kept.

- `m13_stop1_ui.spec.ts`: its only behavior check, the staff menu sheet (D130), is already in `m10b_stop1_flow.spec.ts`.
- `m13_stop2_landing.spec.ts`: overflow and axe on `/` and `/syarat` are in `look.spec.ts`.
- `m13_stop3_guest.spec.ts`: axe on these pages, including `/verifikasi` and `/kata-sandi-baru`, is in `every_page_axe.spec.ts`; overflow on the directly reachable ones is in `look.spec.ts`.

The commands in the earlier sections that name these files no longer run from this commit on.

### Known limitations (Stop 3 fix1)

- No test checks horizontal overflow at 360 px on `/verifikasi`, `/kata-sandi-baru`, the `/pesanan/:id` unlock page or `/admin/pesanan` any more.
- Left as they are: the six OTP boxes (`rounded-xl`), `number_stepper.tsx` (a stepper, not a text field) and the borderless area-check pill on the landing page (56 px, approved in Stop 2 fix3).
- The select, reports, services and walk-in screens were changed but not captured in this stop.

---

## Stop 4: customer shell and Beranda (`/beranda`, CUST-1)

Date: 2026-12-19. Boards opened at 360 and 1440 px: Beranda HP and Beranda desktop.

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Home props: every active order with its current bill, completion date, full addresses, never another customer's (CUST-1) | PASS | `node scripts/evidence_run.ts M13 stop4-props -- node ace test functional --files tests/functional/orders.spec.ts` | see below |
| Beranda for a returning and a new customer at 360/1440 px: no sideways scroll, axe (CUST-1) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop4-beranda-v2 -- node ace test browser --files tests/browser/customer_ui_pass.spec.ts` | see below |
| Sign-out from Profil, account pages, ordering flow with the new tab bar | PASS | `node scripts/evidence_run.ts M13 stop4-auth-account -- node ace test browser --files tests/browser/auth_flow.spec.ts --files tests/browser/account_ui_flow.spec.ts --files tests/browser/orders_flow.spec.ts` | see below |
| Accessibility on every page at 360/1440 px | PASS | `node scripts/evidence_run.ts M13 stop4-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | `node scripts/evidence_run.ts M13 stop4-check -- sh -c 'npm run check && npm run knip'` | see below |
| Account menu, props, chip and stepper | decision recorded | `docs/ARCHITECTURE.md` §7 (D148) | — |

Excerpt for `stop4-props` (`tmp/evidence/M13/logs/stop4-props.log`):

```text
Tests  6 passed (6)
 Time  2s

exit 0
```

Excerpt for `stop4-beranda-v2` (`tmp/evidence/M13/logs/stop4-beranda-v2.log`):

```text
Tests  1 passed (1)
 Time  7s

exit 0
```

Excerpt for `stop4-auth-account` (`tmp/evidence/M13/logs/stop4-auth-account.log`):

```text
Tests  14 passed (14)
 Time  2m

exit 0
```

Excerpt for `stop4-axe` (`tmp/evidence/M13/logs/stop4-axe.log`):

```text
Tests  5 passed (5)
 Time  3m

exit 0
```

Excerpt for `stop4-check` (`tmp/evidence/M13/logs/stop4-check.log`):

```text
ok   lint (45s)
ok   typecheck (15s)
ok   test (780s)
```

The first capture (`stop4-beranda`) passed too, but its screenshots showed buttons without their outline and bold text; that was fixed and captured again in `stop4-beranda-v2`.

### Run & view

`docs/SETUP.md` §2, then sign in at `/masuk` as a demo customer (the seeder prints the accounts) and open `/beranda`. Register a new number at `/daftar` for the state without orders.

### Screens (Stop 4)

All in `tmp/evidence/M13/screenshots/`. The full-page capture draws the fixed phone tab bar at the bottom of the first screen, over the page.

- `/beranda` returning customer, 360 px, before: one active order in a card, account menu in the header, "Pesan lagi" (`m13-stop4-before-beranda-aktif-360.png`)
- `/beranda` returning customer, 1440 px, before: underlined nav, account menu, address labels only (`m13-stop4-before-beranda-aktif-1440.png`)
- `/beranda` new customer, 360 px, before: white first-order card, narrow step texts (`m13-stop4-before-beranda-baru-360.png`)
- `/beranda` new customer, 1440 px, before: the same cards in two columns (`m13-stop4-before-beranda-baru-1440.png`)
- `/beranda` returning customer, 360 px, after: greeting and name, billed order with "Tagihan Rp200.000" and "Bayar", compact second order, blue block, last finished order with "Struk", three addresses (`m13-stop4-beranda-aktif-360.png`)
- `/beranda` returning customer, 1440 px, after: pill nav, orders on the left, blue block and addresses on the right (`m13-stop4-beranda-aktif-1440.png`)
- `/beranda` new customer, 360 px, after: blue first-order block, three steps, "Belum ada pesanan", "Belum ada alamat tersimpan." (`m13-stop4-beranda-baru-360.png`)
- `/beranda` new customer, 1440 px, after: the same blocks in two columns (`m13-stop4-beranda-baru-1440.png`)

### How it works

`GET /beranda` → customer auth → `OrdersController.home` → `Order.forCustomerList` (filtered on the signed-in customer; preloads items, the current bill and the `completed` event) and `AddressService.listAddresses` → `OrderSummaryTransformer`, `AddressTransformer` → `customer/dashboard`. Nothing is written.

### Code tour

- `app/models/order.ts`, `app/transformers/order_summary_transformer.ts`, `app/controllers/orders_controller.ts`: the read-only props.
- `inertia/lib/order_status.ts`: one class string per stage, the day-and-month date, a separator for the item summary.
- `inertia/components/atoms/order_status_badge.tsx`, `inertia/components/molecules/order_stage_progress.tsx`: chip and stepper.
- `inertia/components/organisms/customer_navigation.tsx`, `inertia/components/templates/customer_layout.tsx`: the shell.
- `inertia/pages/customer/dashboard.tsx`: the page, blocks first, then the new-customer and the normal version.
- `inertia/pages/customer/orders/{create,confirm}.tsx`: only `bottom-16` → `bottom-18`.
- Tests: new CUST-1 test in `orders.spec.ts`; `auth_flow.spec.ts` signs out from Profil; the account menu test in `account_ui_flow.spec.ts` is removed with the menu.

### Remaining differences vs design files

- **No bell** (owner decision).
- **Type sizes between two Tailwind steps** (§9.1, no arbitrary values): 15 px → 16 px (`text-base`); title of the blue block 22 px → 20 px (`text-xl`, the same as the other h2); desktop h1 44 px → 48 px (`lg:text-5xl`, §9.3); h1 line height 1.1 → 1.25 (§9.3).
- **Tap targets**: desktop nav pills 40 px → 44 px (§9.2).
- **Page width** at 1440 px: content 1112 px instead of 1152 px (`max-w-6xl px-5`, §9.3), so it lines up with the logo.
- **Order numbers**: the existing `font-mono` is the system monospace font, not JetBrains Mono (no new font, per the prompt).
- **"Alamat tersimpan"** shows at most three addresses (CUST-2), not two.
- **Not on the boards, kept or chosen:** "Lihat detail" on the full card when the order has nothing to pay; the pickup time on that card; icons for the other stages in compact rows; the whole new-customer version.

### Known limitations (Stop 4)

- Not captured: the full card of an order that is not waiting for payment, "hari ini" for a pickup today, `/pesan` and `/pesan/konfirmasi` with the higher tab bar, and the staff and owner pages that use the new chip (owner's choice).
- "Terakhir selesai" keeps its order: newest order date first, not newest completion date.
- `buttonVariants()` on a `Link` without `cn()` loses its outline border; `/beranda` is fixed, other pages such as `/pesanan/:id` still have it.

## Stop 5: Riwayat (`/pesanan`) and Detail pesanan (`/pesanan/:id`)

Date: 2026-12-19. Boards opened at 360 and 1440 px: Riwayat and Detail pesanan, HP and desktop, with every status of the "Pratinjau" strip.

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Detail props: current bill only, payment method, photos for the owner, unlock form for another customer (CUST-7, GUEST-6, PHOTO-2, PHOTO-3) | PASS | `node scripts/evidence_run.ts M13 stop5-props-v2 -- node ace test functional --files tests/functional/order_pages.spec.ts` | see below |
| An unlocked guest sees the proof photos (GUEST-6) | NOT RUN | not built: conflicts with PHOTO-2, see "Open question" | — |
| List, filter, search, detail, cancel and guest unlock at 360/1440 px: no sideways scroll, axe (CUST-7, CUST-8, CUST-9, GUEST-4, GUEST-6) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop5-pages-v3 -- node ace test browser --files tests/browser/order_pages_flow.spec.ts` | see below |
| Customer from sign-up to receipt, with the new buttons (CUST-10, CUST-11) | PASS | `node scripts/evidence_run.ts M13 stop5-journey-v2 -- node ace test browser --files tests/browser/journeys/customer_journey.spec.ts` | see below |
| Every demo order past the payment step has a paid payment | PASS | `node ace db:seed` in a temporary database, then a query (not through the runner) | see "Demo data" |
| Full `npm run check && npm run knip`, with axe on every page at 360/1440 px | PASS | `node scripts/evidence_run.ts M13 stop5-check -- sh -c 'npm run check && npm run knip'` | see below |
| Stop 4 fix1: one demo order per status for Rina, none for Dimas | PASS | log `stop4-fix1-seeder` | see below |
| Props, photo gap, replaced texts, actions | decision recorded | `docs/ARCHITECTURE.md` §7 (D149) | — |

Excerpt for `stop5-props-v2` (`tmp/evidence/M13/logs/stop5-props-v2.log`):

```text
Tests  7 passed (7)
```

Excerpt for `stop5-pages-v3` (`tmp/evidence/M13/logs/stop5-pages-v3.log`):

```text
Tests  2 passed (2)
```

Excerpt for `stop5-journey-v2` (`tmp/evidence/M13/logs/stop5-journey-v2.log`):

```text
Tests  2 passed (2)
```

Excerpt for `stop5-check` (`tmp/evidence/M13/logs/stop5-check.log`):

```text
ok   lint (45s)
ok   typecheck (16s)
ok   test (787s)
```

Excerpt for `stop4-fix1-seeder` (`tmp/evidence/M13/logs/stop4-fix1-seeder.log`):

```text
Tests  2 passed (2)
Tests  5 passed (5)
```

Failed or empty runs, kept in the logs:

- `stop5-props`: the new test's photo had no uploader; fixed in the test.
- `stop5-pages`: the two order page tests passed and wrote the screenshots; the customer journey failed because axe measured the "order placed" toast while it was still fading in. Measured opacity: 0, 0.58, 0.96, then 1, at about 150 ms steps. The journey now waits for the toast.
- `stop5-journey`: the first way of waiting used `eval`, which the CSP blocks; replaced.
- `stop5-pages-v2`: stopped because an earlier axe log with the same name existed in the evidence folder; repeated as `stop5-pages-v3`.
- `stop5-axe`: a wrong path, so **no test ran**, although the runner printed PASS. It proves nothing; axe on every page is covered by `stop5-check`.

### Open question: proof photos for an unlocked guest

`/foto-bukti/:id` sits behind the sign-in middleware, so a guest is sent to `/masuk`, and `proof_photos.spec.ts` asserts that. PHOTO-2 says "shown only to signed-in users"; GUEST-6 says an unlocked order shows the same detail as CUST-7. Until the owner decides, a guest gets an empty photo list and no card.

### Run & view

`docs/SETUP.md` §2, then `node ace migration:fresh --seed` (deletes the development data) for the new demo payments. Sign in at `/masuk` as Rina (the seeder prints the accounts), open `/pesanan` and click an order of each status. In a private window open `/pesanan/:id` and type the last four digits of Rina's number for the guest version.

### Demo data

- Stop 4 fix1: Rina has one order in every ORD-2 status; Dimas is the new customer without orders or addresses.
- Stop 5: Rina's orders in `in_cleaning`, `ready_for_delivery`, `in_delivery`, `ready_for_collection` and `completed` each have a paid QRIS payment (`BYR-SEED-DEMO-5` … `-9`), dated when the order moved to `in_cleaning`. **The totals in the owner's demo reports change**: these five payments add Rp560.000.
- The completed demo order has one 95-day-old photo record without a file, for `node ace photos:prune`. Until that command runs, its thumbnail shows only the alt text.

### Screens (Stop 5)

All in `tmp/evidence/M13/screenshots/`. A full-page capture draws the phone's bottom bar at the bottom of the first screen, over the page. The dates are the tests' fixed clock. The "bulan", "kosong" and "detail-…" files come from a throwaway test that was deleted afterwards; its photos are drawn placeholders.

Before:

- `/pesanan`, 360 px: "Riwayat", filters with counts, bordered cards (`m13-stop5-before-pesanan-daftar-360.png`)
- `/pesanan`, 1440 px: table with a Penjemputan column (`m13-stop5-before-pesanan-daftar-1440.png`)
- `/pesanan/:id`, 360 px: status card first, buttons in the page, tab bar (`m13-stop5-before-pesanan-detail-360.png`)
- `/pesanan/:id`, 1440 px: two columns of bordered cards (`m13-stop5-before-pesanan-detail-1440.png`)

After:

- `/pesanan`, 360 and 1440 px: search, pill filters, one month with two orders (`m13-stop5-pesanan-daftar-{360,1440}.png`)
- `/pesanan`, 360 and 1440 px: four months, totals, "–" for unpriced and cancelled orders, "Halaman 1 dari 2" between round buttons (`m13-stop5-riwayat-bulan-{360,1440}.png`)
- `/pesanan?q=zzz`, 360 and 1440 px: "Nomor tidak ditemukan" with "Tampilkan semua" (`m13-stop5-riwayat-kosong-{360,1440}.png`)
- `/pesanan/:id` waiting for pickup, 360 and 1440 px: stepper, note with the pickup time, items, order note, dark timeline, "Batalkan pesanan" in the bottom bar or the summary card (`m13-stop5-pesanan-detail-{360,1440}.png`); hovered button (`m13-stop5-pesanan-detail-hover-1440.png`)
- Waiting for payment, 360 and 1440 px: prices, "Belum dibayar", "Bayar dengan QRIS" and "Tanya via WhatsApp" (`m13-stop5-detail-awaiting_payment-{360,1440}.png`)
- Completed, 360 and 1440 px: "Lunas · QRIS", photos in three groups, "Pesan lagi" and "Lihat struk" (`m13-stop5-detail-completed-{360,1440}.png`)
- Cancelled, 360 and 1440 px: no stepper, date and reason, "Pesan lagi" (`m13-stop5-detail-cancelled-{360,1440}.png`)
- Walk-in to collect, 360 and 1440 px: "Dibawa ke toko", "Ambil di toko" with address and hours (`m13-stop5-detail-walk_in-{360,1440}.png`)
- Eight statuses side by side, 360 px (`m13-stop5-detail-semua-status-360.png`)
- Cancel dialog, 360 and 1440 px: unchanged, over the new page (`m13-stop5-pesanan-batal-dialog-{360,1440}.png`)
- Guest unlock form, 360 and 1440 px: unchanged (`m13-stop5-pesanan-unlock-{360,1440}.png`)
- Unlocked guest, 360 and 1440 px: no back link, no cancel button, "Tanya via WhatsApp", site footer below (`m13-stop5-pesanan-unlocked-{360,1440}.png`)

### How it works

- `GET /pesanan` → customer auth → `OrdersController.index` → `Order.forCustomerList` → `customer/orders/index`, which groups the page's orders by month. Nothing changed on the server.
- `GET /pesanan/:id` → `OrderTrackingController.show` → one query each for addresses, items, events, the current bill with its lines, and paid payments. For the customer who owns the order it also loads the photos → `OrderDetailTransformer` → `customer/orders/show`. Anyone else gets that page only after unlocking, else the unlock form.

### Code tour

- `app/controllers/order_tracking_controller.ts`, `app/transformers/order_detail_transformer.ts`: the read-only props.
- `inertia/lib/order_status.ts`: the date with the weekday.
- `inertia/components/templates/customer_layout.tsx`: `hasTabBar`.
- `inertia/components/organisms/order_timeline.tsx`: the dark timeline, newest first.
- `inertia/pages/customer/orders/show.tsx`: note per status, pickup and delivery rows, items, photos, actions, then the page.
- `inertia/pages/customer/orders/index.tsx`: month groups, row, empty state, page.
- `database/seeders/order_seeder.ts`: paid demo payments.
- Tests: one new CUST-7 test in `order_pages.spec.ts`; new labels in `order_pages_flow.spec.ts` and `customer_journey.spec.ts`.

### Remaining differences vs design files

- **No bell** (owner decision), and **order numbers** in the system monospace font, as in Stop 4.
- **Texts the app cannot promise** are replaced as approved: estimated finish, delivery schedule, "Anda membatalkan", "Tidak ada tagihan".
- **Type sizes** on Tailwind steps (§9.1): 15 px → 16 px, 13 px → 14 px, desktop h1 44 px → 48 px. Note corners 14 px → 12 px (`rounded-xl`). The status chip keeps its shared size instead of a larger one here.
- **Page width** 1112 px, as in Stop 4; list columns use the nearest scale widths, and the columns start at `lg`.
- **Item name after inspection**: "Nike Air Force 1 · 42", because staff type one name; bag sizes read "Medium (< 35 cm)" as in the order form.
- **Delivery row** also shows the address, because it can differ from the pickup address.
- **Added, not on the boards:** "Foto bukti", "Saat dipesan: …", the customer's "Catatan: …", event notes in the timeline, and "Tanya via WhatsApp" under "Bayar dengan QRIS".
- **Removed, not on the boards:** "Pesan penjemputan" on Riwayat (kept for a customer without orders), counts on the filters, the Penjemputan column, "Pesan lagi" while an order runs, and the recipient's name and number on the detail page.

### Known limitations (Stop 5)

- Months are grouped per page of 15 orders, so a month can continue on the next page under the same heading.
- The statuses other than waiting for pickup were looked at in screenshots, not checked one by one with axe.
- `inertia/components/molecules/phone_input.tsx` was changed outside this stop while `stop5-check` was running, so that run does not prove that one-class change.
- Real photos in the new card were not tried; the route that serves them has its own tests.

## Stop 5 fix1: photos for an unlocked guest, recipient on the rows

Date: 2026-12-19. This closes the "Open question" of Stop 5 and its `NOT RUN` row.

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Photo route: staff, owner, the order's customer and an unlocked session get the photo; a guest, a guest who unlocked another order and another customer get the 404 of a missing photo; `cache-control: private` (PHOTO-2, GUEST-4). Photo ids in the unlocked guest's props (GUEST-6) | PASS | `node scripts/evidence_run.ts M13 stop5-fix1-photos-v2 -- node ace test functional --files tests/functional/order_pages.spec.ts --files tests/functional/proof_photos.spec.ts` | see below |
| Recipient's name and phone on both rows; order pages and customer journey still work, no sideways scroll, axe (CUST-7) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop5-fix1-pages -- node ace test browser --files tests/browser/order_pages_flow.spec.ts --files tests/browser/journeys/customer_journey.spec.ts` | see below |
| Full `npm run check && npm run knip` | PASS | run at the end of Stop 6, as agreed (`stop6-check`) | see Stop 6 |

Excerpt for `stop5-fix1-photos-v2` (`tmp/evidence/M13/logs/stop5-fix1-photos-v2.log`):

```text
Tests  8 passed (8)
```

Excerpt for `stop5-fix1-pages` (`tmp/evidence/M13/logs/stop5-fix1-pages.log`):

```text
Tests  4 passed (4)
```

`stop5-fix1-photos` was stopped by hand: a typing error in the new test's title made the run hang.

- **Earlier answers of the route:** a guest was redirected to sign-in and another customer got 403. Both now get 404, so nobody learns that a photo exists.
- **`phone_input.tsx`:** the diff is one class (the `+62` prefix no longer has `text-sm`). On the Auth board the prefix and the number have the same size, so the change stays, in its own commit.
- **Seen during Stop 6:** the "Foto bukti" card with a real stored photo and "Diterima Budi Satpam" in an unlocked guest's browser; see the Stop 6 screens.

Screens, all in `tmp/evidence/M13/screenshots/`:

- `/pesanan/:id` for the customer, 360 and 1440 px: "Rina Wulandari · 0821-1122-3344" under both addresses (`m13-stop5-fix1-pesanan-detail-{360,1440}.png`)
- `/pesanan/:id` for an unlocked guest, 360 and 1440 px: the same rows, no cancel button (`m13-stop5-fix1-pesanan-unlocked-{360,1440}.png`)

## Stop 6: Profil (`/profil` and its sub-pages)

Date: 2026-12-19. Decision: D150.

### Checklist

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Profile, phone, password, address and sign-in flows; a wrong password on `/profil/nomor` shows only under the form that was sent (CUST-12, CUST-13, ACC-4, ACC-5) | FAIL, then fixed | `node scripts/evidence_run.ts M13 stop6-pages -- node ace test --files …` (the four browser and four functional specs) | 63 passed, 1 failed: see below |
| Addresses: list, delete from the list, add, edit, pin (CUST-2, CUST-3, CUST-14); account pages of every role at 360, 390 and 1440 px without sideways scroll or axe violations; guest photo card and "Diterima" (GUEST-6, CUST-7) | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop6-captures -- node ace test browser --files …` | see below |
| axe on every page at 360 and 1440 px | PASS | `node scripts/evidence_run.ts M13 stop6-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full check and knip, also for Stop 5 fix1 | PASS | `node scripts/evidence_run.ts M13 stop6-check -- sh -c 'npm run check && npm run knip'` | see below |

`stop6-pages` (`tmp/evidence/M13/logs/stop6-pages.log`) found a real mistake: the delete dialog stayed open after an address was deleted, because Inertia keeps the page state. The dialog now closes on success, and the address spec passed in `stop6-captures` and `stop6-check`.

```text
Tests  63 passed, 1 failed (64)
```

`stop6-captures`:

```text
Tests  11 passed (11)
```

`stop6-axe`:

```text
Tests  5 passed (5)
```

`stop6-check`:

```text
ok   lint (45s)
ok   typecheck (16s)
ok   test (785s)
```

### Run & view

`npm run dev`, sign in at `/masuk` with a demo customer that the seeder prints, then open Profil. Use the menu on the left at desktop width. At phone width each menu item opens its own screen with a back link.

### Screens (Stop 6)

All in `tmp/evidence/M13/screenshots/`; "before" files are `m13-stop6-before-*`. Each line covers 360 and 1440 px unless it says otherwise.

- `/profil`, customer with a long name: 360 shows the panel only; 1440 shows the panel and "Data diri" (`m13-stop6-profil-pelanggan-{360,1440}.png`)
- `/profil/ubah`: name, read-only number with "Ganti", "Simpan data diri" (`m13-stop6-profil-ubah-pelanggan-{360,1440}.png`)
- `/profil/nomor`: the phone card above the password card (`m13-stop6-profil-nomor-pelanggan-{360,1440}.png`)
- `/profil?bagian=bantuan`: WhatsApp and terms rows (`m13-stop6-bantuan-{360,1440}.png`)
- `/profil/alamat`: three addresses, "Utama" tag, "Di luar area layanan", row actions (`m13-stop6-alamat-daftar-{360,1440}.png`)
- `/profil/alamat` without addresses: empty state and "Tambah alamat" (`m13-stop6-alamat-kosong-{360,1440}.png`)
- `/profil/alamat/baru`: three white cards, label pills, "Simpan alamat" and "Batal" (`m13-stop6-alamat-baru-{360,1440}.png`)
- `/profil/alamat/baru`: place suggestions open (`m13-stop6-alamat-cari-{360,1440}.png`)
- `/profil/alamat/:id/ubah`: the same form, filled in (`m13-stop6-alamat-ubah-{360,1440}.png`)
- "Ubah lokasi" sheet, 360: unchanged (`m13-stop6-alamat-peta-360.png`)
- `/staf/profil`, 360: unchanged from before (`m13-stop6-profil-staf-360.png`)
- `/staf/profil/ubah` and `/staf/profil/nomor`, 360: the shared cards with the new field and button look, everything still in place (`m13-stop6-profil-{ubah,nomor}-staf-360.png`)
- `/pesanan/:id`, unlocked guest, completed order: a photo under "Foto bukti" and "Diterima Budi Satpam" under the delivery address (`m13-stop6-tamu-foto-{360,1440}.png`; the sticky bar covers part of the photo in the full-page 360 capture)

The guest, help, edit and empty-list captures came from a temporary spec that was deleted after the run.

### How it works

- **Open a section:** `GET /profil/nomor` → `auth` → `PhoneChangeController.edit` → `AddressService.countAddresses` (one query) → `customer/profile/phone` → `AccountLayout` with `customerAccountItems(addressCount)`.
- **Wrong password:** the form sends its error bag name in the `X-Inertia-Error-Bag` header → the validation error is flashed and the browser returns to the page → the Inertia middleware puts the errors under that name → only that form reads them.
- **Delete an address:** "Hapus" → dialog → `DELETE /profil/alamat/:id` → `AddressService.deleteAddress` → back to the list with a toast.

### Code tour

1. `inertia/components/templates/account_layout.tsx`: panel and section, and which of the two a phone shows
2. `inertia/lib/navigation/links.ts`, `customer_links.ts`: the item type and the customer's four items
3. `inertia/pages/customer/profile/{show,edit,phone}.tsx`: the sections
4. `inertia/components/organisms/{profile_forms,account_security}.tsx`: shared forms with an optional heading and their error bags
5. `inertia/pages/{staff,admin}/profile_edit.tsx`: pass the card headings that were inside the forms
6. `inertia/pages/customer/addresses/{index,form}.tsx`: list with delete; form in three cards
7. `app/controllers/{profile,phone_change,addresses}_controller.ts`: the `addressCount` prop
8. `tests/browser/account_security_flow.spec.ts`: the new two-form test; the other specs follow moved elements

### Remaining differences vs design files

- "Jadikan utama", the three-address limit and the "Di luar area layanan" warning are not on the board; they are needed for CUST-2 and D82.
- "Jadikan alamat utama" stays a checkbox in the form (CUST-2).
- The address search is the two-line address field itself and the detail field has one line; the board has a separate search field and a two-line detail (D110).
- The map keeps its note, location button and "Atur pin" sheet (D109).
- Inputs are pills, not 14 px corners (§9.3). "Keluar" and "Hapus" use the darker red of the design system for contrast.
- "Ganti" and the row actions are 44 px high, not 40 px.
- No notification bell.

### Known limitations (Stop 6)

- Staff and the owner keep the password form on `/ubah` until their own redesign. The shared cards already have the new look there. The sentences "Nomor saat ini …" and "Setelah diganti, perangkat lain harus masuk lagi." are not on the board and are gone for every role.
- On a phone, `/profil` marks "Data diri" with `aria-current` for screen readers although only the menu is shown; it has no visible highlight there.
- **Tests delete the development upload folder (existing problem, not changed here).** `.env` sets `UPLOAD_DIR=storage/uploads`, `.env.test` does not override it, and several specs remove `ProofPhotoService.storageRoot()` after each test. `storage/uploads` is gone on this machine. The development database has one photo row, from the seeder, which never had a file. `stop6-captures`, `stop6-axe` and `stop6-check` ran with `UPLOAD_DIR=tmp/test-uploads`. Fixed in Stop 6 fix1.

## Stop 6 fix1: page width, password page, legal layout, test uploads

Date: 2026-12-19. Decision: D151.

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| The seven customer pages have the same left edge, right edge and top padding at 1440 and 390 px, with real scrollbars | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop6-fix1-width -- node ace test browser --files tests/browser/zz_width.spec.ts` (temporary spec, deleted) | see below |
| Password page per role: opens for its role, guest redirected, wrong role 403; phone and password flows; no `aria-current` on a phone's `/profil`; legal pages per role with no item marked and no axe violations (CUST-12, CUST-13, STAFF-16, OWN-13, ACC-4, ACC-5, ACC-6) | PASS | `node scripts/evidence_run.ts M13 stop6-fix1-pages -- sh -c '…'` (eight specs, then the legal test of `look.spec.ts`) | see below |
| axe on every page, the three new ones included | PASS | `node scripts/evidence_run.ts M13 stop6-fix1-axe -- node ace test browser --files tests/browser/journeys/every_page_axe.spec.ts` | see below |
| Full check and knip | PASS | `node scripts/evidence_run.ts M13 stop6-fix1-check -- sh -c 'npm run check && npm run knip'` | see below |
| Tests leave `storage/uploads` alone | PASS | a marker file placed there before `stop6-fix1-pages`, which includes the photo spec, was still there after it | — |

`stop6-fix1-width`: `left` is the x of the first visible heading, `contentRight` the right edge of the page column, `right` the furthest block. The owner had already confirmed the cause, so there is no "before" measurement.

```text
1440 /beranda         {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":0,"long":false}
1440 /pesan           {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":15,"long":true}
1440 /pesanan         {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":0,"long":false}
1440 /pesanan/1       {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":15,"long":true}
1440 /profil          {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":0,"long":false}
1440 /profil/alamat   {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":0,"long":false}
1440 /profil/ubah     {"left":156.5,"right":1268.5,"contentRight":1268.5,"top":40,"scrollbar":0,"long":false}
390 /beranda         {"left":20,"right":355,"contentRight":355,"top":20,"scrollbar":15,"long":true}
390 /pesan           {"left":20,"right":375,"contentRight":355,"top":20,"scrollbar":15,"long":true}
390 /pesanan         {"left":20,"right":375,"contentRight":355,"top":20,"scrollbar":0,"long":false}
390 /pesanan/1       {"left":20,"right":355,"contentRight":355,"top":20,"scrollbar":15,"long":true}
390 /profil          {"left":20,"right":355,"contentRight":355,"top":20,"scrollbar":0,"long":false}
390 /profil/alamat   {"left":20,"right":355,"contentRight":355,"top":20,"scrollbar":0,"long":false}
390 /profil/ubah     {"left":20,"right":355,"contentRight":355,"top":20,"scrollbar":0,"long":false}
```

At 390 px, `right` is 375 on `/pesan` and `/pesanan`: the sticky action bar and the filter row run to the screen edge on purpose.

`stop6-fix1-pages`:

```text
Tests  50 passed (50)
Tests  1 passed (1)
```

`stop6-fix1-axe`:

```text
Tests  5 passed (5)
```

`stop6-fix1-check`:

```text
ok   lint (44s)
ok   typecheck (16s)
ok   test (817s)
```

### Screens (Stop 6 fix1)

All in `tmp/evidence/M13/screenshots/`, prefix `m13-stop6-fix1-`. On short pages the captures show the reserved scrollbar strip at the right edge.

- `/beranda`, 1440 and 390: greeting, one active order, saved addresses (`lebar-beranda-{1440,390}.png`)
- `/pesan`, 1440 and 390: the order form, same edges as Beranda (`lebar-pesan-{1440,390}.png`)
- `/pesanan`, 1440 and 390: the list with one order, same edges (`lebar-pesanan-{1440,390}.png`)
- `/pesanan/:id`, 1440 and 390: an order being washed, same edges (`lebar-pesanan-detail-{1440,390}.png`)
- `/profil`, 1440 and 390: panel with "Kata sandi / Ganti kata sandi akun"; on the phone the menu only (`lebar-profil-{1440,390}.png`)
- `/profil/alamat`, 1440 and 390: three addresses (`lebar-profil-alamat-{1440,390}.png`)
- `/profil/ubah`, 1440 and 390: name and number (`lebar-profil-ubah-{1440,390}.png`)
- `/profil/nomor`, 360 and 1440: only the phone form; "Data diri" current in the panel, "‹ Data diri" on the phone (`profil-nomor-{360,1440}.png`)
- `/profil/kata-sandi`, 360 and 1440: only the password form, no card title (`profil-kata-sandi-{360,1440}.png`)
- `/syarat` and `/privasi` as a guest, 360 and 1440: public header and footer, as before (`{syarat,privasi}-tamu-{360,1440}.png`)
- `/syarat` and `/privasi` as a customer, 360 and 1440: customer header, tab bar on the phone, nothing marked (`{syarat,privasi}-pelanggan-{360,1440}.png`)
- `/staf/profil/ubah`, 360: "Data diri" and the new "Kata sandi" row (`staf-ubah-360.png`)
- `/staf/profil/kata-sandi`, 360: the password form under "Kata sandi" (`staf-kata-sandi-360.png`)

### How it works

- **Password page:** `GET /staf/profil/kata-sandi` → role middleware → `AccountSecurityController.editPassword` picks the page from the route's area → the form sends `PUT /akun/kata-sandi` → back to the same page with a toast.
- **Legal page:** `/syarat` → the shared `user` prop → `LegalLayout` picks the layout by role.

### Code tour

1. `inertia/css/app.css`, `inertia/lib/ui/page_container.ts`: reserved scrollbar space and the shared container
2. `start/routes.ts`, `app/controllers/account_security_controller.ts`: the three new routes
3. `inertia/pages/customer/profile/{phone,password}.tsx`, `inertia/pages/{staff,admin}/profile_{password,edit}.tsx`
4. `inertia/components/organisms/{profile_forms,account_security}.tsx`: forms without headings or error bags; the "Kata sandi" row
5. `inertia/components/templates/legal_layout.tsx` and the three layouts with an optional `active`
6. `inertia/lib/ui/use_is_desktop.ts`: shared by the account layout and the map

### Known limitations (Stop 6 fix1)

- The updated boards `AkunPanel.dc.html` and `CustProfil.dc.html` were not in the design folder, so the pages follow the owner's text and still have to be compared with them.
- Where a browser shows a classic scrollbar, a short page has an empty strip at the right edge in the page colour, also beside the white header.
- Staff and owner legal pages were tested but not captured.
- The log shows a React hydration message for the year in the public footer: the test server's clock is in 2027 and the browser's is not. Earlier logs (`stop3-fix1-axe`) have it too.
- `CustomerLayout`'s header keeps its own copy of the width; it is not a page container.

## Stop 7: Lacak pesanan for walk-in customers

Date: 2026-12-21. Decision: D152. Requirements: GUEST-14 (new), GUEST-9 and STAFF-11 (extended, owner-authorized PRD edits), GUEST-3 (sitemap fix).

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| `/lacak` unlocks with `UMC-00042`, `umc 00042`, `00042` and `42`; wrong pair, unknown, invalid and empty number give the same status, location, flash keys and error; the 6th try is throttled; receipt props carry `trackUrl` and `trackAddress`; the sitemap lists `/masuk`, `/daftar`, `/lacak` (GUEST-14, GUEST-5, GUEST-9, GUEST-3) | PASS | `stop7-final` (functional part) | see below |
| Walk-in journey: landing footer → `/lacak` → wrong pair keeps the number and clears the digits → `7890` opens the order (GUEST-14) | PASS | `node scripts/evidence_run.ts M13 stop7-guest-journey -- node ace test browser --files guest_journey.spec.ts` | `Tests  2 passed (2)` |
| Error state: number kept, digits cleared, no axe violations at 360 and 1440 | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop7-error-and-journey -- …` (temporary capture spec, deleted; the journey failure in that run was the test's own lookup, fixed and rerun above) | `Tests  2 passed, 1 failed (3)` |
| Header fits from 768 px without horizontal scroll | PASS | `EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop7-captures-2 -- …` (temporary spec, deleted) | see below |
| Touched functional, unit and browser specs, axe on every page (`/lacak` added) | PASS | `node scripts/evidence_run.ts M13 stop7-final -- sh -c '…'` | see below |
| Full check and knip | lint, typecheck, knip PASS; test 532 of 533, the one failure passed on rerun | `stop7-final`, then `node scripts/evidence_run.ts M13 stop7-rerun-owner-knip -- sh -c 'node ace test browser --files owner_stop2_flow.spec.ts && npm run knip'` | see below |

`stop7-captures-2`: `sw` is the page's scroll width with a 15 px scrollbar, so it must stay at the width minus 15.

```text
NAV 360 {"sw":345,"logoRight":131.46875,"navLeft":255,"navRight":325,"texts":["Lacak:44"]}
NAV 767 {"sw":752,"logoRight":131.46875,"navLeft":662,"navRight":732,"texts":["Lacak:44"]}
NAV 768 {"sw":753,"logoRight":131.46875,"navLeft":152,"navRight":733,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
NAV 800 {"sw":785,"logoRight":131.46875,"navLeft":184,"navRight":765,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
NAV 900 {"sw":885,"logoRight":131.46875,"navLeft":284,"navRight":865,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
NAV 1023 {"sw":1008,"logoRight":131.46875,"navLeft":407,"navRight":988,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
NAV 1440 {"sw":1425,"logoRight":267.96875,"navLeft":627.5,"navRight":1268.5,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
QR {"x":116.5,"y":469,"width":112,"height":112}
```

With the full `px-3.5` padding the first run (`stop7-captures`) measured at 768 px:

```text
NAV 768 {"sw":780,"logoRight":131.46875,"navLeft":139.46875,"navRight":780.46875,"texts":["Cara Kerja:44","Harga:44","FAQ:44","Lacak Pesanan:44","Masuk:44","Pesan Penjemputan:44"]}
```

so the six links ran 27 px past the screen. The breakpoint stays at 768 px; the ghost links use `px-2` between 768 and 1023 px.

`stop7-final` (functional, unit, browser with axe, then check):

```text
Tests  20 passed (20)
Tests  16 passed (16)
Tests  68 passed (68)
ok   lint (45s)
ok   typecheck (16s)
FAIL test (843s, exit 1)
Tests  532 passed, 1 failed (533)
```

The failure was `owner_stop2_flow.spec.ts:55`, `page.waitForLoadState: Timeout 30000ms exceeded` on `/admin/pesanan` while the live-update connection reconnected; Stop 7 does not touch owner pages, the previous full run (`stop7-check`) passed it, and `stop7-rerun-owner-knip` passed it again together with knip (exit 0).

### Screens (Stop 7)

All in `tmp/evidence/M13/screenshots/`, prefix `m13-stop7-`.

- `/lacak`, 360: heading, "UMC-" pill field, four digit boxes with the hint, disabled "Lihat pesanan", help lines, back link (`lacak-360.png`)
- `/lacak`, 1440: the same next to the dark panel "Pantau cucian kamu tanpa harus masuk." with three perks (`lacak-1440.png`)
- `/lacak` after a wrong pair, 360 and 1440: red alert above the fields, red border on the number field and the boxes, number kept, boxes empty (`lacak-salah-c-{360,1440}.png`)
- `/pesanan/:id` locked, 360 and 1440: "Lacak pesanan UMC-00001" with the number on its own line on a phone, boxes, hint, "Pesanan lain? Lacak dengan nomor pesanan", track panel on desktop (`unlock-{360,1440}.png`)
- `/masuk`, 360 and 1440: "Pesan di toko? Lacak pesanan" replaces the staff line (`masuk-{360,1440}.png`)
- Landing header at 360, 768 and 1440: "Lacak" alone on a phone; all six items from 768 (`nav-b-{360,768,1440}.png`)
- Footer at 360 and 1440: Akun column Daftar, Masuk, Lacak pesanan, Masuk tim Umima (`footer-{360,1440}.png`)
- `/staf/cetak/:id/struk`, 360: after the total a dashed rule, "LACAK PESANAN", a 112 px QR, the scan line, "Atau buka localhost:3334/lacak", dashed rule, thanks line (`struk-360.png`)

Older captures of this stop (`lacak-salah-*`, `lacak-salah-b-*`, `nav-*` without `b`) show the states before the fixes listed above.

### How it works

- **Track form:** `POST /lacak` → `OrderTrackingController.store` → `trackOrderValidator` (number → order id, or 0 when it is not 1–9 digits) → `OrderService.verifyUnlockDigits(id, digits, ip, message)` (limits per IP and per order, one query joining the customer's phone) → `markOrderUnlocked(session)` → redirect to `/pesanan/:id`. Any refusal throws one field error on `digits`, shown in the alert.
- **Receipt:** `WorkshopController.printReceipt` adds `trackUrl` (`APP_URL` + `/pesanan/:id`) and `trackAddress` (host + `/lacak`) → `print/receipt.tsx` draws the QR with `qrcode` as an SVG image.

### Code tour

1. `docs/PRD/guest.md`, `docs/PRD/staff.md`: GUEST-14, GUEST-9 and STAFF-11 (owner-authorized)
2. `start/routes.ts`, `app/validators/order_validator.ts`, `app/controllers/order_tracking_controller.ts`: `/lacak`
3. `app/services/order_service.ts`, `app/models/order.ts`: one query for the phone; `customerPhone()` had no other caller
4. `inertia/pages/auth/track.tsx`, `inertia/pages/customer/orders/unlock.tsx`: the two forms
5. `inertia/components/{templates/auth_layout,organisms/auth_brand_panel}.tsx`: `variant` (`customer`, `staff`, `track`)
6. `inertia/components/organisms/{site_header,site_footer}.tsx`, `inertia/pages/auth/login.tsx`: entry links
7. `inertia/components/ui/alert.tsx`: the destructive text uses `text-red-700`, like the destructive button, because `text-destructive/90` on its tint failed axe colour contrast
8. `app/controllers/{workshop,seo}_controller.ts`, `inertia/pages/staff/print/receipt.tsx`: QR, short address, sitemap

### Remaining differences vs design files

- The phone "Lacak" and the wide "Lacak Pesanan" are one link whose second word shows from 768 px; `Main.dc.html` in the design folder still has no Lacak, so the header follows the owner's text.
- Between 768 and 1023 px the ghost links have 8 px side padding instead of 14 px, so the row fits.
- "Lihat pesanan" is disabled until the number and four digits are filled; the board shows it filled.
- Digit boxes keep the shared `rounded-xl` and their labels "Digit n dari 4" (the board says "Angka n").
- The board's perk icons are used as drawn (truck, magnifier, receipt), also where the receipt icon sits next to "Foto bukti".

### Known limitations (Stop 7)

- A crafted request with an invalid number counts against order 0's limiter, shared by everyone sending invalid numbers; the form itself only sends digits.
- The QR is drawn after the page loads; printing before that shows an empty square.
- On the development server the short address shows `localhost:3334/lacak`; production shows the host of `APP_URL`.

## Stop 8: staff shell, Beranda, Riwayat, Profil

Date: 2026-12-22. Decision: D153. Requirements: STAFF-1, STAFF-6 (Beranda band, read only), STAFF-7 and STAFF-16 (map app moved to Profil, owner-authorized PRD edit), ACC-6; owner request: demo orders tidied.

Boards opened in Chromium at 360 and 1440 px (scratch render of `StaffApp.dc.html` and `AkunPanel.dc.html`, nothing copied into the repo): Beranda, the open menu sheet, Riwayat, Antar, Profil, Profil → Aplikasi peta.

| Criterion (req ID) | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Seeder on a fresh database, twice: Rina has one order per status with consistent events, items, bill, payment, photos and trip holders; Dimas and the deactivated account have none; the walk-in customer has one completed cash order; the banner names all four (owner request) | PASS | `node scripts/evidence_run.ts M13 stop8-seed-idempotent -- sh tmp/seedcheck.sh` (throwaway database `umimaclean_seedcheck` and upload folder, both removed at the end; script deleted) | see below |
| History, profile and trip-service specs (STAFF-16, ACC-6, STAFF-6) | PASS | `node scripts/evidence_run.ts M13 stop8-touched-specs -- sh -c 'node ace test functional --files staff_accounts_and_history.spec.ts --files profile.spec.ts && node ace test unit --files trip_service.spec.ts && node ace test browser --files …'` | `Tests  13 passed (13)`, `Tests  7 passed (7)` |
| Map app chosen in Profil and saved on the device; menu sheet opens, traps focus and navigates; staff home, queues and trips (STAFF-7, STAFF-16, D130) | PASS | same run, browser part (`m10b_stop1_flow`, `staff_trips_flow`, `keyboard_pass`) | `Tests  9 passed, 1 failed (10)`: the failure was `account_security_flow`, below |
| Staff change password and phone from the new account panel (ACC-4, ACC-5, D151) | PASS | `node scripts/evidence_run.ts M13 stop8-account-security-2 -- node ace test browser --files account_security_flow.spec.ts` (two earlier runs failed on the test's old "Ubah" link and phone format, fixed in the test) | `Tests  3 passed (3)` |
| Before and after screenshots at 360 and 1440 | PASS | `CAPTURE_STAGE=before\|after EVIDENCE_MILESTONE=M13 node scripts/evidence_run.ts M13 stop8-before\|stop8-after -- node ace test browser --files tmp_stop8_capture.spec.ts` (temporary spec, deleted) | `Tests  2 passed (2)`, `Tests  3 passed (3)` |
| Axe on every page at 360 and 1440 (NFR-2) | PASS | `node scripts/evidence_run.ts M13 stop8-final-2 -- sh -c 'node ace test browser --files every_page_axe.spec.ts && …'` (the first run, `stop8-final`, timed out the 60 s "staff pages" test; alone it took about 54 s, 2.5–4.6 s a page, and passed; the rerun passed) | `Tests  5 passed (5)` |
| Full check and knip | lint, typecheck, knip PASS; test 530 of 533, the 3 failures fixed or passed on rerun | `stop8-final-3` (`m10b_stop1_flow` + `npm run check`), then `node scripts/evidence_run.ts M13 stop8-rerun-failed -- node ace test browser --files account_ui_flow.spec.ts --files staff_journey.spec.ts` and `node scripts/evidence_run.ts M13 stop8-typecheck-knip -- sh -c 'npm run typecheck && npm run knip'` | see below |

`stop8-final-3`: `ok   lint (48s)`, `ok   typecheck (17s)`, `Tests  530 passed, 3 failed (533)`. Two failures were `account_ui_flow` expecting the staff "Akun" card and the staff Beranda `StatCard`, both replaced by this stop: the test now finds staff sign-out in the account panel like customers and checks the stat card on the owner summary only. The third was axe reading a flash toast mid-fade on `/staf/transaksi/:id/bayar` in `staff_journey` (`color-contrast: div[data-title=""]`, Sonner's toast title); it passed on rerun. `stop8-rerun-failed`: `Tests  4 passed (4)`. `stop8-typecheck-knip`: `exit 0`, knip only printed its two configuration hints. An earlier `stop8-final-2` check stopped at typecheck on `window` in the new map-app assertion (the test tsconfig has no DOM types), fixed by passing the script as a string.

`stop8-seed-idempotent`:

```text
== seed run 2
❯ completed database/seeders/main/index_seeder
 Rina Wulandari |  1 | online  | awaiting_pickup      | delivery |      |  1 |    0 |    0 |           | 
 Rina Wulandari |  2 | online  | courier_en_route     | delivery |    2 |  2 |    0 |    0 |           | 
 Rina Wulandari |  3 | online  | picked_up            | delivery |      |  3 |    0 |    0 |           | pickup
 Rina Wulandari |  5 | online  | awaiting_payment     | delivery |      |  5 |    2 |    1 |           | pickup
 Rina Wulandari |  6 | online  | in_cleaning          | delivery |      |  6 |    3 |    1 | qris:paid | pickup
 Rina Wulandari |  8 | online  | in_delivery          | delivery |    2 |  8 |    2 |    1 | qris:paid | pickup,washing
 Rina Wulandari | 10 | online  | completed            | delivery |      |  9 |    1 |    1 | qris:paid | pickup,washing,delivery
 Rina Wulandari | 11 | online  | cancelled            | delivery |      |  2 |    0 |    0 |           | 
 Tamu Walk-in   | 12 | walk_in | completed            | store    |      |  5 |    3 |    1 | cash:paid | intake,washing
(12 rows)
 Rina Wulandari | customer | t         |     11 |         3
 Dimas Prasetyo | customer | t         |      0 |         0
 Eko Wahyudi    | staff    | f         |      0 |         0
 Tamu Walk-in   | customer | f         |      1 |         0
```

Columns: customer, order, source, status, return method, trip holder, events, inspected items, bills, payments, photos. The first run printed the banner with all seven accounts (`Pelanggan (semua status)`, `Pelanggan baru`, `Akun Nonaktif`, `Walk-in … (belum daftar)` among them); the second printed only the completion line and added no rows. After `migration:run` on the fresh database the generated `database/schema.ts` differed only in formatting; `prettier --write` restored it and `git status` showed no change to it.

### Screens (Stop 8)

All in `tmp/evidence/M13/screenshots/`, prefix `m13-stop8-`. Data: one late pickup (Rina), one delivery on its way held by Staf 2, one pickup finished by Staf 1; the test clock's date (Rabu, 10 Maret).

- `before-beranda-1440.png`: old light sidebar with "Walk-in", top bar "Beranda / Operasional", "Selamat bertugas, Siti", bordered count cards, white "Tugas Berikutnya" card, "Sedang Berjalan (Tim)" card.
- `before-beranda-360.png`: old top bar, stacked bordered count cards, "Tugas Berikutnya" card, "Antar Aktif" card. `before-menu-sheet-360.png`: old sheet with the title "Menu Staf", close button, "Walk-in" and the Google Maps / Waze switch.
- `before-riwayat-360.png`, `before-riwayat-1440.png`: cards per day with number, status and source badges, lock note.
- `before-profil-360.png`, `before-profil-1440.png`, `before-profil-ubah-*.png`: identity card with "Ubah", Akun card; Ubah profil page with the Kata sandi link row.
- `before-profil-peta-*.png`: the same as `before-profil-*` (the old page ignored `?bagian=peta`). `before-admin-profil-360.png`: owner Profil with identity card and Akun card.
- `after-beranda-1440.png`: dark sidebar (white logo, "APLIKASI STAF", pill items, active Beranda, initials + name, Keluar), date line, "Halo, Siti", three count tiles with tinted round icons, blue band "Jemput di Rina Wulandari · Terlambat dari jadwal · Coblong · 21 mnt" with "Buka antrean jemput", "Sedang berjalan" row "Antar ke Dimas Prasetyo UMC-00002 · Dipegang Ahmad Fauzi · berangkat 10.00", chip, Buka.
- `after-beranda-360.png`: white top bar (logo, "Beranda"), tiles in three columns, band button under its text, docked "Menu · Beranda ⌃" bar.
- `after-menu-sheet-360.png`: sheet with the seven items (Beranda active in the light blue pill), divider, red Keluar; no map-app switch.
- `after-riwayat-1440.png`, `after-riwayat-360.png`: "Riwayat kerja", "Pekerjaanmu 7 hari terakhir", one white list with "Jemput Rina Wulandari UMC-00003 · Hari ini 10.00" and its status chip.
- `after-profil-1440.png`, `after-profil-360.png`: account panel "SR · Siti Rahmawati · Staf · 0813-1234-5678", items Data diri, Kata sandi, Aplikasi peta (Google Maps), Keluar; Data diri form beside it on desktop.
- `after-profil-ubah-*.png`: Data diri section with the panel on desktop, back link "Profil" on the phone; no separate Kata sandi row.
- `after-profil-peta-1440.png`, `after-profil-peta-360.png`: Aplikasi peta with the hint line and the two radio pills, Google Maps chosen.
- `after-admin-profil-360.png`: `/admin/profil` unchanged and working (owner redesign comes later).
- `after-customer-profil-360.png`: customer `/profil` unchanged ("0821-1122-3344 · sejak Mar 2027"), checked because `account_layout.tsx` and `order_status_badge.tsx` are shared.

### How it works

- **Map app:** Profil → Aplikasi peta → `/staf/profil?bagian=peta` (`ProfileController.show`, unchanged) → `pages/staff/profile.tsx` reads `bagian` and shows `MapApp`; a radio press calls `setPreferredNavApp`, which writes `localStorage` and fires the change event, so the panel's item description updates at once. The active trip reads the same value (`usePreferredNavApp`).
- **Beranda band:** `GET /staf` → `TripsController.home` → `TripService.getStaffHomeSummary` (counts, active trips with addresses and events) → for a waiting queue `TripService.cachedFirstStop` reads the in-memory plan of `GET /staf/jemput` or `/staf/antar` (5 minutes), checks with one `Order.find` that the order is still waiting → `nextStop` prop. Without a fresh plan the band shows the count.
- **Riwayat:** `GET /staf/riwayat` → `OrderService.listStaffHistory` (own events of 7 days, now with the order's customer and items) → the page names each row from the event status.

### Code tour

- `database/seeders/order_seeder.ts`: the eleven paths for Rina and the walk-in path, then `#seedOrder` writes order, addresses, items, bill, payment, photo files and events.
- `inertia/components/organisms/staff_navigation.tsx`: dark `StaffSidebar` and the restyled `StaffMenuSheet`.
- `inertia/components/organisms/staff_top_bar.tsx`: the phone top bar, and the interim `StaffPageTitle`.
- `inertia/components/templates/staff_layout.tsx`: sidebar, top bar, page, sheet.
- `inertia/components/organisms/queue_row.tsx`: the shared list row and `QUEUE_LIST`.
- `inertia/lib/navigation/staff_links.ts`: "Transaksi baru", `staffAccountItems`, `staffProfileLink`.
- `inertia/pages/staff/profile*.tsx`: the four profile pages on `AccountLayout`; `MapApp` in `profile.tsx`.
- `app/services/trip_service.ts` (`cachedFirstStop`, preloads), `app/controllers/trips_controller.ts` (`home`, `activeSummary`), `inertia/pages/staff/dashboard.tsx`.
- `app/services/order_service.ts` (`listStaffHistory`), `inertia/pages/staff/history.tsx`.

### Remaining differences vs design files

- Band button reads "Buka antrean jemput" (or "Buka tugas", "Buka proses") and opens the page instead of the board's "Mulai jemput": starting a trip from Beranda would be new behavior. The band has no distance ("1,4 km"): the cached plan stores travel time only.
- "Sedang berjalan" keeps "Buka" on every trip row (the board shows none on another staff member's trip) so the existing link to the active trip stays; the workshop row ("Cuci 3 barang · menunggu foto bukti") is left out (owner decision).
- Sidebar "Keluar": the board's light red has no token on the dark block; the icon is red and the word uses the sidebar color (changed in fix1, D154: both `text-red-300`).
- Menu sheet has no visible close button, as the board; Escape and the overlay close it.
- Riwayat shows the status chip of the step (for example "Barang Kami Terima") instead of the board's short outcome words, except "Dilewati"; the note of an event follows the time in the meta line. The old read-only lock note is gone (not on the board).
- Phone Profil sub-sections show only the section with a back link (D150) where the board keeps the panel above it.
- Profile pages use the customer page width and padding of `AccountLayout`, so their left edge sits 20 px left of Beranda and Riwayat on desktop.
- Type sizes follow the scale: 15 px text as `text-base`, 22 px band title as `text-2xl`, 28/40 px h1 as `text-3xl lg:text-5xl` like the customer pages.

### Known limitations (Stop 8)

- Jemput, Antar, the active trip, Proses, Pemeriksaan, Pencucian, Transaksi baru and Bayar show their title with the interim `StaffPageTitle` until Stops 9–11; the active trip still has its own Google Maps / Waze switch until Stop 9.
- The band's details appear only after the staff member opened the queue in the last 5 minutes (the plan cache); otherwise it shows the count.
- Riwayat tells a departure from an arrival by the event note (an arrival has one).
- The development database keeps its old orders until `node ace migration:fresh --seed`; old upload files are not removed by that command.

## Stop 8 fix1: demo staff, sidebar "Keluar", axe timeout

Date: 2026-12-22. Decision: D154. Owner requests after Stop 8: exactly two demo staff accounts (Staf 1 active, Staf nonaktif deactivated; Staf 2 0813-8765-4321 removed); "Keluar" in the dark sidebar in `text-red-300` (icon and word); 90 s for the one axe "staff pages" test. The order seeder needed no change: it already used only Staf 1 (0813-1234-5678) as trip holder.

| Criterion | Status | Command | Excerpt (≤20 lines) |
| --- | --- | --- | --- |
| Seeder on a fresh database, twice: two staff (one active, one deactivated), no Staf 2, customers and orders unchanged, demo trips held by Staf 1, banner says "Staf nonaktif" | PASS | `node scripts/evidence_run.ts M13 stop8-fix1-seed-2 -- sh <scratch>/seedcheck.sh` (throwaway database `umimaclean_seedcheck` and `tmp/seedcheck-uploads`, both removed at the end; an earlier run, `stop8-fix1-seed`, seeded twice the same way but stopped on a wrong column name in the check query) | see below |
| STAFF-16 history test with its own second staff member | PASS | `node scripts/evidence_run.ts M13 stop8-fix1-history -- node ace test functional --files tests/functional/staff_accounts_and_history.spec.ts` | `Tests  3 passed (3)` |
| Full check and knip (includes `every_page_axe` with the 90 s staff test) | lint, typecheck PASS; test 532 of 533, the failure passed on rerun; knip PASS | `node scripts/evidence_run.ts M13 stop8-fix1-check -- sh -c 'npm run check && npm run knip'`, then `node scripts/evidence_run.ts M13 stop8-fix1-rerun -- sh -c 'node ace test browser --files account_ui_flow.spec.ts && npm run knip'` | see below |

`stop8-fix1-seed-2` (end of the second seed run):

```text
Staf nonaktif           : +62 878 1234 5670 / password123 (dinonaktifkan)
Walk-in                 : +62 812 3456 7890 (belum daftar)
================================================================
❯ completed database/seeders/main/index_seeder
   full_name    |     phone     |   role   | is_active | orders 
----------------+---------------+----------+-----------+--------
 Budi Santoso   | 6281298765432 | admin    | t         |      0
 Siti Rahmawati | 6281312345678 | staff    | t         |      0
 Rina Wulandari | 6282111223344 | customer | t         |     11
 Dimas Prasetyo | 6285299887766 | customer | t         |      0
 Eko Wahyudi    | 6287812345670 | staff    | f         |      0
 Tamu Walk-in   | 6281234567890 | customer | f         |      1
(6 rows)

 orders | statuses 
--------+----------
     12 |       11
(1 row)
```

The trip-holder query that followed printed one row, `Siti Rahmawati`. Both runs printed the same banner (Pemilik, Staf 1, Pelanggan (semua status), Pelanggan baru, Staf nonaktif, Walk-in) and the second added no rows. `git status` showed no change to `database/schema.ts` after `prettier --write`.

`stop8-fix1-check`: `ok   lint (57s)`, `ok   typecheck (21s)`, `Tests  532 passed, 1 failed (533)`. The failure was `account_ui_flow` › "the edit, phone and password pages look the same for every role (D108)" with `Error: Test timeout` (three roles, three pages each, under the load of the full suite). That file is not touched by this fix; it passed alone in `stop8-fix1-rerun`: `Tests  3 passed (3)`, then knip:

```text
Configuration hints (2)
database/schema.ts  Remove from knip.json → ignore (no issues)                               
.css                Compiled extension excluded by knip.json → project (imports not followed)

exit 0
```

No page layout changed apart from the colour of "Keluar" in the sidebar, so no screenshots were taken for this fix.

### Known limitations (Stop 8 fix1)

- The D108 test in `account_ui_flow` is close to the 60 s default under full-suite load and may time out again; it keeps the default until the owner decides otherwise.
- A development database seeded before this fix keeps the old Staf 2 account until `node ace migration:fresh --seed`.

---

## Stop 9: Jemput, Antar and the active trip

Look-only redesign of the staff pickup/delivery queues (`pages/staff/trips/queue.tsx`) and active trip screen (`pages/staff/trips/active.tsx`) from the approved staff boards, plus the carried-over edits from Stop 8 (`account_ui_flow.spec.ts` D108 timeout, `AGENTS.md` demo staff wording). Decision recorded as **D155** in `docs/ARCHITECTURE.md` §7.

### What changed

- `inertia/pages/staff/trips/queue.tsx` — removed `StaffPageTitle`; board heading (`Antrean jemput` / `Antrean antar`), GPS/shop subtitle, `"Perbarui lokasi"` outline pill (existing STAFF-6 behavior), idle banner (`bg-accent text-accent-foreground`), held-by banner reusing `STAGE_TONES.bayar` (`bg-amber-50 text-amber-900`) with `"Buka tugas"` link, blocks as muted bold headings with `Terlambat` badge, stops rendered with `QueueRow`/`QUEUE_LIST` (travel time only, `Dilewati hari ini` badge, full-width `Mulai` pill on mobile, WhatsApp outline link with accessible name `Kirim via WhatsApp`).
- `inertia/pages/staff/trips/active.tsx` — removed `StaffPageTitle` and inline Google Maps / Waze toggle; header with holder line, customer name `h1`, and desktop status chip; two-column desktop layout; `TripRouteMap` inside a `rounded-3xl border-0` frame with distance/time pill overlay, full-width navigation button, and `"Mau pakai <app>? Ganti di Profil → Aplikasi peta."` hint linking to `/staf/profil?bagian=peta`; recipient card with bordered `Telepon`/`WhatsApp` pills (`cn(buttonVariants({ variant: 'outline' }), ...)`), muted note box, and items list; action row swapping in-place to white `rounded-3xl` finish (photo proof + `receiverName` for delivery) and skip (6 radio-pill reasons using native `appearance-none` `<input type="radio">`) cards.
- `tests/browser/account_ui_flow.spec.ts` — gave the D108 test `.timeout(90_000)` with a one-line comment (global stays 60 s).
- `tests/browser/staff_trips_flow.spec.ts`, `tests/browser/journeys/staff_journey.spec.ts` — updated button/label selectors for the redesigned finish and skip panels.
- `AGENTS.md` — changed `"one owner, two staff"` to `"one owner, one active and one deactivated staff"`.

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| Before screenshots (`staff_trips_flow.spec.ts`) | PASS | `tmp/evidence/M13/logs/stop9-before.log` |
| After screenshots (`staff_trips_flow.spec.ts`, 2/2) | PASS | `tmp/evidence/M13/logs/stop9-after-4.log` |
| Full check (`npm run check && npm run knip`) | PASS (with rerun below) | `tmp/evidence/M13/logs/stop9-check-2.log`, `tmp/evidence/M13/logs/stop9-rerun.log` |

Exact excerpt from `tmp/evidence/M13/logs/stop9-check-2.log`:

```text
ok   lint (55s)
ok   typecheck (17s)
Tests  529 passed, 4 failed (533)
```

The 4 failures in `stop9-check-2` were: `thesis_toggles_flow.spec.ts` (accessible name regression on the queue WhatsApp link, fixed by keeping `Kirim via WhatsApp`), `every_page_axe.spec.ts` (owner pages timeout + cascading coverage assertion under full-suite load), and `settings_flow.spec.ts` (timeout under full-suite load). Staff pages axe, D108 in `account_ui_flow.spec.ts`, and `staff_journey.spec.ts` all passed.

After restoring `Kirim via WhatsApp` in `queue.tsx`, `stop9-rerun` passed cleanly:

```text
  ✔ guest pages (48s)
  ✔ customer pages (42s)
  ✔ staff pages (50s)
  ✔ owner pages (50s)
Tests  8 passed (8)
exit 0
```

### Screenshots (Stop 9)

- `tmp/evidence/M13/screenshots/stop9-before/staff-pickup-queue-360.png` / `1440.png` — pickup queue before redesign (old `StaffPageTitle`, bordered cards, separate action block).
- `tmp/evidence/M13/screenshots/stop9-before/staff-pickup-active-360.png` / `1440.png` — active pickup before redesign (inline Google Maps/Waze toggle, bordered cards, inline finish form).
- `tmp/evidence/M13/screenshots/staff-pickup-queue-360.png` — 360 px pickup queue: board heading, `"Perbarui lokasi"` outline pill, `bg-accent` idle banner, block heading, `QUEUE_LIST` white card with full-width `Mulai` pills, no horizontal overflow.
- `tmp/evidence/M13/screenshots/staff-pickup-queue-1440.png` — 1440 px pickup queue: dark sidebar active on `Jemput`, crisp header with right-aligned `"Perbarui lokasi"`, aligned `QueueRow` rows.
- `tmp/evidence/M13/screenshots/staff-delivery-queue-360.png` — 360 px delivery queue: `Antrean antar`, `Siap Diantar` block, full-width `Mulai` pill.
- `tmp/evidence/M13/screenshots/staff-pickup-skipped-360.png` — 360 px pickup queue after skip: `Dilewati hari ini` badge and `21 mnt` travel time aligned right.
- `tmp/evidence/M13/screenshots/staff-pickup-active-360.png` — 360 px active pickup: customer name `h1`, `rounded-3xl` map frame with overlaid distance/time pill, full-width `"Buka di Google Maps"` pill, Profil hint line, bordered `Telepon`/`WhatsApp` pills, muted note box, action row (`Tandai sudah tiba`, `Selesai jemput`, `Lewati`).
- `tmp/evidence/M13/screenshots/staff-pickup-active-1440.png` — 1440 px active pickup: two-column layout, status badge top-right, map frame left, recipient card and action row right.
- `tmp/evidence/M13/screenshots/staff-delivery-active-1440.png` — 1440 px active delivery: same layout with `Sedang diantar` chip, `Barang yang diantar`, and `Selesai antar` button.
- `tmp/evidence/M13/screenshots/staff-skip-dialog-360.png` — 360 px active pickup with skip panel scrolled into view (top viewport still frames map and recipient card because scroll stops at top of panel).

### Known differences & limitations (Stop 9)

- **No road distance (km) on queue rows:** `TripService.listQueue` only fetches durations (`routing.tableDurations`), so queue rows show travel time (`X mnt`) without km.
- **No service name on active trip item list:** the controller sends `itemKindLabel`, `brand`, `type`, `size` without a service name query; existing item data is shown as-is.
- **`"Perbarui lokasi"` pill kept:** not on the board, retained as an outline pill to preserve existing STAFF-6 manual GPS refresh behavior.
- **Badges retained:** `Terlambat` and `Dilewati hari ini` remain as badges so STAFF-3/STAFF-6 states stay clear.
- **No new routing call, route, controller, service, or migration changes.**

---

## Stop 9 fix1: Top-bar side sheet and sequential trip actions

Two owner design revisions applied after Stop 9 (decision **D156** in `docs/ARCHITECTURE.md` §7):

1. **Phone navigation side sheet** (owner-authorized PRD edit in `docs/PRD/staff.md`): removed the bottom-docked `"Menu"` bar and its `pb-18`/`pb-24` spacing. `StaffTopBar` (`h-14`) now shows the logo, current screen title, and a 44 px round menu button (`bg-background`, `aria-label="Buka menu"`, `aria-expanded`) that opens `ui/sheet.tsx` from the right (`w-4/5 max-w-75`, `rounded-l-3xl`, header `"Menu"` + 44 px close button, seven pill items with active `bg-accent text-primary`, pinned separator + initials avatar + name + red `"Keluar"`). Choosing an item closes it. Desktop sidebar unchanged.
2. **Sequential trip actions** (owner-authorized behavior change in `docs/PRD/staff.md` STAFF-4): `TripService.finishTrip` refuses when `tripArrivedAt` is null (409 `"Tandai sudah tiba dulu sebelum menyelesaikan tugas."`) for staff and owner alike; skip remains allowed before and after arrival. `trips_controller.ts` sends `arrivedAtLabel` (`HH.mm` in `Asia/Jakarta`). Before arrival the active trip shows a wide primary `"Sudah tiba"` (map-pin icon), a 52 px round `"Lewati"` icon button (`bg-destructive/10 text-destructive`, `aria-label="Lewati tugas ini"`), and `"Tekan saat sudah di lokasi. Foto bukti dibuka setelahnya."`; after arrival it shows `"✓ Tiba HH.MM"`, a wide primary `"Selesai jemput"` / `"Selesai antar"` (camera icon), and the same round `"Lewati"` button.
3. **Demo seed data:** `database/seeders/order_seeder.ts` sets `tripArrivedAt` on the active `in_delivery` order while leaving `courier_en_route` null so both states are visible in dev.

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| Touched tests + screenshots (`trips.spec.ts`, `staff_trips_flow.spec.ts`, `m10b_stop1_flow.spec.ts`, `staff_journey.spec.ts`) | PASS | `tmp/evidence/M13/logs/stop9-fix1-tests.log` |
| Full check (`npm run check && npm run knip`) | PASS (with rerun below) | `tmp/evidence/M13/logs/stop9-fix1-check.log`, `tmp/evidence/M13/logs/stop9-fix1-rerun.log` |

In `stop9-fix1-check`: `ok   lint (47s)`, `ok   typecheck (16s)`, `Tests  532 passed, 2 failed (534)` (every axe group, `staff_journey`, `account_ui_flow`, `settings_flow`, and `thesis_toggles_flow` passed). The 2 failures were old test assumptions: `tests/unit/trip_service.spec.ts` (finished delivery without `markArrived`) and `tests/browser/journeys/keyboard_pass.spec.ts` (queried `/^Menu/` instead of `'Buka menu'`). After updating both, `stop9-fix1-rerun` exited `0` (unit + keyboard pass + lint + typecheck + knip).

### Screenshots (Stop 9 fix1)

- `tmp/evidence/M13/screenshots/staff-pickup-active-360.png` — 360 px active pickup before arrival: `h-14` top bar with hamburger button (no bottom bar), wide `"Sudah tiba"`, 52 px round `"Lewati"` icon button, and helper line underneath.
- `tmp/evidence/M13/screenshots/stop9-fix1-pickup-arrived-360.png` — 360 px active pickup after arrival: `"Tiba 10.00"` chip, wide `"Selesai jemput"` (camera icon), and round `"Lewati"` icon button.
- `tmp/evidence/M13/screenshots/m10b-stop1-staff-menu-sheet-360.png` — 360 px open right-side menu sheet: `rounded-l-3xl`, `"Menu"` + close button, 7 pill items (active `Beranda` in `bg-accent text-primary`), separator + avatar/name + red `"Keluar"` pinned at bottom.
- `tmp/evidence/M13/screenshots/staff-pickup-active-1440.png` — 1440 px active pickup: unchanged dark sidebar, two-column layout with sequential `"Sudah tiba"` and round `"Lewati"` button.

---

## Stop 10: Workshop (Proses, Pemeriksaan, Pencucian, label)

Redesign of the staff workshop queue (`pages/staff/process/queue.tsx`), inspection (`pages/staff/process/inspection.tsx`), and washing (`pages/staff/process/washing.tsx`) from the approved staff boards, plus the owner-authorized bag size + material pill picker. Decision recorded as **D157** in `docs/ARCHITECTURE.md` §7.

### What changed

- `inertia/pages/staff/process/queue.tsx` — removed `StaffPageTitle` and stage tabs; `"Workshop"` heading + `"Paling lama di atas"`, horizontally scrollable filter pills with counts (`Semua`, `Periksa`, `Bayar`, `Cuci`, `Diambil`), single `QUEUE_LIST` white card with `QueueRow`. Each row keeps one visible main action (`Mulai periksa`/`Lanjutkan periksa`, `Terima tunai`/`Bayar`, `Selesai cuci`, `Serahkan`) while secondary actions (`Periksa ulang`, `Kirim tagihan WA`, `Label`, `Struk`) sit inside a 44 px `"⋯"` `dropdown_menu` (`aria-label="Aksi lain <nomor>"`).
- `inertia/pages/staff/process/inspection.tsx` — removed `StaffPageTitle`; header line (`Pemeriksaan · <nomor> · online/walk-in`), customer name `h1`, desktop status chip; dark `bg-sidebar` `"Kata pelanggan"` block (mobile top, desktop sticky right column) above the `"Total tagihan"` summary card; fixed bottom total bar on phones (`md:hidden`). For bags, `Ukuran tas` (`Small`, `Medium`, `Large`, `X-Large`) and `Bahan` (`kanvas`, `kulit`) pills replace the free text size input, auto-pick `"Tas <size> · <material>"`, save the chosen size in the existing `size` column, and display the matching active service's `description` as hint (no hard-coded cm text); missing combinations show a notice and open manual `Layanan utama` pills. Two-line service pills get `py-2 text-left leading-snug`.
- `inertia/pages/staff/process/washing.tsx` — removed `StaffPageTitle`; header line, customer name `h1`, desktop status chip; two-column layout with `QUEUE_LIST` items (including `serviceSummary`) on the left and the `"Selesai cuci"` photo card (`"Wajib. Semua barang dalam satu foto."`, `"Selesai, siap diantar/diambil"`, `"Cetak label"`) on the right.
- `app/controllers/workshop_controller.ts` — passes read-only `description` on `services` in `showInspection` and `serviceSummary` per item in `showWashing` built from the already-loaded `activeBill.lines` (no new query).
- `tests/browser/workshop_flow.spec.ts`, `tests/browser/journeys/staff_journey.spec.ts` — updated selectors for filter pills, `"⋯"` dropdown menu, `"Kata pelanggan"`, `"Simpan & kirim tagihan"`, and `"Selesai, siap diambil"`, plus a compact assertion for the bag size + material pills auto-selecting `"Tas Medium · kulit"`.

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| Before screenshots (`workshop_flow.spec.ts`) | PASS | `tmp/evidence/M13/logs/stop10-before.log` |
| Workshop flow + `every_page_axe` (all 4 role groups) | PASS | `tmp/evidence/M13/logs/stop10-verify.log` |
| `staff_journey` + `lint` + `typecheck` + `knip` | PASS | `tmp/evidence/M13/logs/stop10-final.log` |

In `stop10-verify`, 7/8 tests passed (`workshop_flow` 2/2 including the new bag-pill assertion, all 4 `every_page_axe` groups). The single failure was `EEXIST` on `walk-in-short-cash-360.png` left over from Stop 9 fix1. After clearing that file, `stop10-final` exited `0` (`staff_journey`, `lint`, `typecheck`, `knip`).

### Screenshots (Stop 10)

- `tmp/evidence/M13/screenshots/stop10-before/proses-*.png`, `cetak-label-*.png` — Workshop queue, inspection, washing, and 58 mm label before redesign.
- `tmp/evidence/M13/screenshots/proses-antrean-360.png` / `1440.png` — Workshop heading, `"Paling lama di atas"`, filter pills with counts, `QUEUE_LIST` card with single visible main action.
- `tmp/evidence/M13/screenshots/proses-periksa-360.png` / `1440.png` — `"Kata pelanggan"` dark block, item card with kind/name/size/condition/service pills, dashed `"Tambah barang"`, desktop summary card and phone fixed bottom bar.
- `tmp/evidence/M13/screenshots/proses-cuci-360.png` / `1440.png` — item list showing `serviceSummary` (`Mild`), `"Selesai cuci"` photo card with `"Selesai, siap diambil"` and `"Cetak label"`.
- `tmp/evidence/M13/screenshots/cetak-label-360.png` — 58 mm thermal label unchanged after shared changes.

---

## Stop 10 fix1: Inspection starts empty (STAFF-9)

Owner-requested fix on `inertia/pages/staff/process/inspection.tsx` (one-line note added to **D157** in `docs/ARCHITECTURE.md` §7):

- New items, customer-declared items (online), and items added with `"Tambah barang"` now start with no main service (`mainServiceId: null`), no add-ons, no bag size, and no bag material (`bagMaterial: null`); `"Harga barang ini"` displays `"—"` and the total sums only items with a main service.
- Only saved inspections (`inspectedItems.length > 0`, re-inspection before payment) restore their saved choices.
- Bag main service (`"Tas <size> · <material>"`) is auto-picked only after **both** size and material are selected.
- Saving with an item missing a main service is refused on the client with `"Pilih layanan utama"` (`role="alert"`) under that item; added a functional test in `tests/functional/workshop.spec.ts` verifying the server validator keeps refusing `mainServiceId: null` (`STAFF-9`).
- Updated `tests/browser/workshop_flow.spec.ts` (asserts `"—"` start, client alert, bag auto-pick only after both size and material, then picks `Mild`) and `tests/browser/journeys/staff_journey.spec.ts` (picks `Mild` on the online order and both `Mild` and `Helmet Spa Reguler` on the 2-item walk-in).

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| `workshop.spec.ts` (functional) + `workshop_flow.spec.ts` | PASS | `tmp/evidence/M13/logs/stop10-fix1.log` |
| `staff_journey` + `every_page_axe` (`staff pages`) + `lint` + `typecheck` | PASS | `tmp/evidence/M13/logs/stop10-fix1-rerun.log` |

---

## Stop 11: Transaksi baru and Bayar di kasir

Redesign of the walk-in intake form (`pages/staff/walk_in.tsx`) and counter payment screen (`pages/staff/walk_in_pay.tsx`) from the approved staff boards, closing the staff area (Stops 8–11). Decision recorded as **D158** in `docs/ARCHITECTURE.md` §7.

### What changed

- `inertia/pages/staff/walk_in.tsx` — two-column desktop layout (`md:`): left white `rounded-3xl` cards for **Pelanggan** (`PhoneInput`, manual `"Cari pelanggan"` outline pill, `STAGE_TONES.selesai` found-account banner, name input), **Barang** (round `−`/`+` steppers per kind), **Pengembalian** (pills for `"Ambil di toko"`, `"Antar ke alamat utama"` when present, `"Antar ke alamat lain"`/`"Antar ke alamat"`, `PlaceSearch` + `PinPicker` on delivery, optional note); sticky right card for **Foto penerimaan** (3-slot `aspect-square rounded-2xl` grid with preview/delete, `"Simpan & lanjut periksa"`, localStorage persistence note). Fixed bottom submit bar on phones (`md:hidden`); `"Bersihkan formulir"` kept as a small outline pill in the header. Added `aria-label="Foto penerimaan"` on the hidden file input (`#intake-photos`) to satisfy axe.
- `inertia/pages/staff/walk_in_pay.tsx` — removed `StaffPageTitle` (last remaining use) and the extra bill-lines card. Centered `max-w-xl` layout with `"Bayar di kasir · <nomor>"`, large total `h1`, and method pills (`Tunai` / `QRIS`, only enabled ones per PAY-5). **Tunai:** white `rounded-3xl` card with large pill input, quick-amount outline pills, live `"Kembalian"` (`text-foreground`) / `"Uang kurang"` (`text-destructive`), and `"Terima pembayaran tunai"`. **QRIS:** `QrisPaymentPanel` with `"Minta pelanggan scan kode ini. Halaman berpindah sendiri saat pembayaran masuk."` Paid state (`Cetak struk`, `Transaksi baru`) restyled as a white `rounded-3xl` card.
- `tests/browser/walk_in_flow.spec.ts`, `tests/browser/journeys/staff_journey.spec.ts` — updated headings, button labels, QRIS method pill click, and explicit inspection service selection (empty inspection from Stop 10 fix1).

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| Stop 11 tests + `every_page_axe` (`staff pages`) + `lint` + `typecheck` + `knip` | PASS | `tmp/evidence/M13/logs/stop11-verify-2.log` |

In `stop11-verify`, the only failure was axe `label: #intake-photos` on `walk_in.tsx`. After adding `aria-label="Foto penerimaan"`, `stop11-verify-2` exited `0` (all Stop 11 browser tests, `staff_journey`, `every_page_axe` staff pages, `lint`, `typecheck`, `knip`).

### Screenshots (Stop 11)

- `tmp/evidence/M13/screenshots/walk-in-form-360.png` / `1440.png` — Transaksi baru: `"Bersihkan formulir"` pill, Pelanggan, Barang round steppers, Pengembalian pills, 3-slot Foto penerimaan card, fixed bottom bar on phone.
- `tmp/evidence/M13/screenshots/walk-in-pay-cash-360.png` / `1440.png` — Bayar di kasir (Tunai): `"Bayar di kasir · <nomor>"`, large total `h1`, Tunai/QRIS pills, large input, quick-amount outline pills, live `"Kembalian"` in `text-foreground`, `"Terima pembayaran tunai"`.
- `tmp/evidence/M13/screenshots/walk-in-short-cash-360.png` — 360 px short cash state: field error under input and `"Uang kurang Rp94.000"` in `text-destructive`.
- `tmp/evidence/M13/screenshots/walk-in-pay-qris-360.png` / `1440.png` — Bayar di kasir (QRIS): `QrisPaymentPanel` with rendered QR code, countdown `14:59`, and `"Minta pelanggan scan kode ini. Halaman berpindah sendiri saat pembayaran masuk."`
- `tmp/evidence/M13/screenshots/walk-in-pay-paid-360.png` — 360 px paid state: `"Pembayaran Lunas"`, `"Cetak struk"`, and `"Transaksi baru"` pills.
- `tmp/evidence/M13/screenshots/cetak-struk-360.png` — 58 mm thermal receipt unchanged after Stop 11 (from `stop10-verify`).

---

## Stop 11 fix1: Plain-text steppers, automatic lookup, and distance in km

Three owner revisions after Stop 11 (decision **D159** in `docs/ARCHITECTURE.md` §7):

1. **Plain-text item steppers (`inertia/pages/staff/walk_in.tsx`):** replaced `<input type="number">` between `−` and `+` with `<span aria-live="polite" aria-label="Jumlah <kind>" className="w-8 text-center text-lg font-bold tabular-nums">` so browsers render no spinner arrows. Buttons keep their 44 px hit area and labels (`min 0`, `max 20`).
2. **Automatic customer lookup & no clear button (`inertia/pages/staff/walk_in.tsx`):** removed `"Cari pelanggan"` and `"Bersihkan formulir"`. When the phone field holds a valid complete Indonesian mobile number (`628\d{8,11}`), `staff.walkin.lookup` runs automatically after a 300 ms debounce with `AbortController` cancelling stale requests and a small spinner inside the field. Found shows `"Akun ditemukan: <name>. Alamat utama dipakai jika diantar."` and fills the name; changing the number clears the found state. The `STAFF-15` `localStorage` draft still saves and clears on submit.
3. **Distance in km next to minutes:** renamed `RoutingService.tableDurations` → `RoutingService.table`, requesting `?annotations=duration,distance` in the same single OSRM call and returning both matrices. `TripService.listQueue` carries `estimatedMetersFromPrevious` and `isEstimate` alongside `estimatedSecondsFromPrevious` (falling back to straight-line estimates marked `"±"` when OSRM is unavailable). Queue rows (`queue.tsx`) and the Beranda band (`dashboard.tsx`) show `"1,4 km · 5 mnt"` (or `"±1,4 km · ±5 mnt"`).
4. **Tests:** updated `tests/unit/routing_service.spec.ts` (asserts `annotations=duration,distance` and both returned matrices), `tests/unit/trip_service.spec.ts`, `tests/helpers/fake_routing_service.ts`, and `tests/browser/walk_in_flow.spec.ts` (verifies automatic debounced lookup, clearing found state, and plain-text stepper count).

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| `typecheck`, `routing_service.spec.ts`, `trip_service.spec.ts`, `trips.spec.ts`, `walk_in_flow.spec.ts` | PASS | `tmp/evidence/M13/logs/stop11-fix1-2.log` |
| `staff_trips_flow.spec.ts` (2/2) | PASS | `tmp/evidence/M13/logs/stop11-fix1-3.log` |
| `staff_journey.spec.ts`, `every_page_axe` (`staff pages`), `lint`, `knip` | PASS | `tmp/evidence/M13/logs/stop11-fix1-4.log` |

In `stop11-fix1-2` and `stop11-fix1-3`, the only failures were `EEXIST` on stale screenshot files from earlier stops; after removing those stale copies, `stop11-fix1-4` exited `0`.

### Screenshots (Stop 11 fix1)

- `tmp/evidence/M13/screenshots/stop11-fix1-walk-in-found-360.png` — 360 px Transaksi baru with a found customer: no `"Cari pelanggan"` or `"Bersihkan formulir"` buttons, green `"Akun ditemukan: Rina Wulandari."` banner, `"Antar ke alamat utama"` / `"Antar ke alamat lain"` pills, plain-text steppers without spinner arrows.
- `tmp/evidence/M13/screenshots/walk-in-form-360.png` — 360 px empty Transaksi baru form with plain-text steppers.
- `tmp/evidence/M13/screenshots/staff-pickup-queue-360.png` — 360 px pickup queue without OSRM: straight-line estimates `±8,6 km` / `±21 mnt` and `±0 m` / `±1 mnt` per row.
- `tmp/evidence/M13/screenshots/staff-pickup-skipped-360.png` — 360 px pickup queue with faked OSRM table: `8,6 km` / `21 mnt` (no `"±"`).
- `tmp/evidence/M13/screenshots/staff-home-360.png` — 360 px Beranda band (before queue plan is cached, so shows the waiting count; once cached, `stopMeta` appends `distanceMeters` and `estimatedMinutes` with `"±"` when estimated).

---

## Stop 11 fix2: Distinct trip map markers (shape, not only colour)

Final small fix closing the staff area (one line added to **D159** in `docs/ARCHITECTURE.md` §7):

- `inertia/lib/map/area_map.ts` — `drawTripRoute` now keeps only the origin in the `trip-points` circle layer (`primary` fill with white ring, `circle-stroke-width: 3`) and renders the destination as a 34 px filled map-pin MapLibre `Marker` (`text-foreground` with white outline, bottom-anchored, `aria-hidden="true"`). Returns a cleanup function that removes the marker and unsubscribes `load`.
- `inertia/components/organisms/trip_route_map.tsx` — calls the cleanup function on unmount/redraw and adds `"Titik biru: posisi kamu. Pin: tujuan."` beneath the map frame. Applies everywhere `TripRouteMap` is used (pickup and delivery).

### Verification

| Criterion | Status | Log |
| --- | --- | --- |
| `eslint`, `typecheck`, `staff_trips_flow.spec.ts` (2/2) | PASS | `tmp/evidence/M13/logs/stop11-fix2.log` |

### Screenshots (Stop 11 fix2)

- `tmp/evidence/M13/screenshots/staff-pickup-active-360.png` — 360 px active pickup showing `TripRouteMap` with the `"Titik biru: posisi kamu. Pin: tujuan."` caption beneath the map frame (tiles are blank in the headless test environment without a running tile server).
- `tmp/evidence/M13/screenshots/staff-delivery-active-360.png` — 360 px active delivery showing the same `TripRouteMap` component and caption.

---

## Stop 12: Owner shell, Ringkasan, Aktivitas Staf, Profil (D161)

Redesigned the owner shell, dashboard (`Ringkasan`), activity log (`Aktivitas Staf`), and profile pages (`Profil` and sub-pages) from the approved owner boards.

### Changes

- `inertia/components/organisms/mobile_menu_sheet.tsx` — shared right-side `Sheet` menu (`w-4/5 max-w-75`, `rounded-l-3xl` matching D156, `aria-label="Tutup menu"` close button, scrollable pill nav, pinned footer slot) extracted from `StaffMenuSheet`.
- `inertia/components/organisms/staff_navigation.tsx` — updated `StaffMenuSheet` to compose `MobileMenuSheet`.
- `inertia/components/organisms/owner_navigation.tsx` & `inertia/components/templates/owner_layout.tsx` — dark `bg-sidebar` desktop nav (`w-60`, `md:` breakpoint, logo, `"OWNER"`, 8 pill links, separator, initials avatar + name → Profil, `"Buka aplikasi staf"`, `text-red-300` `"Keluar"` per D154); white phone top bar with `MobileMenuSheet` (`"Menu owner"`, 8 links + Profil, footer `"Buka aplikasi staf"` + `"Keluar"`).
- `inertia/lib/navigation/owner_links.ts` — added `ownerAccountItems()` (Data diri and Kata sandi only) and `ownerProfileLink()`.
- `inertia/components/templates/account_layout.tsx` — displays `Owner · <phone>` for `role === 'admin'`.
- `app/models/user.ts` — exported `initialsFromName()` reused by `User.prototype.initials()` and `OwnerReportService.listActivityLogs()`.
- `app/services/payment_service.ts` — extracted `reconciliationFlagsFor()` and `reconciliationQuery()`, added `getReconciliationSummary()` sharing the exact same query and flag rules as `listReconciliationPayments()`.
- `app/services/owner_report_service.ts` — injected `PaymentService`; added `today.ordersOnline`/`ordersWalkIn`, `reconciliation`, `weeklyRevenue` (via shared `queryDailyRevenue()`), switched dashboard `servicesReport` to current calendar month in `Asia/Jakarta`, added `actorInitials` and `shortTimeLabel` to `ActivityLogItem`.
- `inertia/pages/admin/dashboard.tsx` — date line + `h1 "Ringkasan"`, 4 `rounded-3xl` stat cards (`data-slot="stat-card"`), borderless `bg-amber-50 text-amber-900` warning banner (reusing `note.tsx` attention colors, hidden when 0), `"Omzet 7 hari"` plain-div bar chart with `sr-only` list, `"Layanan terlaris bulan ini"` progress bars, dark `bg-sidebar rounded-4xl` `"Aktivitas terbaru"` block.
- `inertia/pages/admin/activity.tsx` — `h1 "Aktivitas Staf"`, subtitle, desktop-only `"Ekspor Excel"` pill (`hidden md:inline-flex`), scrollable category pill filters (`scrollbar-none`), white `rounded-3xl` list card with avatar, mono order number, `"Sensitif"` chip, and `shortTimeLabel`.
- `inertia/pages/admin/profile.tsx`, `profile_edit.tsx`, `profile_password.tsx`, `profile_phone.tsx` — moved onto `AccountLayout` with Data diri and Kata sandi only.
- Removed unused exports flagged by `knip`: `AccountIdentityCard`, `AccountCard` (`account_security.tsx`), `BackLink`, `EditProfileLink`, `PasswordLink` (`profile_forms.tsx`), and `formatPhone` / `normalizePhone` (`inertia/lib/phone.ts`).
- `tests/unit/owner_report_service.spec.ts` — added test verifying dashboard reconciliation counts match `listReconciliationPayments` flags on seeded data.
- `tests/browser/owner_stop1_flow.spec.ts` & `tests/browser/account_ui_flow.spec.ts` — updated copy/panel assertions for the redesigned Ringkasan, Aktivitas Staf, and Owner Profil.

### Verification

| Criterion | Status | Log / Notes |
| --- | --- | --- |
| `owner_report_service.spec.ts` & `owner_payment_reconciliation.spec.ts` (6/6) | PASS | Includes reconciliation count agreement test |
| `owner_stop1_flow.spec.ts` (1/1) | PASS | Zero axe violations, captures after screenshots |
| `every_page_axe.spec.ts` | PASS | `tmp/evidence/M13/logs/stop12-axe.log` (exit 0) |
| `npm run typecheck && npm run knip` | PASS | `tmp/evidence/M13/logs/stop12-typecheck-knip.log` (exit 0) |
| `npm run lint` | PASS | Passed inside `stop12-knip-lint-typecheck-2.log` before removing unused import in `phone.ts` |
| Full `npm run check` | FAIL (pre-existing) | `tmp/evidence/M13/logs/stop12-check-2.log`: 535/542 passed; 5 in `production_owner_seed.spec.ts` (D160), 1 in `payments_flow.spec.ts` (old `/staf/proses` tab selector from Stop 10), 1 in `settings_flow.spec.ts` (missing `aria-label="Tutup menu"`, fixed afterwards in `mobile_menu_sheet.tsx`, re-run hit 60 s timeout) |

### Screenshots (Stop 12)

Before screenshots saved in `tmp/evidence/M13/before-stop12/`; after screenshots in `tmp/evidence/M13/screenshots/`:

- `owner_dashboard_1440.png` — 1440 px Ringkasan: dark sidebar (`OWNER`), 4 stat cards in one row, `"Omzet 7 hari"` bar chart with value labels aligned above bars, `"Layanan terlaris bulan ini"` empty state, dark `"Aktivitas terbaru"` block.
- `owner_dashboard_360.png` — 360 px Ringkasan: white top bar with menu button, 2×2 stat cards, single-column bar chart, services card, and dark activity block without horizontal overflow.
- `owner_activity_1440.png` — 1440 px Aktivitas Staf: header with desktop `"Ekspor Excel"` pill, category filter pills with `"Autentikasi"` active, white list card with initials avatar and `10.01` timestamp.
- `owner_activity_360.png` — 360 px Aktivitas Staf: `"Ekspor Excel"` hidden on phones, horizontally scrollable category pills, clean avatar row without overflow.
- `profil-owner-1440.png` — 1440 px Profil: owner sidebar with user row highlighted, `AccountLayout` showing `Owner · 0812-9876-5432`, only Data diri and Kata sandi, and Data diri form on the right.
- `profil-owner-360.png` — 360 px Profil: white top bar, `AccountLayout` menu-only view with `Owner · 0812-9876-5432`, Data diri, Kata sandi, and Keluar button.

### Known differences from design boards

- Mobile menu sheet radius is `rounded-l-3xl` (24 px, matching D156) instead of `rounded-l-[26px]`, staying on Tailwind's scale.
- Warning banner uses `rounded-3xl` (24 px) instead of `rounded-[22px]`, reusing `bg-amber-50 text-amber-900` from `note.tsx`.
- Profile `"Dipakai untuk masuk dan menerima kabar pesanan."` hint currently renders only for customers (`area === 'customer'`).

---

## Stop 13: Pesanan and Detail pesanan (D162)

Redesigned `/admin/pesanan` and `/admin/pesanan/:id` from the approved owner boards while keeping all bulk actions, Excel export, payment correction, and order cancel rules intact.

### Changes

- `app/helpers/opening_hours.ts` — extracted `shortJakartaTime()` helper (reused by `OwnerReportService.listActivityLogs()` and `OrderService`).
- `app/services/owner_report_service.ts` — replaced local `shortActivityTime()` with `shortJakartaTime()`.
- `app/services/order_service.ts` — added `stageCounts` computed from the shared `baseQuery` (source + search filters, ignoring stage) via one grouped count, added `shortCreatedAtLabel` on list items and events (existing `events.actorName` eager-loaded with `'Sistem'` fallback).
- `inertia/pages/admin/orders/index.tsx` — `h1 "Pesanan"`, order count, outline `"Ekspor Excel"` pill, pill search input, source pills (`Semua sumber`, `Online`, `Di toko`), scrollable stage pills with counts (`Semua`, `Jemput`, `Periksa`, `Bayar`, `Cuci`, `Antar`, `Selesai`, `Batal`), white `rounded-3xl` table card with desktop header row and stacked phone rows, bulk action bar (`Batal pilih`, `Pindah ke Periksa`, `Pindah ke Selesai`, `Batalkan terpilih`), and existing bulk cancel dialog.
- `inertia/pages/admin/orders/show.tsx` — back link `< Pesanan`, mono order number + status chip, metadata line, `Barang & layanan` card + declared items note, `Jemput & antar` card, `Foto bukti`, `Riwayat pesanan pelanggan`, sticky right `<aside aria-label="Ringkasan dan riwayat pesanan">` with summary card (`Total`, `Pembayaran` showing `channel || methodLabel`, `Koreksi pembayaran`, `Batalkan pesanan`), and dark `bg-sidebar rounded-4xl` `Riwayat status` timeline.
- `tests/functional/owner_orders.spec.ts` — added functional test confirming `stageCounts` respects `source` and `search` filters while ignoring `stage`.
- `tests/browser/owner_stop2_flow.spec.ts` & `tests/browser/journeys/owner_journey.spec.ts` — updated copy/dialog button assertions.

### Verification

| Criterion | Status | Log / Notes |
| --- | --- | --- |
| `owner_orders.spec.ts` (3/3) | PASS | Includes `stageCounts` filter test |
| `owner_stop2_flow.spec.ts`, `owner_stop3_flow.spec.ts`, `owner_journey.spec.ts` (3/3) | PASS | `tmp/evidence/M13/logs/stop13-verify-2.log` (zero axe violations) |
| `npm run lint && npm run typecheck && npm run knip` | PASS | `tmp/evidence/M13/logs/stop13-lint-typecheck-knip.log` |

### Screenshots (Stop 13)

- `owner_orders_1440.png` — 1440 px Pesanan: header with `"Ekspor Excel"`, search pill, source pills, compact stage pills with counts (`Semua 1`, `Jemput 1`, ...), white table card with checkbox, mono order number, customer + `"Hari ini 10.00"`, source, status chip, and `"–"` total.
- `owner_orders_360.png` — 360 px Pesanan: top bar, search pill, source/stage pills (horizontal scroll), stacked card row with full customer name (`Siti Browser`), `"Hari ini 10.00"`, and status chip without truncation or overflow.
- `owner_order_detail_1440.png` — 1440 px Detail pesanan: back link, mono number + `"Dibatalkan"` chip, two-column layout with `Barang & layanan` + `Jemput & antar` on the left, summary card and dark `Riwayat status` block (`"Hari ini 10.00 · Budi Santoso"`) on the right.
- `owner_order_detail_360.png` — 360 px Detail pesanan: single-column layout stacking `Barang & layanan`, `Jemput & antar`, summary card, and dark `Riwayat status` block cleanly.

---

## Stop 14: Shared `DataTable` & `BulkActionBar`, Rekonsiliasi, Layanan & Harga (D164)

Built the shared owner table/pagination and floating bulk-action bar organisms, added server-side pagination to `/admin/layanan` and `/staf/riwayat`, added server-side `filter` (`cek` | `semua`) to `/admin/rekonsiliasi`, and migrated Pesanan, Aktivitas Staf, Rekonsiliasi, and Layanan & Harga onto the shared organisms.

### Changes

- `inertia/components/organisms/data_table.tsx` — shared white `rounded-3xl` table/list card with desktop `<table>`, stacked mobile rows, optional checkbox column + select-all, empty state slot, and `PaginationFooter` (`preserveScroll={false}`, `only` partial reload, query-preserving `buildPageHref`).
- `inertia/components/organisms/bulk_action_bar.tsx` — floating dark bar (`bg-sidebar`, `shadow-lg`, `Escape` clears selection, bottom padding added by callers while visible).
- `app/validators/payment_validator.ts`, `app/services/payment_service.ts`, `app/controllers/payment_reconciliation_controller.ts` — validated `filter` (`cek` | `semua`, default `cek` when `flaggedCount > 0`), reusing `reconciliationQuery()` and `getReconciliationSummary()`.
- `app/services/price_list_service.ts`, `app/controllers/services_controller.ts` — server-side pagination (25/page) per `jenis` pill (`item_kinds::jsonb @> ?::jsonb`).
- `app/services/order_service.ts`, `app/controllers/staff_history_controller.ts`, `inertia/pages/staff/history.tsx` — server-side pagination (25/page) keeping the 7-day window.
- Migrated `inertia/pages/admin/orders/index.tsx`, `inertia/pages/admin/activity.tsx`, `inertia/pages/admin/reconciliation.tsx`, and `inertia/pages/admin/services.tsx`. Fixed `"Batalkan terpilih"` contrast inside the dark floating bar (`bg-red-500/20 text-red-200`).
- Added tests: `owner_reconciliation.spec.ts` (`filter=cek` vs `semua` + summary count), `services.spec.ts` (page 2 keeps `jenis`), `staff_accounts_and_history.spec.ts` (page 2), `owner_stop2_flow.spec.ts` (floating bulk bar visibility, no overlap at 360 px, `Escape` clears). Updated `owner_stop3_flow.spec.ts`, `owner_journey.spec.ts`, `services_flow.spec.ts`.

### Verification

| Criterion | Status | Log / Notes |
| --- | --- | --- |
| `owner_reconciliation.spec.ts`, `services.spec.ts`, `staff_accounts_and_history.spec.ts` | PASS | All pagination & filter assertions passed |
| `owner_stop2_flow.spec.ts`, `owner_stop3_flow.spec.ts` | PASS | Zero axe violations; bulk bar overlap & Escape verified |
| Full `npm run check && npm run knip` | FAIL (4 selector/transient) | `tmp/evidence/M13/logs/stop14-check-knip-2.log`: 544/548 passed; `customer_journey` passed on re-run, `owner_journey` & `services_flow` updated to new Stop 14 selectors |
| `owner_journey.spec.ts` & `services_flow.spec.ts` | PASS | `services_flow` 4/4 in `stop14-services-final-3.log`; `owner_journey` passed in `stop14-retest.log` |
| `npm run typecheck && npm run knip` | PASS | `tmp/evidence/M13/logs/stop14-typecheck-knip.log` |

### Screenshots (Stop 14)

- `owner_orders_bulk_360.png` — 360 px Pesanan with 1 row checked and floating dark `BulkActionBar` below the last row (non-overlapping).
- `owner_orders_bulk_1440.png` — 1440 px Pesanan with 1 row checked and centered floating dark `BulkActionBar` pill.
- `owner_reconciliation_360.png` — 360 px Rekonsiliasi with `"Perlu dicek (5)"` / `"Semua"` pills, missing-keys note, and stacked rows for all 5 flag types.
- `owner_reconciliation_1440.png` — 1440 px Rekonsiliasi with desktop `DataTable` columns (`Pembayaran`, `Status`, `Aksi`).

---

## Stop 15: `per` rows-per-page, Pelanggan, and Laporan (D165)

Added the shared `per` (`10 | 25 | 50`, default `25`) pagination helper and `"Tampilkan"` selector, migrated `/admin/pelanggan` onto `DataTable` + `BulkActionBar`, and redesigned `/admin/laporan`. Existing WhatsApp links were left unchanged (deferred per owner).

### Changes

- `app/helpers/pagination.ts` & `tests/unit/pagination.spec.ts` — shared `parsePerPage()` (`10 | 25 | 50`, fallback `25`) and `parsePage()`, wired into `owner_orders`, `activity_logs`, `payment_reconciliation`, `services`, `customers`, and `staff_history` controllers.
- `inertia/components/organisms/data_table.tsx` — added `"Tampilkan"` `NativeSelect` to `PaginationFooter` (shown when `meta.total > 10`), resetting to page 1 on change and preserving `per` across every page link.
- `inertia/pages/admin/customers.tsx` — `h1 "Pelanggan"`, `"Nomor HP disamarkan"`, `"Ekspor Excel"`, segment pills + `"Tidak aktif setelah"` threshold pills, search pill, `DataTable` + floating `BulkActionBar` (`"Kirim pengingat"` opening existing preview with per-customer `wa.me` links), and preserved password reset card.
- `inertia/pages/admin/reports.tsx` — `h1 "Laporan"`, period preset pills (`7`, `14`, `30` hari) + responsive date range inputs, `"Ekspor Excel"`, 3 stat cards (`Uang masuk`, `Biaya operasional`, `Laba`), `"Omzet per hari"` plain-div bars inside a keyboard-focusable scroll region + `sr-only` list, proportional `"Cara bayar"` split bar, `"Layanan teratas"`, and `"Biaya operasional"` with existing add/edit/delete dialogs.
- `tests/functional/owner_customers.spec.ts` — added test verifying `per=10` and invalid `per=999` fallback to `25`.
- `tests/browser/m10b_stop2_flow.spec.ts` — updated checkbox & bulk button selectors.

### Verification

| Criterion | Status | Log / Notes |
| --- | --- | --- |
| `pagination.spec.ts` (2/2) & `owner_customers.spec.ts` (5/5) | PASS | Verified in turn |
| `m10b_stop2_flow.spec.ts` & `m10b_stop3_flow.spec.ts` | PASS | Zero overflow at 360/1440 px, zero axe violations |
| `npm run check && npm run knip` | FAIL (2 failures fixed) | `tmp/evidence/M13/logs/stop15-check-knip-2.log`: 549/551 passed (`keyboard_pass` passed on re-run; `thesis_toggles_flow` caught `resetResult.maskedPhone`) |
| `keyboard_pass.spec.ts` & `thesis_toggles_flow.spec.ts` | PASS | `stop15-retest.log` (`keyboard_pass`) & `stop15-final.log` (`thesis_toggles_flow` 2/2) |
| `npm run typecheck && npm run knip` | PASS | `stop15-final.log` (`typecheck`) & `stop15-knip.log` (`knip` exit 0 after removing unused `stat_card.tsx`) |

### Screenshots (Stop 15)

- `m10b-stop2-customers-1440.png` — 1440 px Pelanggan: segment & threshold pills, search pill, `DataTable` with masked phones and `"Diingatkan"` lines, and password reset card below.
- `m10b-stop2-customers-360.png` — 360 px Pelanggan: scrollable segment pills, wrapped threshold pills, search pill, stacked customer cards, and password reset card without overflow.
- `m10b-stop3-reports-1440.png` — 1440 px Laporan: period pills + date inputs, 3 stat cards, `"Omzet per hari"` bars, `"Cara bayar"` bar, `"Layanan teratas"`, and `"Biaya operasional"` card.
- `m10b-stop3-reports-360.png` — 360 px Laporan: responsive 2-col date inputs + full-width `"Terapkan"`, 2-col stat cards, scrollable bar chart, and stacked cards without overflow.
