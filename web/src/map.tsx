import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'

export interface Pin { lat: number; lng: number; label: string; tone?: 'critical' | 'urgent' | 'normal' | 'home' }
const colour = { critical: '#dc3f22', urgent: '#b87700', normal: '#1f7a52', home: '#16232e' }

function useMap(centre: [number, number]) {
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false }).setView(centre, 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    setMap(m)
    return () => void m.remove()
    // The starting centre is only read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { box, map }
}

const text = (s: string) => {
  const el = document.createElement('span')
  el.textContent = s
  return el
}

export function PinMap({ pins, line, label }: { pins: Pin[]; line?: boolean; label: string }) {
  const { box, map } = useMap([pins[0]?.lat ?? 12.97, pins[0]?.lng ?? 77.59])
  const key = JSON.stringify(pins)
  useEffect(() => {
    if (!map) return
    const list = JSON.parse(key) as Pin[]
    const layer = L.layerGroup().addTo(map)
    for (const p of list) {
      L.circleMarker([p.lat, p.lng], { radius: p.tone === 'home' ? 7 : 10, color: '#fff', weight: 2, fillColor: colour[p.tone ?? 'normal'], fillOpacity: 1 })
        .bindPopup(text(p.label))
        .addTo(layer)
    }
    if (line && list.length > 1) L.polyline(list.map((p) => [p.lat, p.lng]), { color: '#16232e', weight: 3, dashArray: '2 8' }).addTo(layer)
    if (list.length) map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])).pad(0.25), { maxZoom: 15 })
    return () => void layer.remove()
  }, [map, key, line])
  return <div ref={box} className="map" role="region" aria-label={label} />
}

export interface Place { address: string; lat: number; lng: number }

export function PlaceField({ value, onChange }: { value: Place; onChange: (p: Place) => void }) {
  const { box, map } = useMap([value.lat, value.lng])
  const [note, setNote] = useState('')
  const live = useRef({ value, onChange })
  useEffect(() => { live.current = { value, onChange } })

  useEffect(() => {
    if (!map) return
    const pick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng.wrap()
      live.current.onChange({ ...live.current.value, lat, lng })
    }
    map.on('click', pick)
    return () => void map.off('click', pick)
  }, [map])
  useEffect(() => {
    if (!map) return
    const dot = L.circleMarker([value.lat, value.lng], { radius: 9, color: '#fff', weight: 3, fillColor: colour.critical, fillOpacity: 1 }).addTo(map)
    return () => void dot.remove()
  }, [map, value.lat, value.lng])

  const locate = () => {
    setNote('Finding you…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setNote('')
        map?.setView([coords.latitude, coords.longitude], 16)
        live.current.onChange({ ...live.current.value, lat: coords.latitude, lng: coords.longitude })
      },
      () => setNote('Your location is not available. Click the map instead.'),
      { timeout: 10_000 },
    )
  }
  return (
    <fieldset className="place">
      <legend>Location</legend>
      <label className="field">
        Address
        <input required minLength={3} maxLength={200} value={value.address} onChange={(e) => onChange({ ...value, address: e.target.value })} />
      </label>
      <p className="hint">Click the map to put the pin on the entrance.</p>
      <div ref={box} className="map small" role="region" aria-label="Choose a location" />
      <button type="button" className="btn quiet" onClick={locate}>Use my location</button>
      <span role="status" className="hint"> {note}</span>
    </fieldset>
  )
}
