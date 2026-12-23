import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { DbRememberMeTokensProvider } from '@adonisjs/auth/session'
import { Role, STAFF_ROLES } from '#enums/role_enum'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export function initialsFromName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)

  if (parts.length > 1) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }

  return parts[0]?.slice(0, 2).toUpperCase() ?? ''
}

export default class User extends compose(
  UserSchema,
  withAuthFinder(hash, { uids: ['phone'], passwordColumnName: 'password' })
) {
  static rememberMeTokens = DbRememberMeTokensProvider.forModel(User)

  isCustomer() {
    return this.role === Role.CUSTOMER
  }

  isStaff() {
    return this.role === Role.STAFF
  }

  isAdmin() {
    return this.role === Role.ADMIN
  }

  canAccessStaff() {
    return (STAFF_ROLES as readonly Role[]).includes(this.role)
  }

  canAccessAdmin() {
    return this.role === Role.ADMIN
  }

  // Walk-in accounts start as inactive customers until they register (GUEST-7, D132).
  isRegistered() {
    return this.role === Role.CUSTOMER ? this.isActive : true
  }

  // Inactive walk-in customers count as unregistered so they can register or be merged (GUEST-10, CUST-13, D132).
  static async isPhoneTaken(
    phone: string,
    options?: { exceptUserId?: number; client?: TransactionClientContract }
  ): Promise<boolean> {
    const query = this.query({ client: options?.client })
      .where('phone', phone)
      .where((builder) => {
        builder.whereNot('role', Role.CUSTOMER).orWhere('is_active', true)
      })
    if (options?.exceptUserId) {
      query.whereNot('id', options.exceptUserId)
    }
    const existing = await query.first()
    return existing !== null
  }

  initials() {
    return initialsFromName(this.fullName)
  }
}
