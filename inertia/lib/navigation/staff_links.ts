import { IconLock, IconNavigation, IconUser } from '@tabler/icons-react'
import { urlFor } from '~/client'
import type { AccountNavigationItem, NavigationItem } from '~/lib/navigation/links'
import { NAV_APP_LABEL, type NavApp } from '~/lib/staff/map_app'

export type StaffSection =
  'beranda' | 'jemput' | 'proses' | 'antar' | 'transaksi' | 'riwayat' | 'profil'

export const STAFF_NAVIGATION: NavigationItem<StaffSection>[] = [
  { key: 'beranda', label: 'Beranda', route: 'staff.home' },
  { key: 'jemput', label: 'Jemput', route: 'staff.pickup.index' },
  { key: 'proses', label: 'Proses', route: 'staff.process.index' },
  { key: 'antar', label: 'Antar', route: 'staff.delivery.index' },
  { key: 'transaksi', label: 'Transaksi baru', route: 'staff.walkin.create' },
  { key: 'riwayat', label: 'Riwayat', route: 'staff.history' },
  { key: 'profil', label: 'Profil', route: 'staff.profile' },
]

export type StaffAccountSection = 'data-diri' | 'kata-sandi' | 'peta'

// "Aplikasi peta" is the Profil page with `?bagian=peta`, like the customer's Bantuan (D150, D153).
export function staffAccountItems(navApp: NavApp): AccountNavigationItem<StaffAccountSection>[] {
  return [
    {
      key: 'data-diri',
      label: 'Data diri',
      description: 'Nama dan nomor WhatsApp',
      href: urlFor('staff.profile.edit'),
      icon: IconUser,
    },
    {
      key: 'kata-sandi',
      label: 'Kata sandi',
      description: 'Ganti kata sandi akun',
      href: urlFor('staff.password.edit'),
      icon: IconLock,
    },
    {
      key: 'peta',
      label: 'Aplikasi peta',
      description: NAV_APP_LABEL[navApp],
      href: urlFor('staff.profile', {}, { qs: { bagian: 'peta' } }),
      icon: IconNavigation,
    },
  ]
}

export function staffProfileLink() {
  return { label: 'Profil', href: urlFor('staff.profile') }
}
