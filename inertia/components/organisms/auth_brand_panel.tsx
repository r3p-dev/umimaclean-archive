import type { ComponentType, SVGProps } from 'react'
import { Link } from '@adonisjs/inertia/react'
import {
  IconClipboardCheck,
  IconReceipt,
  IconRoute,
  IconSearch,
  IconTruckDelivery,
  IconWashMachine,
} from '@tabler/icons-react'
import Logo from '~/components/atoms/logo'

type Benefit = { icon: ComponentType<SVGProps<SVGSVGElement>>; title: string; text: string }

export type AuthVariant = 'customer' | 'staff' | 'track'

const CONTENT: Record<AuthVariant, { headline: string; benefits: Benefit[] }> = {
  customer: {
    headline: 'Sepatu dan tas bersih tanpa keluar rumah.',
    benefits: [
      {
        icon: IconTruckDelivery,
        title: 'Jemput & antar gratis',
        text: 'Kota Bandung, Cimahi, dan sebagian Kab. Bandung.',
      },
      {
        icon: IconClipboardCheck,
        title: 'Tidak perlu memilih layanan',
        text: 'Tim kami memeriksa barang lalu menentukan layanan dan harga.',
      },
      {
        icon: IconReceipt,
        title: 'Riwayat & alamat tersimpan',
        text: 'Pesan lagi tanpa mengisi data dari awal.',
      },
    ],
  },
  staff: {
    headline: 'Aplikasi staf dan dasbor owner.',
    benefits: [
      {
        icon: IconRoute,
        title: 'Jemput & antar',
        text: 'Antrean tugas, rute, dan foto bukti di satu tempat.',
      },
      {
        icon: IconWashMachine,
        title: 'Proses di workshop',
        text: 'Periksa barang, tentukan layanan, pantau pencucian.',
      },
      {
        icon: IconReceipt,
        title: 'Ringkasan bisnis',
        text: 'Owner memantau pesanan, omzet, dan aktivitas staf.',
      },
    ],
  },
  track: {
    headline: 'Pantau cucian kamu tanpa harus masuk.',
    benefits: [
      {
        icon: IconTruckDelivery,
        title: 'Status terkini',
        text: 'Dari diterima, dicuci, sampai siap diambil.',
      },
      {
        icon: IconSearch,
        title: 'Rincian & tagihan',
        text: 'Layanan, harga, dan pembayaran per barang.',
      },
      {
        icon: IconReceipt,
        title: 'Foto bukti',
        text: 'Foto barang saat diterima dan saat selesai.',
      },
    ],
  },
}

export default function AuthBrandPanel({ variant }: { variant: AuthVariant }) {
  const content = CONTENT[variant]

  return (
    // basis-[48%] matches the approved desktop split; min-h fills the viewport minus lg:p-3.
    <aside className="sticky top-3 hidden min-h-[calc(100dvh-1.5rem)] basis-[48%] shrink-0 flex-col justify-between gap-10 self-start rounded-4xl bg-sidebar px-14 py-12 text-sidebar-foreground lg:flex">
      <Link
        route="home"
        className="self-start rounded-sm text-sidebar-accent-foreground outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring focus-visible:ring-offset-4 focus-visible:ring-offset-sidebar"
      >
        <Logo className="h-9" />
      </Link>
      <div className="flex max-w-lg flex-col gap-8">
        <p className="text-4xl leading-none font-bold tracking-tight text-sidebar-accent-foreground xl:text-5xl">
          {content.headline}
        </p>
        <ul className="flex flex-col gap-5">
          {content.benefits.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sidebar-accent-foreground"
              >
                <Icon className="size-5" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-semibold text-sidebar-accent-foreground">
                  {title}
                </span>
                <span className="text-sm text-sidebar-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <span className="text-xs text-sidebar-foreground/80">Bandung Raya · jemput & antar</span>
    </aside>
  )
}
