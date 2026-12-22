import { Env } from '@adonisjs/core/env'

const env = await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  TRUSTED_PROXIES: Env.schema.string.optional(),

  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  DB_HOST: Env.schema.string({ format: 'host' }),
  DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string(),

  ADMIN_PHONE: Env.schema.string.optional(),
  ADMIN_INITIAL_PASSWORD: Env.schema.secret.optional(),
  WHATSAPP_ENABLED: Env.schema.boolean.optional(),
  WHATSAPP_ALLOWED_PHONES: Env.schema.string.optional(),
  FONNTE_TOKEN: Env.schema.string.optional(),

  LIMITER_STORE: Env.schema.enum.optional(['database', 'memory'] as const),

  TURNSTILE_SITE_KEY: Env.schema.string.optional(),
  TURNSTILE_SECRET_KEY: Env.schema.string.optional(),
  TURNSTILE_ENABLED: Env.schema.boolean.optional(),

  MAP_TILES_FILE: Env.schema.string.optional(),

  UPLOAD_DIR: Env.schema.string.optional(),
  OSRM_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  OSRM_TIMEOUT_MS: Env.schema.number.optional(),

  BELIBAYAR_API_KEY: Env.schema.string.optional(),
  BELIBAYAR_SECRET: Env.schema.string.optional(),
  BELIBAYAR_WEBHOOK_SECRET: Env.schema.string.optional(),
  BELIBAYAR_SANDBOX: Env.schema.boolean.optional(),
})

type EnvValues = Pick<typeof env, 'get'>

// Production refuses to start half-configured: a feature that is switched on must have its keys,
// so a missing secret fails at deploy time instead of in front of a customer (rule 7, D139).
export function productionEnvProblems(values: EnvValues): string[] {
  if (values.get('NODE_ENV') !== 'production') return []

  const problems: string[] = []
  if (values.get('SESSION_DRIVER') !== 'database') {
    problems.push('SESSION_DRIVER must be database')
  }
  if (values.get('LIMITER_STORE', 'database') !== 'database') {
    problems.push('LIMITER_STORE must be database')
  }
  if (
    values.get('TURNSTILE_ENABLED', true) !== false &&
    (!values.get('TURNSTILE_SITE_KEY') || !values.get('TURNSTILE_SECRET_KEY'))
  ) {
    problems.push('TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY are required while Turnstile is on')
  }
  if (values.get('WHATSAPP_ENABLED', true) !== false && !values.get('FONNTE_TOKEN')) {
    problems.push('FONNTE_TOKEN is required while WHATSAPP_ENABLED is not false')
  }
  const belibayar = [
    values.get('BELIBAYAR_API_KEY'),
    values.get('BELIBAYAR_SECRET'),
    values.get('BELIBAYAR_WEBHOOK_SECRET'),
  ]
  if (belibayar.some(Boolean) && !belibayar.every(Boolean)) {
    problems.push('BELIBAYAR_API_KEY, BELIBAYAR_SECRET and BELIBAYAR_WEBHOOK_SECRET go together')
  }
  return problems
}

const problems = productionEnvProblems(env)
if (problems.length > 0) {
  throw new Error(`Invalid production environment: ${problems.join('; ')}`)
}

export default env
