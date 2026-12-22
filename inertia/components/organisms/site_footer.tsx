import type { ComponentType, ReactNode, SVGProps } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { usePage } from '@inertiajs/react'
import { IconBrandInstagram, IconBrandWhatsapp, IconClock, IconMapPin } from '@tabler/icons-react'
import Logo from '~/components/atoms/logo'
import { formatPhoneDisplay } from '~/lib/phone'

const LINK =
  'inline-flex min-h-11 items-center text-sm text-foreground/80 hover:text-foreground hover:underline'

const SOCIAL_LINKS = {
  mapsUrl: 'https://maps.app.goo.gl/uRvrkrqYF3Eu8UXS6',
  instagram: '@umima.clean',
  instagramUrl: 'https://www.instagram.com/umima.clean',
}

function FooterColumn({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <nav aria-labelledby={id} className="flex flex-col gap-1">
      <h2 id={id} className="text-sm font-semibold text-foreground">
        {title}
      </h2>
      <ul className="flex flex-col">{children}</ul>
    </nav>
  )
}

function ContactLine({
  icon: Icon,
  label,
  href,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  label: string
  href?: string
  children: ReactNode
}) {
  const content = (
    <>
      <Icon aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
      <span className="sr-only">{label}: </span>
      {children}
    </>
  )

  return (
    <li>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2.5 text-sm text-foreground/80 hover:text-foreground hover:underline"
        >
          {content}
        </a>
      ) : (
        <span className="inline-flex min-h-11 items-center gap-2.5 text-sm text-foreground/80">
          {content}
        </span>
      )}
    </li>
  )
}

export default function SiteFooter() {
  const { store, openingHours } = usePage().props
  const storeInfo = store ?? {
    name: 'Umima Clean',
    whatsapp: '6285157900974',
    address: 'Jl. Margacinta No. 132, Margasari, Buahbatu, Kota Bandung 40286',
  }

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 pt-10 pb-8 sm:grid-cols-4 lg:grid-cols-12 lg:gap-x-8">
          <div className="col-span-2 flex flex-col items-start gap-4 sm:col-span-4 lg:col-span-5">
            <Link route="home" className="rounded-sm">
              <Logo />
            </Link>
            <ul className="flex flex-col">
              <ContactLine
                icon={IconMapPin}
                label="Alamat di Google Maps"
                href={SOCIAL_LINKS.mapsUrl}
              >
                {storeInfo.address}
              </ContactLine>
              <ContactLine
                icon={IconBrandWhatsapp}
                label="WhatsApp"
                href={`https://wa.me/${storeInfo.whatsapp}`}
              >
                {formatPhoneDisplay(storeInfo.whatsapp)}
              </ContactLine>
              <ContactLine
                icon={IconBrandInstagram}
                label="Instagram"
                href={SOCIAL_LINKS.instagramUrl}
              >
                {SOCIAL_LINKS.instagram}
              </ContactLine>
            </ul>
          </div>

          <div className="col-span-2 flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <IconClock aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
              Jam buka
            </h2>
            {/* Hours sit right after the day label instead of stretching to the right edge. */}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-background px-4 py-3.5 text-sm">
              {openingHours?.weekly.map((row) => (
                <div key={row.days} className="contents">
                  <dt className="text-foreground/80">{row.days}</dt>
                  <dd className="font-semibold text-foreground tabular-nums">{row.hours}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-2">
            <FooterColumn id="footer-akun" title="Akun">
              <li>
                <Link route="register.create" className={LINK}>
                  Daftar
                </Link>
              </li>
              <li>
                <Link route="session.create" className={LINK}>
                  Masuk
                </Link>
              </li>
              <li>
                <Link route="guest.track" className={LINK}>
                  Lacak pesanan
                </Link>
              </li>
              <li>
                <Link route="session.createStaff" className={LINK}>
                  Masuk tim Umima
                </Link>
              </li>
            </FooterColumn>
          </div>

          <div className="lg:col-span-2">
            <FooterColumn id="footer-info" title="Info">
              <li>
                <Link route="legal.terms" className={LINK}>
                  Syarat layanan
                </Link>
              </li>
              <li>
                <Link route="legal.privacy" className={LINK}>
                  Kebijakan privasi
                </Link>
              </li>
            </FooterColumn>
          </div>
        </div>
        <div className="flex flex-col items-center gap-1 border-t border-border py-5 text-center text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Umima Clean · Bandung Raya</p>
          <p>
            Dibuat oleh{' '}
            <a
              href="https://r3p.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center underline hover:text-foreground"
            >
              r3p.dev
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
