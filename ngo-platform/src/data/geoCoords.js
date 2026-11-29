// Geographic coordinate lookup & disaster styling for AidLink Live Globe prototype
// Note: Coordinates are approximate regional centroids for visual simulation until DB stores lat/lng.

export const HUB_CITIES = [
  { name: 'New Delhi (Secretariat)', lat: 28.6139, lng: 77.2090 },
  { name: 'Mumbai Hub', lat: 19.0760, lng: 72.8777 },
  { name: 'Bengaluru Hub', lat: 12.9716, lng: 77.5946 },
  { name: 'Kolkata Logistics', lat: 22.5726, lng: 88.3639 },
  { name: 'Hyderabad Relief', lat: 17.3850, lng: 78.4867 },
  { name: 'Chandigarh Base', lat: 30.7333, lng: 76.7794 },
];

const REGION_MATCHERS = [
  { keywords: ['assam', 'brahmaputra', 'dhemaji', 'guwahati'], lat: 27.4728, lng: 94.5585 },
  { keywords: ['wayanad', 'meppadi', 'chooralmala', 'kerala'], lat: 11.6854, lng: 76.1320 },
  { keywords: ['patna', 'hajipur', 'danapur', 'bihar'], lat: 25.5941, lng: 85.1376 },
  { keywords: ['chennai', 'tambaram', 'chengalpattu', 'tamil nadu'], lat: 13.0827, lng: 80.2707 },
  { keywords: ['himalaya', 'himachal', 'shimla', 'manali', 'uttarakhand', 'highland', 'mountain'], lat: 31.1048, lng: 77.1734 },
  { keywords: ['odisha', 'bhubaneswar', 'puri'], lat: 20.2961, lng: 85.8245 },
  { keywords: ['gujarat', 'ahmedabad', 'kutch'], lat: 23.0225, lng: 72.5714 },
  { keywords: ['maharashtra', 'mumbai', 'pune'], lat: 19.0760, lng: 72.8777 },
  { keywords: ['rajasthan', 'jaipur'], lat: 26.9124, lng: 75.7873 },
  { keywords: ['delhi', 'ncr'], lat: 28.6139, lng: 77.2090 },
  { keywords: ['kolkata', 'bengal', 'sundarban'], lat: 22.5726, lng: 88.3639 },
];

export function resolveRegionCoords(region = '', fallbackIndex = 0) {
  const lower = String(region).toLowerCase();
  for (const m of REGION_MATCHERS) {
    if (m.keywords.some((kw) => lower.includes(kw))) {
      return { lat: m.lat, lng: m.lng };
    }
  }
  // Spread unknown regions slightly around central India so markers never stack on one pixel
  const offsets = [
    { lat: 23.2599, lng: 77.4126 },
    { lat: 21.1458, lng: 79.0882 },
    { lat: 26.8467, lng: 80.9462 },
    { lat: 17.3850, lng: 78.4867 },
  ];
  return offsets[fallbackIndex % offsets.length];
}

export function getDisasterColor(disaster = '', isUrgent = false) {
  if (isUrgent) return '#F43F5E'; // Rose
  const d = String(disaster).toLowerCase();
  if (d.includes('flood') || d.includes('cyclone') || d.includes('monsoon')) return '#38BDF8'; // Sky
  if (d.includes('landslide') || d.includes('earthquake') || d.includes('fire')) return '#F59E0B'; // Amber
  if (d.includes('dengue') || d.includes('epidemic') || d.includes('medical')) return '#818CF8'; // Indigo
  return '#10B981'; // Emerald
}

/**
 * Great-circle spherical linear interpolation (SLERP) between two lat/lng coordinates.
 * Adapted from real-time globe motion interpolation patterns (God's Eye View concept).
 */
export function interpolateGreatCircle(lat1, lng1, lat2, lng2, t) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;

  const phi1 = toRad(lat1);
  const lam1 = toRad(lng1);
  const phi2 = toRad(lat2);
  const lam2 = toRad(lng2);

  const dPhi = phi2 - phi1;
  const dLam = lam2 - lam1;
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLam / 2) ** 2;
  const delta = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  if (delta < 1e-6) return { lat: lat1, lng: lng1 };

  const A = Math.sin((1 - t) * delta) / Math.sin(delta);
  const B = Math.sin(t * delta) / Math.sin(delta);

  const x = A * Math.cos(phi1) * Math.cos(lam1) + B * Math.cos(phi2) * Math.cos(lam2);
  const y = A * Math.cos(phi1) * Math.sin(lam1) + B * Math.cos(phi2) * Math.sin(lam2);
  const z = A * Math.sin(phi1) + B * Math.sin(phi2);

  return {
    lat: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
    lng: toDeg(Math.atan2(y, x)),
  };
}
