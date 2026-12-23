import { IconLock, IconUser } from '@tabler/icons-react'
import { urlFor } from '~/client'
import type { AccountNavigationItem, NavigationItem } from '~/lib/navigation/links'

export type OwnerSection =
  | 'ringkasan'
  | 'pesanan'
  | 'rekonsiliasi'
  | 'layanan'
  | 'pelanggan'
  | 'laporan'
  | 'aktivitas'
  | 'pengaturan'
  | 'profil'

export const OWNER_NAVIGATION: NavigationItem<Exclude<OwnerSection, 'profil'>>[] = [
  { key: 'ringkasan', label: 'Ringkasan', route: 'admin.home' },
  { key: 'pesanan', label: 'Pesanan', route: 'admin.orders.index' },
  { key: 'rekonsiliasi', label: 'Rekonsiliasi', route: 'admin.reconciliation.index' },
  { key: 'layanan', label: 'Layanan & Harga', route: 'admin.services.index' },
  { key: 'pelanggan', label: 'Pelanggan', route: 'admin.customers.index' },
  { key: 'laporan', label: 'Laporan', route: 'admin.reports.index' },
  { key: 'aktivitas', label: 'Aktivitas Staf', route: 'admin.activity.index' },
  { key: 'pengaturan', label: 'Pengaturan', route: 'admin.settings.index' },
]

export const OWNER_PROFILE_LINK: NavigationItem<'profil'> = {
  key: 'profil',
  label: 'Profil',
  route: 'admin.profile',
}

export type OwnerAccountSection = 'data-diri' | 'kata-sandi'

export function ownerAccountItems(): AccountNavigationItem<OwnerAccountSection>[] {
  return [
    {
      key: 'data-diri',
      label: 'Data diri',
      description: 'Nama dan nomor WhatsApp',
      href: urlFor('admin.profile.edit'),
      icon: IconUser,
    },
    {
      key: 'kata-sandi',
      label: 'Kata sandi',
      description: 'Ganti kata sandi akun',
      href: urlFor('admin.password.edit'),
      icon: IconLock,
    },
  ]
}

export function ownerProfileLink() {
  return { label: 'Profil', href: urlFor('admin.profile') }
}
