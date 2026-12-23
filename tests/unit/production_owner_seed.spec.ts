import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import testUtils from '@adonisjs/core/services/test_utils'
import { Secret } from '@adonisjs/core/helpers'
import env from '#start/env'
import User from '#models/user'
import { Role } from '#enums/role_enum'
import { formatPhone } from '#helpers/phone'
import UserSeeder from '#database/seeders/user_seeder'

async function captureOutput(fn: () => Promise<void>) {
  let stdout = ''
  let stderr = ''
  const originalStdoutWrite = process.stdout.write.bind(process.stdout)
  const originalStderrWrite = process.stderr.write.bind(process.stderr)
  const originalConsoleLog = console.log
  const originalConsoleError = console.error

  process.stdout.write = ((chunk: string | Uint8Array) => {
    stdout += String(chunk)
    return true
  }) as typeof process.stdout.write
  process.stderr.write = ((chunk: string | Uint8Array) => {
    stderr += String(chunk)
    return true
  }) as typeof process.stderr.write
  console.log = (...args: unknown[]) => {
    stdout += args.map(String).join(' ') + '\n'
  }
  console.error = (...args: unknown[]) => {
    stderr += args.map(String).join(' ') + '\n'
  }

  let error: unknown
  try {
    await fn()
  } catch (caught) {
    error = caught
  } finally {
    process.stdout.write = originalStdoutWrite
    process.stderr.write = originalStderrWrite
    console.log = originalConsoleLog
    console.error = originalConsoleError
  }

  return { stdout, stderr, error }
}

function setProductionEnv(adminPhone: string | undefined, initialPassword: string | undefined) {
  env.set('NODE_ENV', 'production')
  const mutableEnv = env as { set(key: string, value: unknown): void }
  if (adminPhone === undefined) {
    mutableEnv.set('ADMIN_PHONE', undefined)
    delete process.env.ADMIN_PHONE
  } else {
    mutableEnv.set('ADMIN_PHONE', adminPhone)
  }
  if (initialPassword === undefined) {
    // env.set writes process.env[key] = undefined, which Node stores as the string "undefined".
    mutableEnv.set('ADMIN_INITIAL_PASSWORD', undefined)
    delete process.env.ADMIN_INITIAL_PASSWORD
  } else {
    mutableEnv.set('ADMIN_INITIAL_PASSWORD', new Secret(initialPassword))
  }
}

test.group('Production owner seed (D160, updates D145)', (group) => {
  const nodeEnvBefore = env.get('NODE_ENV')
  const adminPhoneBefore = env.get('ADMIN_PHONE')
  const initialPasswordBefore = env.get('ADMIN_INITIAL_PASSWORD')

  group.each.setup(async () => {
    const rollback = await testUtils.db().wrapInGlobalTransaction()
    // Earlier tests can leave a seeded owner committed; clear inside the transaction so every
    // scenario starts from a known empty users table without leaking outside this test.
    await db.from('users').delete()
    return rollback
  })
  group.each.teardown(() => {
    env.set('NODE_ENV', nodeEnvBefore)
    const mutableEnv = env as { set(key: string, value: unknown): void }
    if (adminPhoneBefore === undefined) {
      mutableEnv.set('ADMIN_PHONE', undefined)
      delete process.env.ADMIN_PHONE
    } else {
      mutableEnv.set('ADMIN_PHONE', adminPhoneBefore)
    }
    if (initialPasswordBefore === undefined) {
      mutableEnv.set('ADMIN_INITIAL_PASSWORD', undefined)
      delete process.env.ADMIN_INITIAL_PASSWORD
    } else {
      mutableEnv.set('ADMIN_INITIAL_PASSWORD', initialPasswordBefore)
    }
  })

  test('creates the owner with ADMIN_INITIAL_PASSWORD and prints no password', async ({
    assert,
  }) => {
    const initialPassword = 'Sup3rSecretInitialPass!'
    setProductionEnv('081277771234', initialPassword)

    const { stdout, stderr, error } = await captureOutput(async () => {
      await new UserSeeder(db.connection()).run()
    })

    assert.isUndefined(error)
    const owner = await User.query().where('role', Role.ADMIN).firstOrFail()
    assert.equal(owner.phone, '6281277771234')
    assert.isTrue(await hash.verify(owner.password, initialPassword))
    assert.include(stdout, `Akun pemilik dibuat: ${formatPhone(owner.phone)} -> /staf/masuk`)
    assert.notInclude(stdout, initialPassword)
    assert.notInclude(stderr, initialPassword)
  })

  test('fails without ADMIN_INITIAL_PASSWORD when no owner exists', async ({ assert }) => {
    setProductionEnv('081277771234', undefined)

    const { stdout, stderr, error } = await captureOutput(async () => {
      await new UserSeeder(db.connection()).run()
    })

    assert.instanceOf(error, Error)
    assert.include((error as Error).message, 'ADMIN_INITIAL_PASSWORD')
    assert.isNull(await User.findBy('role', Role.ADMIN))
    assert.equal(stdout, '')
    assert.equal(stderr, '')
  })

  test('refuses a weak ADMIN_INITIAL_PASSWORD without echoing the value or length', async ({
    assert,
  }) => {
    const weakPassword = 'short!'
    setProductionEnv('081277771234', weakPassword)

    const { stdout, stderr, error } = await captureOutput(async () => {
      await new UserSeeder(db.connection()).run()
    })

    assert.instanceOf(error, Error)
    const message = (error as Error).message
    assert.include(message, 'ADMIN_INITIAL_PASSWORD')
    assert.notInclude(message, weakPassword)
    assert.notInclude(message, String(weakPassword.length))
    assert.notInclude(stdout, weakPassword)
    assert.notInclude(stderr, weakPassword)
    assert.isNull(await User.findBy('role', Role.ADMIN))
  })

  test('is a no-op when the owner already exists even if ADMIN_INITIAL_PASSWORD is set', async ({
    assert,
  }) => {
    const originalPassword = 'OriginalOwnerPassword1!'
    const newEnvPassword = 'ShouldNotOverwrite2!'
    await User.create({
      fullName: 'Pemilik',
      phone: '6281277771234',
      password: originalPassword,
      role: Role.ADMIN,
      isActive: true,
    })

    setProductionEnv('081277771234', newEnvPassword)

    const { stdout, stderr, error } = await captureOutput(async () => {
      await new UserSeeder(db.connection()).run()
    })

    assert.isUndefined(error)
    const owner = await User.query().where('role', Role.ADMIN).firstOrFail()
    assert.isTrue(await hash.verify(owner.password, originalPassword))
    assert.isFalse(await hash.verify(owner.password, newEnvPassword))
    assert.notInclude(stdout, newEnvPassword)
    assert.notInclude(stderr, newEnvPassword)
    assert.notInclude(stdout, originalPassword)
    assert.notInclude(stderr, originalPassword)
  })

  test('is a no-op when the owner already exists and ADMIN_INITIAL_PASSWORD is missing', async ({
    assert,
  }) => {
    const originalPassword = 'OriginalOwnerPassword1!'
    await User.create({
      fullName: 'Pemilik',
      phone: '6281277771234',
      password: originalPassword,
      role: Role.ADMIN,
      isActive: true,
    })

    setProductionEnv('081277771234', undefined)

    const { stdout, stderr, error } = await captureOutput(async () => {
      await new UserSeeder(db.connection()).run()
    })

    assert.isUndefined(error)
    const owner = await User.query().where('role', Role.ADMIN).firstOrFail()
    assert.isTrue(await hash.verify(owner.password, originalPassword))
    assert.notInclude(stdout, originalPassword)
    assert.notInclude(stderr, originalPassword)
  })
})
