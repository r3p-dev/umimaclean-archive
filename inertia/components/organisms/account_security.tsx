import { Form } from '@adonisjs/inertia/react'
import CsrfField from '~/components/atoms/csrf_field'
import PasswordInput from '~/components/molecules/password_input'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'

export function PasswordForm() {
  return (
    <Card>
      <Form
        route="account_security.update_password"
        options={{ preserveScroll: true }}
        resetOnSuccess
      >
        {({ errors, processing }) => (
          <CardContent className="gap-4">
            <CsrfField />
            <PasswordInput
              id="currentPassword"
              label="Kata sandi saat ini"
              autoComplete="current-password"
              error={errors.currentPassword}
              required
            />
            <PasswordInput
              id="password"
              label="Kata sandi baru"
              autoComplete="new-password"
              description="Minimal 8 karakter."
              error={errors.password}
              required
            />
            <PasswordInput
              id="passwordConfirmation"
              label="Ulangi kata sandi baru"
              autoComplete="new-password"
              error={errors.passwordConfirmation}
              required
            />
            <Button
              type="submit"
              isDisabled={processing}
              className="h-12 self-start px-6 font-semibold"
            >
              {processing ? 'Menyimpan…' : 'Ubah kata sandi'}
            </Button>
          </CardContent>
        )}
      </Form>
    </Card>
  )
}
