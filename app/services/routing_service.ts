import logger from '@adonisjs/core/services/logger'
import type { GeoPoint } from '#helpers/geo'
import env from '#start/env'

export type RouteResult = {
  distanceMeters: number
  durationSeconds: number
  geometry: [number, number][]
}

export type RoutingTableResult = {
  durations: (number | null)[][]
  distances: (number | null)[][]
}

type RoutingTableResponse = {
  code?: string
  durations?: (number | null)[][]
  distances?: (number | null)[][]
}

type RoutingRouteResponse = {
  code?: string
  routes?: {
    distance?: number
    duration?: number
    geometry?: {
      coordinates?: [number, number][]
    }
  }[]
}

const DEFAULT_TIMEOUT_MS = 3000

// Self-hosted OSRM service (STAFF-6, STAFF-7). Returns `null` when unconfigured or unreachable so
// callers can fall back to scheduled order / straight-line estimates (NFR-4).
export default class RoutingService {
  protected baseUrl(): string | null {
    const raw = env.get('OSRM_URL')
    if (!raw) {
      return null
    }
    return raw.replace(/\/$/, '')
  }

  protected timeoutMs(): number {
    return env.get('OSRM_TIMEOUT_MS') ?? DEFAULT_TIMEOUT_MS
  }

  async table(points: GeoPoint[]): Promise<RoutingTableResult | null> {
    const baseUrl = this.baseUrl()
    if (!baseUrl || points.length < 2) {
      return null
    }

    const coordinates = points.map((point) => `${point.lng},${point.lat}`).join(';')
    const url = `${baseUrl}/table/v1/driving/${coordinates}?annotations=duration,distance`

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(this.timeoutMs()),
      })
      if (!response.ok) {
        logger.warn({ status: response.status }, 'OSRM table request failed')
        return null
      }
      const body = (await response.json()) as RoutingTableResponse
      if (body.code !== 'Ok' || !Array.isArray(body.durations) || !Array.isArray(body.distances)) {
        logger.warn({ code: body.code }, 'OSRM table returned unexpected payload')
        return null
      }
      return {
        durations: body.durations,
        distances: body.distances,
      }
    } catch (error) {
      logger.warn({ err: error }, 'OSRM table request error')
      return null
    }
  }

  async route(from: GeoPoint, to: GeoPoint): Promise<RouteResult | null> {
    const baseUrl = this.baseUrl()
    if (!baseUrl) {
      return null
    }

    const coordinates = `${from.lng},${from.lat};${to.lng},${to.lat}`
    const url = `${baseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson`

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(this.timeoutMs()),
      })
      if (!response.ok) {
        logger.warn({ status: response.status }, 'OSRM route request failed')
        return null
      }
      const body = (await response.json()) as RoutingRouteResponse
      const first = body.routes?.[0]
      if (
        body.code !== 'Ok' ||
        !first ||
        typeof first.distance !== 'number' ||
        typeof first.duration !== 'number' ||
        !Array.isArray(first.geometry?.coordinates)
      ) {
        logger.warn({ code: body.code }, 'OSRM route returned unexpected payload')
        return null
      }
      return {
        distanceMeters: Math.round(first.distance),
        durationSeconds: Math.round(first.duration),
        geometry: first.geometry.coordinates,
      }
    } catch (error) {
      logger.warn({ err: error }, 'OSRM route request error')
      return null
    }
  }
}
