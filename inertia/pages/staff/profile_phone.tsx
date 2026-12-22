import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { urlFor } from '~/client'
import { PhoneChangeCard } from '~/components/organisms/profile_forms'
import AccountLayout from '~/components/templates/account_layout'
import StaffLayout from '~/components/templates/staff_layout'
import { staffAccountItems } from '~/lib/navigation/staff_links'
import { usePreferredNavApp } from '~/lib/staff/map_app'

// Opened from "Ganti" in Data diri, so that section stays current (D151).
export default function StaffProfilePhone() {
  const [navApp] = usePreferredNavApp()

  return (
    <AccountLayout
      items={staffAccountItems(navApp)}
      active="data-diri"
      back={{ label: 'Data diri', href: urlFor('staff.profile.edit') }}
    >
      <Head title="Ganti Nomor WhatsApp" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Ganti nomor WhatsApp</h2>
      <PhoneChangeCard area="staff" />
    </AccountLayout>
  )
}

StaffProfilePhone.layout = (page: ReactNode) => <StaffLayout active="profil">{page}</StaffLayout>
