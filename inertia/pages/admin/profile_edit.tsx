import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { ProfileDetailsCard } from '~/components/organisms/profile_forms'
import AccountLayout from '~/components/templates/account_layout'
import OwnerLayout from '~/components/templates/owner_layout'
import { ownerAccountItems, ownerProfileLink } from '~/lib/navigation/owner_links'

export default function OwnerProfileEdit() {
  return (
    <AccountLayout items={ownerAccountItems()} active="data-diri" back={ownerProfileLink()}>
      <Head title="Data Diri" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Data diri</h2>
      <ProfileDetailsCard area="admin" />
    </AccountLayout>
  )
}

OwnerProfileEdit.layout = (page: ReactNode) => (
  <OwnerLayout active="profil" title="Profil">
    {page}
  </OwnerLayout>
)
