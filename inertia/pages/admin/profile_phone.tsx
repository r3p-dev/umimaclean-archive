import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { PhoneChangeCard } from '~/components/organisms/profile_forms'
import AccountLayout from '~/components/templates/account_layout'
import OwnerLayout from '~/components/templates/owner_layout'
import { ownerAccountItems, ownerProfileLink } from '~/lib/navigation/owner_links'

export default function OwnerProfilePhone() {
  return (
    <AccountLayout items={ownerAccountItems()} active="data-diri" back={ownerProfileLink()}>
      <Head title="Ganti Nomor WhatsApp" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Ganti nomor WhatsApp</h2>
      <PhoneChangeCard area="admin" />
    </AccountLayout>
  )
}

OwnerProfilePhone.layout = (page: ReactNode) => (
  <OwnerLayout active="profil" title="Profil">
    {page}
  </OwnerLayout>
)
