import type { ReactNode } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { Head, router } from '@inertiajs/react'
import { IconDownload, IconHistoryToggle } from '@tabler/icons-react'
import { cn } from 'cn'
import type { ActivityLogPage } from '#services/owner_report_service'
import { urlFor } from '~/client'
import OwnerLayout from '~/components/templates/owner_layout'
import { buttonVariants } from '~/components/ui/button'

type Props = {
  logs: ActivityLogPage
  categories: Array<{ value: string; label: string }>
  filters: { category: string }
}

export default function AdminActivityPage({ logs, categories, filters }: Props) {
  const baseUrl = urlFor('admin.activity.index')

  function applyCategory(category: string) {
    router.get(baseUrl, category ? { category } : {}, { preserveState: true, preserveScroll: true })
  }

  function pageHref(targetPage: number): string {
    const params = new URLSearchParams()
    if (filters.category) {
      params.set('category', filters.category)
    }
    if (targetPage > 1) {
      params.set('page', String(targetPage))
    }
    const query = params.toString()
    return query ? `${baseUrl}?${query}` : baseUrl
  }

  return (
    <>
      <Head title="Aktivitas Staf" />

      <div className="flex flex-col gap-5">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
              Aktivitas Staf
            </h1>
            <p className="text-sm text-muted-foreground">Semua tindakan staf dan owner</p>
          </div>
          <a
            href={urlFor(
              'admin.exports.activity',
              {},
              { qs: { category: filters.category || undefined } }
            )}
            className={cn(buttonVariants({ variant: 'outline' }), 'hidden shrink-0 md:inline-flex')}
          >
            <IconDownload aria-hidden="true" className="mr-1.5 size-4" />
            Ekspor Excel
          </a>
        </header>

        <nav
          aria-label="Filter kategori aktivitas"
          className="scrollbar-none flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            aria-pressed={filters.category === ''}
            onClick={() => applyCategory('')}
            className={cn(
              'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              filters.category === ''
                ? 'border-foreground bg-foreground text-background'
                : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
            )}
          >
            Semua
          </button>
          {categories.map((cat) => {
            const isActive = filters.category === cat.value
            return (
              <button
                key={cat.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => applyCategory(cat.value)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-foreground/15 bg-card text-foreground hover:bg-muted'
                )}
              >
                {cat.label}
              </button>
            )
          })}
        </nav>

        <section className="overflow-hidden rounded-3xl bg-card">
          {logs.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <IconHistoryToggle aria-hidden="true" className="size-6" />
              </div>
              <p className="font-semibold">Belum ada catatan aktivitas</p>
              <p className="text-sm text-muted-foreground">
                Tidak ada aktivitas pada kategori yang dipilih.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {logs.items.map((item) => (
                <li key={item.id} className="flex items-start gap-3.5 px-4 py-4 sm:px-6">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary"
                  >
                    {item.actorInitials}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-sm leading-snug text-foreground">
                      <strong className="font-bold">{item.actorName}</strong> {item.description}
                    </p>
                    {(item.orderNumber || item.isSensitive) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {item.orderId && item.orderNumber && (
                          <Link
                            route="admin.orders.show"
                            routeParams={{ id: item.orderId }}
                            className="font-mono text-xs font-medium text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                          >
                            {item.orderNumber}
                          </Link>
                        )}
                        {item.isSensitive && (
                          <span className="inline-flex items-center rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                            Sensitif
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <time
                    dateTime={item.createdAtIso}
                    className="shrink-0 text-xs text-muted-foreground tabular-nums"
                  >
                    {item.shortTimeLabel}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>

        {logs.meta.lastPage > 1 && (
          <nav
            aria-label="Navigasi halaman aktivitas"
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-muted-foreground">
              Halaman {logs.meta.currentPage} dari {logs.meta.lastPage} ({logs.meta.total} catatan)
            </p>
            <div className="flex items-center gap-2">
              {logs.meta.currentPage > 1 ? (
                <Link
                  href={pageHref(logs.meta.currentPage - 1)}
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
              {logs.meta.currentPage < logs.meta.lastPage ? (
                <Link
                  href={pageHref(logs.meta.currentPage + 1)}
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
          </nav>
        )}
      </div>
    </>
  )
}

AdminActivityPage.layout = (page: ReactNode) => (
  <OwnerLayout active="aktivitas" title="Aktivitas Staf">
    {page}
  </OwnerLayout>
)
