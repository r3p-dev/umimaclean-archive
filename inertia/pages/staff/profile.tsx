import type { ReactNode } from 'react'
import { Head, usePage } from '@inertiajs/react'
import { cn } from 'cn'
import { ProfileDetailsCard } from '~/components/organisms/profile_forms'
import AccountLayout from '~/components/templates/account_layout'
import StaffLayout from '~/components/templates/staff_layout'
import { staffAccountItems, staffProfileLink } from '~/lib/navigation/staff_links'
import { NAV_APP_LABEL, usePreferredNavApp, type NavApp } from '~/lib/staff/map_app'

// STAFF-7: the app "Buka di …" opens on an active trip, remembered on this device and saved on choice.
function MapApp() {
  const [navApp, setNavApp] = usePreferredNavApp()

  return (
    <>
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Aplikasi peta</h2>
      <div className="flex flex-col gap-4 rounded-3xl bg-card p-6">
        <p id="map-app-hint" className="text-sm text-muted-foreground">
          Dipakai tombol &ldquo;Buka di …&rdquo; di tugas jemput dan antar. Pilihan disimpan di
          perangkat ini.
        </p>
        <div
          role="radiogroup"
          aria-label="Aplikasi peta"
          aria-describedby="map-app-hint"
          className="flex flex-col gap-2"
        >
          {(Object.keys(NAV_APP_LABEL) as NavApp[]).map((app) => {
            const isChosen = app === navApp
            return (
              <button
                key={app}
                type="button"
                role="radio"
                aria-checked={isChosen}
                onClick={() => setNavApp(app)}
                className={cn(
                  'flex min-h-13 cursor-pointer items-center gap-3 rounded-full border px-4 text-left text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isChosen
                    ? 'border-primary bg-accent font-semibold text-accent-foreground'
                    : 'border-foreground/15 font-medium hover:bg-muted'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-4.5 shrink-0 rounded-full bg-card',
                    isChosen ? 'border-6 border-primary' : 'border-2 border-muted-foreground'
                  )}
                />
                {NAV_APP_LABEL[app]}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

// STAFF-16: the account panel, with "Data diri" beside it on wide screens; "Aplikasi peta" is this
// page with `?bagian=peta` (D153).
export default function StaffProfile() {
  const isMapApp = new URLSearchParams(usePage().url.split('?')[1]).get('bagian') === 'peta'
  const [navApp] = usePreferredNavApp()

  return (
    <AccountLayout
      items={staffAccountItems(navApp)}
      active={isMapApp ? 'peta' : 'data-diri'}
      back={isMapApp ? staffProfileLink() : undefined}
    >
      <Head title={isMapApp ? 'Aplikasi Peta' : 'Profil'} />
      {isMapApp ? (
        <MapApp />
      ) : (
        <>
          <h2 className="text-2xl leading-tight font-bold tracking-tight">Data diri</h2>
          <ProfileDetailsCard area="staff" />
        </>
      )}
    </AccountLayout>
  )
}

StaffProfile.layout = (page: ReactNode) => <StaffLayout active="profil">{page}</StaffLayout>
