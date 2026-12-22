import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { ProfileDetailsCard } from '~/components/organisms/profile_forms'
import AccountLayout from '~/components/templates/account_layout'
import StaffLayout from '~/components/templates/staff_layout'
import { staffAccountItems, staffProfileLink } from '~/lib/navigation/staff_links'
import { usePreferredNavApp } from '~/lib/staff/map_app'

export default function StaffProfileEdit() {
  const [navApp] = usePreferredNavApp()

  return (
    <AccountLayout items={staffAccountItems(navApp)} active="data-diri" back={staffProfileLink()}>
      <Head title="Data Diri" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Data diri</h2>
      <ProfileDetailsCard area="staff" />
    </AccountLayout>
  )
}

StaffProfileEdit.layout = (page: ReactNode) => <StaffLayout active="profil">{page}</StaffLayout>
