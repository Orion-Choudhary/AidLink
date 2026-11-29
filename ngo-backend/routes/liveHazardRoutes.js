const express = require('express');
const router = express.Router();

// In-memory cache (2 minutes) — request-budgeting pattern
const CACHE_TTL_MS = 120 * 1000;
let cachedPayload = null;
let cachedAt = 0;

function getEonetColor(categoryId = '') {
  const c = String(categoryId).toLowerCase();
  if (c.includes('wildfire')) return '#FB923C'; // Orange
  if (c.includes('storm') || c.includes('cyclone')) return '#38BDF8'; // Sky
  if (c.includes('volcano')) return '#EF4444'; // Red
  if (c.includes('flood')) return '#06B6D4'; // Cyan
  if (c.includes('landslide')) return '#F59E0B'; // Amber
  if (c.includes('ice') || c.includes('snow')) return '#93C5FD'; // Light Blue
  return '#A78BFA'; // Violet
}

function getUsgsColor(mag = 0) {
  if (mag >= 6.0) return '#F43F5E'; // Rose
  if (mag >= 4.5) return '#F59E0B'; // Amber
  return '#FACC15'; // Yellow
}

function getGdacsColor(alertLevel = '') {
  const a = String(alertLevel).toLowerCase();
  if (a === 'red') return '#EF4444';
  if (a === 'orange') return '#F97316';
  return '#10B981';
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'AidLink-LiveGlobe/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchUsgsQuakes() {
  const data = await fetchJsonWithTimeout(
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
    8000
  );
  return (data.features || [])
    .filter((f) => Array.isArray(f.geometry?.coordinates))
    .map((f) => {
      const [lng, lat, depth] = f.geometry.coordinates;
      const mag = Number(f.properties?.mag || 0);
      return {
        id: `usgs-${f.id}`,
        source: 'USGS',
        category: 'Earthquake',
        title: f.properties?.title || `M${mag.toFixed(1)} Earthquake`,
        location: f.properties?.place || 'Unknown region',
        lat: Number(lat),
        lng: Number(lng),
        magnitude: mag,
        depthKm: depth != null ? Number(depth) : null,
        severity: mag >= 6.0 ? 'critical' : mag >= 4.5 ? 'high' : 'moderate',
        alertLevel: f.properties?.alert || (mag >= 5.5 ? 'orange' : 'green'),
        tsunami: Boolean(f.properties?.tsunami),
        timestamp: f.properties?.time ? new Date(f.properties.time).toISOString() : null,
        url: f.properties?.url || 'https://earthquake.usgs.gov/',
        color: getUsgsColor(mag),
      };
    });
}

async function fetchNasaEonet() {
  const data = await fetchJsonWithTimeout(
    'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=60',
    8000
  );
  const events = [];
  for (const ev of data.events || []) {
    const geoms = Array.isArray(ev.geometry) ? ev.geometry : [];
    const latest = geoms[geoms.length - 1];
    if (!latest || !Array.isArray(latest.coordinates)) continue;

    let lng, lat;
    if (latest.type === 'Point') {
      [lng, lat] = latest.coordinates;
    } else if (latest.type === 'Polygon' && Array.isArray(latest.coordinates[0]?.[0])) {
      [lng, lat] = latest.coordinates[0][0];
    } else {
      continue;
    }

    const cat = ev.categories?.[0] || { id: 'other', title: 'Natural Event' };
    events.push({
      id: `eonet-${ev.id}`,
      source: 'NASA EONET',
      category: cat.title || 'Natural Event',
      categoryId: cat.id || 'other',
      title: ev.title,
      location: `${Number(lat).toFixed(2)}°, ${Number(lng).toFixed(2)}°`,
      lat: Number(lat),
      lng: Number(lng),
      magnitude: latest.magnitudeValue != null ? Number(latest.magnitudeValue) : null,
      magnitudeUnit: latest.magnitudeUnit || null,
      severity: cat.id === 'volcanoes' || cat.id === 'severeStorms' ? 'high' : 'moderate',
      alertLevel: cat.id === 'volcanoes' ? 'red' : 'orange',
      timestamp: latest.date || null,
      url: ev.sources?.[0]?.url || ev.link || 'https://eonet.gsfc.nasa.gov/',
      color: getEonetColor(cat.id),
    });
  }
  return events;
}

async function fetchGdacsAlerts() {
  const data = await fetchJsonWithTimeout(
    'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?eventlist=EQ;TC;FL;VO;WF;DR&alertlevel=red;orange;green',
    7000
  );
  const typeNames = {
    EQ: 'Earthquake',
    TC: 'Tropical Cyclone',
    FL: 'Flood',
    VO: 'Volcano',
    WF: 'Wildfire',
    DR: 'Drought',
  };
  return (data.features || [])
    .filter((f) => Array.isArray(f.geometry?.coordinates))
    .slice(0, 40)
    .map((f) => {
      const [lng, lat] = f.geometry.coordinates;
      const p = f.properties || {};
      const alertLevel = String(p.alertlevel || 'Green').toLowerCase();
      return {
        id: `gdacs-${p.eventtype || 'EV'}-${p.eventid || Math.random().toString(36).slice(2, 7)}`,
        source: 'GDACS',
        category: typeNames[p.eventtype] || p.eventtype || 'Disaster Alert',
        title: p.name || p.htmldescription || 'GDACS Global Alert',
        location: p.country || `${Number(lat).toFixed(2)}°, ${Number(lng).toFixed(2)}°`,
        lat: Number(lat),
        lng: Number(lng),
        severity: alertLevel === 'red' ? 'critical' : alertLevel === 'orange' ? 'high' : 'moderate',
        alertLevel,
        timestamp: p.fromdate || p.datemodified || null,
        url: p.url?.report || 'https://www.gdacs.org/',
        color: getGdacsColor(alertLevel),
      };
    });
}

router.get('/', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh && cachedPayload && Date.now() - cachedAt < CACHE_TTL_MS) {
    return res.json({ ...cachedPayload, cached: true });
  }

  const [usgsRes, eonetRes, gdacsRes] = await Promise.allSettled([
    fetchUsgsQuakes(),
    fetchNasaEonet(),
    fetchGdacsAlerts(),
  ]);

  const usgs = usgsRes.status === 'fulfilled' ? usgsRes.value : [];
  const eonet = eonetRes.status === 'fulfilled' ? eonetRes.value : [];
  const gdacs = gdacsRes.status === 'fulfilled' ? gdacsRes.value : [];

  const events = [...gdacs, ...usgs, ...eonet]
    .filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng))
    .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  cachedPayload = {
    updatedAt: new Date().toISOString(),
    sources: {
      usgs: { count: usgs.length, status: usgsRes.status === 'fulfilled' ? 'ok' : 'error' },
      eonet: { count: eonet.length, status: eonetRes.status === 'fulfilled' ? 'ok' : 'error' },
      gdacs: { count: gdacs.length, status: gdacsRes.status === 'fulfilled' ? 'ok' : 'error' },
    },
    total: events.length,
    events,
  };
  cachedAt = Date.now();

  res.json({ ...cachedPayload, cached: false });
});

module.exports = router;
