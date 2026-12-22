import { test } from '@japa/runner'
import RoutingService from '#services/routing_service'
import env from '#start/env'

const BANDUNG = { lat: -6.9175, lng: 107.6191 }
const DAGO = { lat: -6.885, lng: 107.6134 }

test.group('RoutingService (STAFF-6, STAFF-7, NFR-4)', (group) => {
  group.each.setup(() => {
    const realUrl = env.get('OSRM_URL')
    // Nothing listens on this port, so the connection is refused at once.
    env.set('OSRM_URL', 'http://127.0.0.1:59999')
    return () => env.set('OSRM_URL', realUrl ?? '')
  })

  test('the queue order and the route answer null when OSRM is unreachable, so callers fall back to estimates', async ({
    assert,
  }) => {
    const service = new RoutingService()
    assert.isNull(await service.table([BANDUNG, DAGO]))
    assert.isNull(await service.route(BANDUNG, DAGO))
  })

  test('table asks OSRM for duration and distance in one request and returns both matrices', async ({
    assert,
  }) => {
    const originalFetch = globalThis.fetch
    let requestedUrl = ''
    globalThis.fetch = (async (input: string | URL | Request) => {
      requestedUrl = typeof input === 'string' ? input : input.toString()
      return new Response(
        JSON.stringify({
          code: 'Ok',
          durations: [
            [0, 310],
            [320, 0],
          ],
          distances: [
            [0, 1420],
            [1480, 0],
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    }) as typeof fetch

    try {
      const service = new RoutingService()
      const result = await service.table([BANDUNG, DAGO])
      assert.include(requestedUrl, 'annotations=duration,distance')
      assert.deepEqual(result, {
        durations: [
          [0, 310],
          [320, 0],
        ],
        distances: [
          [0, 1420],
          [1480, 0],
        ],
      })
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
