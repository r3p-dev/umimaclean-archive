import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { PasswordForm } from '~/components/organisms/account_security'
import AccountLayout from '~/components/templates/account_layout'
import StaffLayout from '~/components/templates/staff_layout'
import { staffAccountItems, staffProfileLink } from '~/lib/navigation/staff_links'
import { usePreferredNavApp } from '~/lib/staff/map_app'

export default function StaffProfilePassword() {
  const [navApp] = usePreferredNavApp()

  return (
    <AccountLayout items={staffAccountItems(navApp)} active="kata-sandi" back={staffProfileLink()}>
      <Head title="Kata Sandi" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Kata sandi</h2>
      <PasswordForm />
    </AccountLayout>
  )
}

StaffProfilePassword.layout = (page: ReactNode) => <StaffLayout active="profil">{page}</StaffLayout>
