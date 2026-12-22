import { estimateStraightLineRoute, type GeoPoint } from '#helpers/geo'
import RoutingService, { type RoutingTableResult } from '#services/routing_service'

// OSRM's answers without the OSRM container: straight-line routes, so trip pages show a route line
// and ETA in tests. The unreachable case is tested on purpose in tests/unit/routing_service.spec.ts.
export class FakeRoutingService extends RoutingService {
  override async table(points: GeoPoint[]): Promise<RoutingTableResult | null> {
    if (points.length < 2) return null
    const durations = points.map((from) =>
      points.map((to) => estimateStraightLineRoute(from, to).durationSeconds)
    )
    const distances = points.map((from) =>
      points.map((to) => estimateStraightLineRoute(from, to).distanceMeters)
    )
    return { durations, distances }
  }

  override async route(from: GeoPoint, to: GeoPoint) {
    const { distanceMeters, durationSeconds, geometry } = estimateStraightLineRoute(from, to)
    return { distanceMeters, durationSeconds, geometry }
  }
}

export const fakeRouting = new FakeRoutingService()
