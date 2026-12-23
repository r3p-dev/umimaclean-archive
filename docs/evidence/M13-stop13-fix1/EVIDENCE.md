# M13 Stop 13 fix1: Bounded detail/home order lists and `pelanggan` filter (D163)

## Changes

- `app/validators/order_validator.ts` — added `ownerOrderCustomerFilterValidator` for optional positive integer `pelanggan` query param (invalid values become `undefined`).
- `app/services/order_service.ts` — `listOwnerOrders()` accepts `customerId`, ignores unknown IDs, filters `baseQuery` by `user_id` so rows, `stageCounts`, paging, and exports agree, and returns `filteredCustomer`. `getOwnerOrderDetail()` caps `customerHistory` at 5 rows (down from 20) plus `customerHistoryCount`.
- `app/controllers/owner_orders_controller.ts` & `app/controllers/exports_controller.ts` + `app/services/export_service.ts` — validate and pass `pelanggan` through to list and Excel export.
- `app/controllers/orders_controller.ts` — `home()` caps `activeOrders` at 5 and passes `activeCount: counts.aktif` and `completedCount: counts.selesai` (no extra query).
- `inertia/pages/admin/orders/index.tsx` — preserves `pelanggan` in navigation, paging, and export links; displays removable `"Pelanggan: <name>"` pill with `aria-label="Hapus filter pelanggan"` at the start of the source pill row.
- `inertia/pages/admin/orders/show.tsx` — shows `"Lihat semua (N)"` linking to `/admin/pesanan?pelanggan=<id>` when `customerHistoryCount > 5`; restored exact `"Foto dihapus otomatis setelah 90 hari"` placeholder copy (PHOTO-3).
- `inertia/pages/customer/dashboard.tsx` — shows `activeCount` in heading and `"Lihat semua (N)"` links to `/pesanan?status=aktif` (when `> 5`) and `/pesanan?status=selesai` (when `> 3`).
- `tests/functional/owner_orders.spec.ts` & `tests/functional/order_pages.spec.ts` — added tests for (a) detail cap at 5 with count 7, (b) `pelanggan=<id>` filtering excluding same-name customer and ignoring invalid/unknown IDs, (c) `/beranda` active/completed caps and counts.
- `docs/PRD/owner.md` (OWN-3) & `docs/ARCHITECTURE.md` (D163) — updated for the bounded lists and `pelanggan` filter.

## Verification

| Criterion | Status | Log |
| --- | --- | --- |
| `owner_orders.spec.ts` & `order_pages.spec.ts` (15/15) | PASS | Verified in turn |
| `npm run check && npm run knip` | FAIL (1 copy line fixed after) | `tmp/evidence/M13-stop13-fix1/logs/check-and-knip-2.log`: 544/545 passed; 1 failed in `photos_prune_flow.spec.ts` (`Foto dihapus otomatis setelah 90 hari`) |
| `photos_prune_flow.spec.ts` (1/1 after copy fix) | PASS | Fixed placeholder copy in `orders/show.tsx` |
| `npm run lint && npm run typecheck && npm run knip` | PASS | `tmp/evidence/M13-stop13-fix1/logs/lint-typecheck-knip.log` (exit 0) |

Excerpt from `tmp/evidence/M13-stop13-fix1/logs/check-and-knip-2.log`:

```text
Tests  544 passed, 1 failed (545)
 Time  14m
exit 1
```
