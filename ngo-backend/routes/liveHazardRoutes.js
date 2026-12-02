const express = require('express');
const router = express.Router();

// Staggered / request-budgeted cache (60s TTL for real-time stream)
const CACHE_TTL_MS = 60 * 1000;
let cachedPayload = null;
let cachedAt = 0;
let knownEventIds = new Set();
const sseClients = new Set();
let pollTimer = null;

// Global NGOs & Foundations cache (30m TTL from Wikidata SPARQL)
const NGO_CACHE_TTL_MS = 30 * 60 * 1000;
let cachedNgosPayload = null;
let cachedNgosAt = 0;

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

function getNwsColor(severity = '') {
  const s = String(severity).toLowerCase();
  if (s === 'extreme') return '#EF4444';
  if (s === 'severe') return '#38BDF8';
  return '#06B6D4';
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': 'AidLink-LiveGlobe/1.0 (contact@aidlink.org)',
      Accept: 'application/json, application/geo+json',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchUsgsQuakes() {
  const data = await fetchJsonWithTimeout(
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
    8000
  );
  return (data.features || [])
    .filter((f) => Array.isArray(f.geometry?.coordinates))
    .slice(0, 140)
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

    // Preserve multi-point progression path (storms, cyclones, migrating events)
    const pointTrack = geoms
      .filter((g) => g.type === 'Point' && Array.isArray(g.coordinates) && g.coordinates.length >= 2)
      .map((g) => [Number(g.coordinates[1]), Number(g.coordinates[0])]);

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
      track: pointTrack.length >= 2 ? pointTrack : null,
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

async function fetchKanariWildfires() {
  const data = await fetchJsonWithTimeout('https://kanari.io/api/events?hours=24', 8000);
  const raw = Array.isArray(data.events) ? data.events : [];

  // Prioritize corroborated social-verified fires & highest FRP / detection count
  const sorted = [...raw]
    .filter((ev) => Array.isArray(ev.centroid) && ev.centroid.length >= 2)
    .sort((a, b) => {
      const aSocial = a.social?.postCount ? 1 : 0;
      const bSocial = b.social?.postCount ? 1 : 0;
      if (aSocial !== bSocial) return bSocial - aSocial;
      return (Number(b.maxFrp || 0) || Number(b.count || 0)) - (Number(a.maxFrp || 0) || Number(a.count || 0));
    })
    .slice(0, 65);

  return sorted.map((ev) => {
    const [lng, lat] = ev.centroid;
    const place = ev.social?.place;
    const latestPost = ev.social?.posts?.[0];
    const hasSocial = Boolean(ev.social?.postCount);
    const frp = Number(ev.maxFrp || 0);
    return {
      id: `kanari-${ev.id}`,
      source: 'Kanari',
      category: 'Wildfire',
      title: place
        ? `Active Wildfire near ${place} (${ev.count} detections)`
        : `Thermal Wildfire Cluster (${ev.count} detections)`,
      location: place || `${Number(lat).toFixed(2)}°, ${Number(lng).toFixed(2)}°`,
      lat: Number(lat),
      lng: Number(lng),
      magnitude: frp > 0 ? Number(frp.toFixed(1)) : null,
      magnitudeUnit: frp > 0 ? 'MW FRP' : null,
      severity: hasSocial || frp >= 200 ? 'critical' : frp >= 40 ? 'high' : 'moderate',
      alertLevel: hasSocial ? 'red' : 'orange',
      summary: latestPost?.text ? latestPost.text.slice(0, 180) : null,
      timestamp: ev.lastSeen || ev.firstSeen || null,
      url: latestPost?.url || 'https://kanari.io/',
      color: hasSocial ? '#F97316' : '#FB923C',
    };
  });
}

async function fetchNwsAlerts() {
  const data = await fetchJsonWithTimeout(
    'https://api.weather.gov/alerts/active?status=actual&message_type=alert',
    8000
  );
  const features = (data.features || [])
    .filter((f) => f.geometry && Array.isArray(f.geometry.coordinates))
    .slice(0, 35);

  return features
    .map((f) => {
      const p = f.properties || {};
      const geom = f.geometry;
      const ring =
        geom.type === 'Polygon'
          ? geom.coordinates[0]
          : geom.type === 'MultiPolygon'
            ? geom.coordinates[0]?.[0]
            : null;
      if (!Array.isArray(ring) || ring.length === 0) return null;

      let sumLng = 0;
      let sumLat = 0;
      for (const pt of ring) {
        sumLng += Number(pt[0]);
        sumLat += Number(pt[1]);
      }
      const lng = sumLng / ring.length;
      const lat = sumLat / ring.length;
      const sev = String(p.severity || 'Moderate').toLowerCase();

      return {
        id: `nws-${p.id || f.id}`,
        source: 'NWS',
        category: p.event || 'Severe Weather',
        title: p.headline || p.event || 'NWS Weather Alert',
        location: p.areaDesc || `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
        lat,
        lng,
        polygon: geom,
        severity: sev === 'extreme' ? 'critical' : sev === 'severe' ? 'high' : 'moderate',
        alertLevel: sev === 'extreme' ? 'red' : 'orange',
        summary: p.description ? String(p.description).slice(0, 180) : null,
        timestamp: p.sent || p.effective || null,
        url: p['@id'] || 'https://www.weather.gov/',
        color: getNwsColor(sev),
      };
    })
    .filter(Boolean);
}

async function refreshHazardsCache() {
  const [usgsRes, eonetRes, gdacsRes, kanariRes, nwsRes] = await Promise.allSettled([
    fetchUsgsQuakes(),
    fetchNasaEonet(),
    fetchGdacsAlerts(),
    fetchKanariWildfires(),
    fetchNwsAlerts(),
  ]);

  const usgs = usgsRes.status === 'fulfilled' ? usgsRes.value : [];
  const eonet = eonetRes.status === 'fulfilled' ? eonetRes.value : [];
  const gdacs = gdacsRes.status === 'fulfilled' ? gdacsRes.value : [];
  const kanari = kanariRes.status === 'fulfilled' ? kanariRes.value : [];
  const nws = nwsRes.status === 'fulfilled' ? nwsRes.value : [];

  const events = [...nws, ...gdacs, ...kanari, ...usgs, ...eonet]
    .filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lng))
    .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  const newEvents =
    knownEventIds.size > 0 ? events.filter((ev) => !knownEventIds.has(ev.id)) : [];
  knownEventIds = new Set(events.map((ev) => ev.id));

  cachedPayload = {
    updatedAt: new Date().toISOString(),
    sources: {
      usgs: { count: usgs.length, status: usgsRes.status === 'fulfilled' ? 'ok' : 'error' },
      eonet: { count: eonet.length, status: eonetRes.status === 'fulfilled' ? 'ok' : 'error' },
      gdacs: { count: gdacs.length, status: gdacsRes.status === 'fulfilled' ? 'ok' : 'error' },
      kanari: { count: kanari.length, status: kanariRes.status === 'fulfilled' ? 'ok' : 'error' },
      nws: { count: nws.length, status: nwsRes.status === 'fulfilled' ? 'ok' : 'error' },
    },
    total: events.length,
    events,
  };
  cachedAt = Date.now();

  if (newEvents.length > 0 && sseClients.size > 0) {
    const msg = JSON.stringify({
      updatedAt: cachedPayload.updatedAt,
      sources: cachedPayload.sources,
      total: cachedPayload.total,
      newEvents,
    });
    for (const client of sseClients) {
      client.write(`event: delta\ndata: ${msg}\n\n`);
    }
  } else if (sseClients.size > 0) {
    const ping = JSON.stringify({
      updatedAt: cachedPayload.updatedAt,
      sources: cachedPayload.sources,
      total: cachedPayload.total,
    });
    for (const client of sseClients) {
      client.write(`event: heartbeat\ndata: ${ping}\n\n`);
    }
  }

  return cachedPayload;
}

function ensureStreamPoller() {
  if (pollTimer) return;
  pollTimer = setInterval(async () => {
    if (sseClients.size === 0) {
      clearInterval(pollTimer);
      pollTimer = null;
      return;
    }
    try {
      await refreshHazardsCache();
    } catch (_) {
      // keep SSE poller alive on transient upstream hiccups
    }
  }, CACHE_TTL_MS);
}

router.get('/', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh && cachedPayload && Date.now() - cachedAt < CACHE_TTL_MS) {
    return res.json({ ...cachedPayload, cached: true });
  }
  const payload = await refreshHazardsCache();
  res.json({ ...payload, cached: false });
});

router.get('/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  sseClients.add(res);
  ensureStreamPoller();

  // Push immediate snapshot or heartbeat upon connection
  try {
    const payload =
      cachedPayload && Date.now() - cachedAt < CACHE_TTL_MS
        ? cachedPayload
        : await refreshHazardsCache();
    res.write(
      `event: snapshot\ndata: ${JSON.stringify({
        updatedAt: payload.updatedAt,
        sources: payload.sources,
        total: payload.total,
      })}\n\n`
    );
  } catch (_) {
    // ignore initial write error if client closed
  }

  req.on('close', () => {
    sseClients.delete(res);
  });
});

// --- Global NGOs & Foundations (Wikidata SPARQL) ---
const WIKIDATA_ORG_CLASSES = [
  { qid: 'Q79913', kind: 'NGO', color: '#0E632D', limit: 250 },
  { qid: 'Q157031', kind: 'Foundation', color: '#059669', limit: 250 },
  { qid: 'Q708676', kind: 'Charity', color: '#0D9488', limit: 200 },
  { qid: 'Q163740', kind: 'Nonprofit', color: '#16A34A', limit: 200 },
];

function parseWktPoint(wkt = '') {
  const m = String(wkt).match(/Point\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*\)/i);
  if (!m) return null;
  const lng = Number(m[1]);
  const lat = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

async function fetchWikidataOrgClass({ qid, kind, color, limit }) {
  const sparql = `SELECT ?org ?orgLabel ?hqLabel ?coords ?website WHERE {
  ?org wdt:P31 wd:${qid} .
  ?org wdt:P159 ?hq .
  ?hq wdt:P625 ?coords .
  OPTIONAL { ?org wdt:P856 ?website . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT ${limit}`;

  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparql)}&format=json`;
  const data = await fetchJsonWithTimeout(url, 15000);
  const rows = data?.results?.bindings || [];
  const items = [];

  for (const row of rows) {
    const uri = row.org?.value || '';
    const name = row.orgLabel?.value || '';
    if (!uri || !name || /^Q\d+$/.test(name)) continue;

    const pt = parseWktPoint(row.coords?.value);
    if (!pt) continue;

    const entityId = uri.split('/').pop();
    const hq = row.hqLabel?.value && !/^Q\d+$/.test(row.hqLabel.value) ? row.hqLabel.value : 'Global';

    items.push({
      id: `wd-${entityId}`,
      pointType: 'ngo',
      kind,
      category: kind,
      name,
      title: name,
      hq,
      location: hq,
      lat: pt.lat,
      lng: pt.lng,
      website: row.website?.value || null,
      wikidataUrl: uri,
      color,
    });
  }
  return items;
}

async function fetchAllGlobalNgos() {
  const results = await Promise.allSettled(
    WIKIDATA_ORG_CLASSES.map((cls) => fetchWikidataOrgClass(cls))
  );

  const byId = new Map();
  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      if (!byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
  }

  const organizations = Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
  cachedNgosPayload = {
    updatedAt: new Date().toISOString(),
    total: organizations.length,
    organizations,
  };
  cachedNgosAt = Date.now();
  return cachedNgosPayload;
}

router.get('/global-ngos', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh && cachedNgosPayload && Date.now() - cachedNgosAt < NGO_CACHE_TTL_MS) {
    return res.json({ ...cachedNgosPayload, cached: true });
  }
  try {
    const payload = await fetchAllGlobalNgos();
    res.json({ ...payload, cached: false });
  } catch (err) {
    console.error('Error fetching global NGOs:', err.message);
    res.status(500).json({ error: 'Unable to load global NGOs' });
  }
});

module.exports = router;
