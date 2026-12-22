import { randomBytes } from 'node:crypto'
import vine from '@vinejs/vine'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import User from '#models/user'
import { Role } from '#enums/role_enum'
import env from '#start/env'
import { formatPhone, normalizePhone } from '#helpers/phone'
import { passwordRule } from '#validators/rules'

const DEMO_PASSWORD = 'password123'

// The one list the seeder creates and the demo banner prints, so they can't disagree.
export function demoAccounts() {
  return [
    {
      label: 'Pemilik (Owner)',
      fullName: 'Budi Santoso',
      phone: normalizePhone(env.get('ADMIN_PHONE') || '081298765432'),
      role: Role.ADMIN,
      isActive: true,
    },
    {
      label: 'Staf 1',
      fullName: 'Siti Rahmawati',
      phone: normalizePhone('081312345678'),
      role: Role.STAFF,
      isActive: true,
    },
    {
      label: 'Pelanggan (semua status)',
      fullName: 'Rina Wulandari',
      phone: normalizePhone('082111223344'),
      role: Role.CUSTOMER,
      isActive: true,
    },
    {
      label: 'Pelanggan baru',
      fullName: 'Dimas Prasetyo',
      phone: normalizePhone('085299887766'),
      role: Role.CUSTOMER,
      isActive: true,
    },
    {
      label: 'Staf nonaktif',
      fullName: 'Eko Wahyudi',
      phone: normalizePhone('087812345670'),
      role: Role.STAFF,
      isActive: false,
    },
    {
      label: 'Walk-in',
      fullName: 'Tamu Walk-in',
      phone: normalizePhone('081234567890'),
      role: Role.CUSTOMER,
      isActive: false,
      isUnregisteredWalkIn: true,
    },
  ]
}

export function demoAccountsBanner() {
  const lines = demoAccounts().map((account) => {
    if ('isUnregisteredWalkIn' in account && account.isUnregisteredWalkIn) {
      return `${account.label.padEnd(24)}: ${formatPhone(account.phone)} (belum daftar)`
    }
    const signInPage = account.role === Role.CUSTOMER ? '/masuk' : '/staf/masuk'
    const access = account.isActive ? `-> ${signInPage}` : '(dinonaktifkan)'
    return `${account.label.padEnd(24)}: ${formatPhone(account.phone)} / ${DEMO_PASSWORD} ${access}`
  })

  return [
    '',
    '='.repeat(64),
    'Akun Demo Umima Clean:',
    '-'.repeat(64),
    ...lines,
    '='.repeat(64),
  ].join('\n')
}

const initialPasswordValidator = vine.create({
  password: passwordRule(),
})

// Production: only the owner, from ADMIN_INITIAL_PASSWORD without printing any password; the
// owner changes it after the first sign-in and adds the staff in the settings (D160, updates D145).
async function createOwnerAccount() {
  if (await User.findBy('role', Role.ADMIN)) {
    console.log('Akun pemilik sudah ada; tidak diubah.')
    return
  }

  const adminPhone = env.get('ADMIN_PHONE')
  if (!adminPhone) {
    throw new Error('Variabel lingkungan ADMIN_PHONE wajib disetel di lingkungan produksi.')
  }
  const password = env.get('ADMIN_INITIAL_PASSWORD')?.release()
  if (!password) {
    throw new Error(
      'Variabel lingkungan ADMIN_INITIAL_PASSWORD wajib disetel di lingkungan produksi untuk seed pertama.'
    )
  }
  try {
    await initialPasswordValidator.validate({ password })
  } catch {
    throw new Error('ADMIN_INITIAL_PASSWORD tidak memenuhi aturan kata sandi (8–32 karakter).')
  }

  const phone = normalizePhone(adminPhone)
  await User.create({ fullName: 'Pemilik', phone, password, role: Role.ADMIN, isActive: true })
  console.log(
    `Akun pemilik dibuat: ${formatPhone(phone)} -> /staf/masuk (ganti kata sandi setelah masuk)`
  )
}

export default class extends BaseSeeder {
  override async run() {
    if (env.get('NODE_ENV') === 'production') {
      await createOwnerAccount()
      return
    }

    for (const account of demoAccounts()) {
      await User.updateOrCreate(
        { phone: account.phone },
        {
          fullName: account.fullName,
          password:
            'isUnregisteredWalkIn' in account && account.isUnregisteredWalkIn
              ? randomBytes(32).toString('base64url')
              : DEMO_PASSWORD,
          role: account.role,
          isActive: account.isActive,
        }
      )
    }
  }
}
