import { useEffect, useRef, useState } from 'react'
import type { Map } from 'maplibre-gl'
import { cn } from 'cn'
import Note from '~/components/atoms/note'
import MapCredits from '~/components/molecules/map_credits'
import type { MapPoint } from '~/lib/map/area_map'

export default function TripRouteMap({
  origin,
  destination,
  geometry,
  tilesUrl,
  devWarning,
  className,
}: {
  origin: MapPoint
  destination: MapPoint
  geometry: [number, number][]
  tilesUrl: string | null
  devWarning: string | null
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [baseMapError, setBaseMapError] = useState<string | null>(null)

  useEffect(() => {
    let isRemoved = false
    let createdMap: Map | undefined
    let cleanupRoute: (() => void) | undefined

    import('~/lib/map/area_map').then(({ createAreaMap, drawTripRoute }) => {
      if (isRemoved || !containerRef.current) {
        return
      }
      createdMap = createAreaMap(containerRef.current, tilesUrl, setBaseMapError, {
        pinStart: destination,
      })
      cleanupRoute = drawTripRoute(createdMap, origin, destination, geometry)
    })

    return () => {
      isRemoved = true
      cleanupRoute?.()
      createdMap?.remove()
    }
  }, [origin, destination, geometry, tilesUrl])

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'relative h-56 w-full overflow-hidden rounded-lg border border-border bg-muted sm:h-72',
          className
        )}
      >
        <div ref={containerRef} className="size-full" />
        <MapCredits />
      </div>
      <p className="text-xs text-muted-foreground">Titik biru: posisi kamu. Pin: tujuan.</p>
      {(devWarning || baseMapError) && <Note tone="attention">{baseMapError ?? devWarning}</Note>}
    </div>
  )
}
