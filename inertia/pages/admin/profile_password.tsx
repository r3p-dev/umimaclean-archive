import type { ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import { PasswordForm } from '~/components/organisms/account_security'
import AccountLayout from '~/components/templates/account_layout'
import OwnerLayout from '~/components/templates/owner_layout'
import { ownerAccountItems, ownerProfileLink } from '~/lib/navigation/owner_links'

export default function OwnerProfilePassword() {
  return (
    <AccountLayout items={ownerAccountItems()} active="kata-sandi" back={ownerProfileLink()}>
      <Head title="Kata Sandi" />
      <h2 className="text-2xl leading-tight font-bold tracking-tight">Kata sandi</h2>
      <PasswordForm />
    </AccountLayout>
  )
}

OwnerProfilePassword.layout = (page: ReactNode) => (
  <OwnerLayout active="profil" title="Profil">
    {page}
  </OwnerLayout>
)
