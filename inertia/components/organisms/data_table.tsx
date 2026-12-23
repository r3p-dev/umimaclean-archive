import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { cn } from 'cn'
import { buttonVariants } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import { NativeSelect } from '~/components/ui/native_select'

const PER_PAGE_OPTIONS = [10, 25, 50] as const

export type PaginationMeta = {
  currentPage: number
  lastPage: number
  total: number
  perPage: number
}

export type DataTableColumn<T> = {
  key: string
  header: ReactNode
  headerClassName?: string
  cellClassName?: string
  render: (item: T) => ReactNode
}

export type DataTableSelection<T, TId extends string | number = number> = {
  selectedIds: TId[]
  onToggle: (id: TId, checked: boolean) => void
  onToggleAll: (checked: boolean) => void
  getRowLabel: (item: T) => string
  selectAllLabel?: string
}

/**
 * Builds a pagination URL keeping every current query parameter and changing only `page`.
 */
export function buildPageHref(
  baseUrl: string,
  params: Record<string, string | number | null | undefined>,
  targetPage: number
): string {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (key === 'page' || value === null || value === undefined || value === '') {
      continue
    }
    qs.set(key, String(value))
  }
  if (targetPage > 1) {
    qs.set('page', String(targetPage))
  }
  const query = qs.toString()
  return query ? `${baseUrl}?${query}` : baseUrl
}

function pageTokens(currentPage: number, lastPage: number): Array<number | 'ellipsis'> {
  if (lastPage <= 7) {
    return Array.from({ length: lastPage }, (_, i) => i + 1)
  }
  const pages = new Set<number>([1, lastPage, currentPage, currentPage - 1, currentPage + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= lastPage).sort((a, b) => a - b)
  const result: Array<number | 'ellipsis'> = []
  for (let i = 0; i < sorted.length; i++) {
    const page = sorted[i]
    const prev = sorted[i - 1]
    if (prev !== undefined && page - prev > 1) {
      result.push('ellipsis')
    }
    result.push(page)
  }
  return result
}

/**
 * Shared server-side pagination footer (D164). Hidden when there is only one page.
 */
export function PaginationFooter({
  meta,
  pageHref,
  only,
  onNavigate,
  showPerPage = true,
  className,
}: {
  meta: PaginationMeta
  pageHref: (page: number) => string
  only?: string[]
  onNavigate?: () => void
  showPerPage?: boolean
  className?: string
}) {
  const canChangePerPage = showPerPage && meta.total > PER_PAGE_OPTIONS[0]
  if (meta.lastPage <= 1 && !canChangePerPage) {
    return null
  }

  const start = meta.total === 0 ? 0 : (meta.currentPage - 1) * meta.perPage + 1
  const end = Math.min(meta.total, meta.currentPage * meta.perPage)
  const tokens = pageTokens(meta.currentPage, meta.lastPage)
  const hasPrev = meta.currentPage > 1
  const hasNext = meta.currentPage < meta.lastPage

  function withPer(href: string, per: number): string {
    const [path, query = ''] = href.split('?')
    const qs = new URLSearchParams(query)
    if (per === 25) {
      qs.delete('per')
    } else {
      qs.set('per', String(per))
    }
    const next = qs.toString()
    return next ? `${path}?${next}` : path
  }

  function handlePerPageChange(nextPer: number) {
    onNavigate?.()
    router.get(withPer(pageHref(1), nextPer), {}, { only, preserveScroll: false })
  }

  return (
    <nav
      aria-label="Navigasi halaman"
      className={cn('flex flex-wrap items-center justify-between gap-3 pt-4 text-sm', className)}
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="hidden text-muted-foreground md:block">
          Menampilkan {start}–{end} dari {meta.total}
        </p>
        {canChangePerPage && (
          <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <span>Tampilkan</span>
            <NativeSelect
              aria-label="Jumlah baris per halaman"
              value={String(meta.perPage)}
              onChange={(event) => handlePerPageChange(Number(event.target.value))}
              className="h-11 w-20"
            >
              {PER_PAGE_OPTIONS.map((option) => (
                <option key={option} value={String(option)}>
                  {option}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
      </div>

      {meta.lastPage > 1 && (
        <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-end">
          {hasPrev ? (
            <Link
              href={withPer(pageHref(meta.currentPage - 1), meta.perPage)}
              only={only}
              preserveScroll={false}
              onClick={onNavigate}
              className={buttonVariants({ variant: 'outline' })}
            >
              Sebelumnya
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'pointer-events-none opacity-50'
              )}
            >
              Sebelumnya
            </span>
          )}

          <span className="text-sm font-medium text-muted-foreground md:hidden">
            Hal. {meta.currentPage} dari {meta.lastPage}
          </span>

          <div className="hidden items-center gap-1 md:flex">
            {tokens.map((token, idx) =>
              token === 'ellipsis' ? (
                <span
                  key={`gap-${idx}`}
                  aria-hidden="true"
                  className="inline-flex min-h-11 min-w-8 items-center justify-center text-muted-foreground"
                >
                  …
                </span>
              ) : (
                <Link
                  key={token}
                  href={withPer(pageHref(token), meta.perPage)}
                  only={only}
                  preserveScroll={false}
                  onClick={onNavigate}
                  aria-current={token === meta.currentPage ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    token === meta.currentPage
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                  )}
                >
                  {token}
                </Link>
              )
            )}
          </div>

          {hasNext ? (
            <Link
              href={withPer(pageHref(meta.currentPage + 1), meta.perPage)}
              only={only}
              preserveScroll={false}
              onClick={onNavigate}
              className={buttonVariants({ variant: 'outline' })}
            >
              Berikutnya
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'pointer-events-none opacity-50'
              )}
            >
              Berikutnya
            </span>
          )}
        </div>
      )}
    </nav>
  )
}

/**
 * Shared white rounded-3xl list/table organism for owner lists (D164).
 * Desktop renders a semantic <table>; phones render caller-provided stacked rows.
 */
export default function DataTable<T, TId extends string | number = number>({
  items,
  getKey,
  columns,
  renderMobileRow,
  selection,
  empty,
  pagination,
  className,
}: {
  items: T[]
  getKey: (item: T) => TId
  columns: DataTableColumn<T>[]
  renderMobileRow: (item: T, checkbox: ReactNode | null) => ReactNode
  selection?: DataTableSelection<T, TId>
  empty: ReactNode
  pagination?: {
    meta: PaginationMeta
    pageHref: (page: number) => string
    only?: string[]
    onNavigate?: () => void
  }
  className?: string
}) {
  const allKeys = items.map(getKey)
  const selectedCount = selection
    ? allKeys.filter((id) => selection.selectedIds.includes(id)).length
    : 0
  const allSelected =
    selection !== undefined && allKeys.length > 0 && selectedCount === allKeys.length
  const isIndeterminate =
    selection !== undefined && selectedCount > 0 && selectedCount < allKeys.length

  return (
    <div className={cn('flex flex-col', className)}>
      <section className="overflow-hidden rounded-3xl bg-card">
        {items.length === 0 ? (
          empty
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold text-muted-foreground">
                    {selection && (
                      <th className="w-12 py-3.5 pl-5">
                        <Checkbox
                          aria-label={selection.selectAllLabel ?? 'Pilih semua di halaman ini'}
                          isSelected={allSelected}
                          isIndeterminate={isIndeterminate}
                          onChange={(checked) => selection.onToggleAll(checked)}
                        />
                      </th>
                    )}
                    {columns.map((col, idx) => (
                      <th
                        key={col.key}
                        className={cn(
                          'py-3.5',
                          !selection && idx === 0 ? 'pl-6' : '',
                          idx === columns.length - 1 ? 'pr-6' : 'pr-4',
                          col.headerClassName
                        )}
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => {
                    const id = getKey(item)
                    return (
                      <tr key={String(id)} className="hover:bg-muted/40">
                        {selection && (
                          <td className="py-3.5 pl-5">
                            <Checkbox
                              aria-label={selection.getRowLabel(item)}
                              isSelected={selection.selectedIds.includes(id)}
                              onChange={(checked) => selection.onToggle(id, checked)}
                            />
                          </td>
                        )}
                        {columns.map((col, idx) => (
                          <td
                            key={col.key}
                            className={cn(
                              'py-3.5',
                              !selection && idx === 0 ? 'pl-6' : '',
                              idx === columns.length - 1 ? 'pr-6' : 'pr-4',
                              col.cellClassName
                            )}
                          >
                            {col.render(item)}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {items.map((item) => {
                const id = getKey(item)
                const checkbox = selection ? (
                  <div className="flex min-h-11 min-w-11 shrink-0 items-center justify-center">
                    <Checkbox
                      aria-label={selection.getRowLabel(item)}
                      isSelected={selection.selectedIds.includes(id)}
                      onChange={(checked) => selection.onToggle(id, checked)}
                    />
                  </div>
                ) : null
                return (
                  <li key={String(id)} className="px-4 py-3.5">
                    {renderMobileRow(item, checkbox)}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      {pagination && (
        <PaginationFooter
          meta={pagination.meta}
          pageHref={pagination.pageHref}
          only={pagination.only}
          onNavigate={pagination.onNavigate}
        />
      )}
    </div>
  )
}
