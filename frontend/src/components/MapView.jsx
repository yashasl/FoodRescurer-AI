import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet's default icon path issue with bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom colored icons
const makeIcon = (color) =>
  new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

export const icons = {
  green: makeIcon('green'),
  blue: makeIcon('blue'),
  red: makeIcon('red'),
  orange: makeIcon('orange'),
  violet: makeIcon('violet'),
  yellow: makeIcon('yellow'),
};

/**
 * MapView — reusable Leaflet map component
 *
 * Props:
 *   markers: Array of { lat, lng, label, color, popup }
 *   route: Array of [lat, lng] pairs to draw a line
 *   center: [lat, lng] default center
 *   zoom: number
 *   height: string (CSS height, default '300px')
 *   className: string
 */
export default function MapView({
  markers = [],
  route = [],
  center = [12.9716, 77.5946],
  zoom = 12,
  height = '300px',
  className = '',
}) {
  return (
    <div style={{ height }} className={`rounded-xl overflow-hidden border border-gray-200 ${className}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        scrollWheelZoom={false}
      >
        <ZoomControl position="bottomright" />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((m, i) => (
          <Marker
            key={i}
            position={[m.lat, m.lng]}
            icon={icons[m.color || 'blue']}
          >
            {(m.label || m.popup) && (
              <Popup>
                <div className="text-sm">
                  {m.label && <strong>{m.label}</strong>}
                  {m.popup && <p className="mt-1 text-gray-600">{m.popup}</p>}
                </div>
              </Popup>
            )}
          </Marker>
        ))}
        {route.length >= 2 && (
          <Polyline
            positions={route}
            pathOptions={{ color: '#6366f1', weight: 3, dashArray: '6 4' }}
          />
        )}
      </MapContainer>
    </div>
  );
}
