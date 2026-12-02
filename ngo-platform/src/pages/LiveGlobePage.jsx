import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Globe from 'globe.gl';
import {
  ArrowLeft,
  Building2,
  CloudLightning,
  Compass,
  ExternalLink,
  Flame,
  Globe2,
  Layers,
  MapPin,
  Moon,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { API_BASE } from '../config/api';
import usePageTitle from '../hooks/usePageTitle';

const GLOBAL_POV = { lat: 20, lng: 80, altitude: 2.15 };

const EARTH_TEXTURES = {
  night: {
    globe: 'https://unpkg.com/three-globe/example/img/earth-night.jpg',
    bump: 'https://unpkg.com/three-globe/example/img/earth-topology.png',
    sky: 'https://unpkg.com/three-globe/example/img/night-sky.png',
    atmosphere: '#10B981',
  },
  day: {
    globe: 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
    bump: 'https://unpkg.com/three-globe/example/img/earth-topology.png',
    sky: 'https://unpkg.com/three-globe/example/img/night-sky.png',
    atmosphere: '#059669',
  },
};

function formatTimeAgo(iso) {
  if (!iso) return 'Live';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Live';
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getAgeFactor(iso) {
  if (!iso) return 0.85;
  const ageHrs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 3600000);
  if (ageHrs < 1) return 1.25;
  if (ageHrs < 6) return 1.0;
  return 0.78;
}

export default function LiveGlobePage() {
  usePageTitle('Live Global Calamity Globe');
  const containerRef = useRef(null);
  const globeRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [sources, setSources] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [streamStatus, setStreamStatus] = useState('connecting'); // 'live' | 'connecting' | 'offline'
  const [arrivalNotice, setArrivalNotice] = useState(null);
  const [freshBursts, setFreshBursts] = useState([]);

  // Global NGOs & Foundations state (Wikidata)
  const [globalNgos, setGlobalNgos] = useState([]);
  const [ngosLoading, setNgosLoading] = useState(true);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [activePanelTab, setActivePanelTab] = useState('ngos'); // 'ngos' | 'calamities'
  const [ngoKindFilter, setNgoKindFilter] = useState('ALL');
  const [ngoSearch, setNgoSearch] = useState('');

  // Toggleable real-time feed layers
  const [layers, setLayers] = useState({
    usgs: true,
    eonet: true,
    gdacs: true,
    kanari: true,
    nws: true,
    globalNgos: true,
    sonar: true,
    tracks: true,
  });
  const [themeMode, setThemeMode] = useState('night');
  const [autoRotate, setAutoRotate] = useState(true);
  const [layersOpen, setLayersOpen] = useState(false);

  const fetchGlobalNgos = useCallback(async (forceRefresh = false) => {
    setNgosLoading(true);
    try {
      const url = `${API_BASE}/api/live-hazards/global-ngos${forceRefresh ? '?refresh=1' : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setGlobalNgos(Array.isArray(data.organizations) ? data.organizations : []);
    } catch (_) {
      // keep existing NGOs if transient error
    } finally {
      setNgosLoading(false);
    }
  }, []);

  const fetchLiveFeeds = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const url = `${API_BASE}/api/live-hazards${forceRefresh ? '?refresh=1' : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setEvents(Array.isArray(data.events) ? data.events : []);
      setSources(data.sources || null);
      setUpdatedAt(data.updatedAt || new Date().toISOString());
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reach live hazard feeds');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial fetch + SSE real-time push stream for deltas
  useEffect(() => {
    fetchLiveFeeds(false);
    fetchGlobalNgos(false);

    const es = new EventSource(`${API_BASE}/api/live-hazards/stream`);
    es.onopen = () => setStreamStatus('live');

    es.addEventListener('snapshot', (e) => {
      try {
        const meta = JSON.parse(e.data);
        if (meta.updatedAt) setUpdatedAt(meta.updatedAt);
        if (meta.sources) setSources(meta.sources);
        setStreamStatus('live');
      } catch (_) {}
    });

    es.addEventListener('heartbeat', (e) => {
      try {
        const meta = JSON.parse(e.data);
        if (meta.updatedAt) setUpdatedAt(meta.updatedAt);
        if (meta.sources) setSources(meta.sources);
        setStreamStatus('live');
      } catch (_) {}
    });

    es.addEventListener('delta', (e) => {
      try {
        const delta = JSON.parse(e.data);
        const incoming = Array.isArray(delta.newEvents) ? delta.newEvents : [];
        if (delta.updatedAt) setUpdatedAt(delta.updatedAt);
        if (delta.sources) setSources(delta.sources);
        if (incoming.length > 0) {
          setEvents((prev) => {
            const seen = new Set(incoming.map((x) => x.id));
            return [...incoming, ...prev.filter((x) => !seen.has(x.id))].slice(0, 350);
          });
          setFreshBursts(incoming.slice(0, 6));
          setArrivalNotice({
            count: incoming.length,
            top: incoming[0],
          });
          setTimeout(() => setFreshBursts([]), 6500);
          setTimeout(() => setArrivalNotice(null), 6500);
        }
      } catch (_) {}
    });

    es.onerror = () => setStreamStatus('offline');

    return () => {
      es.close();
    };
  }, [fetchLiveFeeds, fetchGlobalNgos]);

  // Filter global NGOs & foundations
  const visibleNgos = useMemo(() => {
    if (!layers.globalNgos) return [];
    const q = ngoSearch.trim().toLowerCase();
    return globalNgos.filter((org) => {
      if (ngoKindFilter !== 'ALL' && org.kind !== ngoKindFilter) return false;
      if (!q) return true;
      return (
        org.name.toLowerCase().includes(q) ||
        (org.hq && org.hq.toLowerCase().includes(q)) ||
        org.kind.toLowerCase().includes(q)
      );
    });
  }, [globalNgos, layers.globalNgos, ngoKindFilter, ngoSearch]);

  // Filter events by active source layers and category pill
  const visibleEvents = useMemo(() => {
    return events
      .filter((ev) => {
        if (ev.source === 'USGS' && !layers.usgs) return false;
        if (ev.source === 'NASA EONET' && !layers.eonet) return false;
        if (ev.source === 'GDACS' && !layers.gdacs) return false;
        if (ev.source === 'Kanari' && !layers.kanari) return false;
        if (ev.source === 'NWS' && !layers.nws) return false;
        if (categoryFilter === 'ALL') return true;
        const cat = ev.category.toLowerCase();
        if (categoryFilter === 'EARTHQUAKE') return cat.includes('earthquake');
        if (categoryFilter === 'WILDFIRE') return cat.includes('wildfire') || cat.includes('fire');
        if (categoryFilter === 'STORM') return cat.includes('storm') || cat.includes('cyclone') || cat.includes('tornado') || cat.includes('wind') || cat.includes('winter');
        if (categoryFilter === 'VOLCANO') return cat.includes('volcano');
        if (categoryFilter === 'FLOOD') return cat.includes('flood');
        return true;
      })
      .map((ev) => ({
        ...ev,
        ageFactor: getAgeFactor(ev.timestamp),
      }));
  }, [events, layers, categoryFilter]);

  // High/critical events + newly arrived SSE deltas get sonar rings
  const pulseRings = useMemo(() => {
    const base = visibleEvents.filter(
      (ev) => ev.severity === 'critical' || ev.severity === 'high' || (ev.magnitude && ev.magnitude >= 4.8)
    );
    const seen = new Set(base.map((b) => b.id));
    const extras = freshBursts.filter((b) => !seen.has(b.id));
    return [...extras, ...base].slice(0, 70);
  }, [visibleEvents, freshBursts]);

  // Multi-point storm progression paths (from NASA EONET)
  const stormPaths = useMemo(() => {
    if (!layers.tracks) return [];
    return visibleEvents
      .filter((ev) => Array.isArray(ev.track) && ev.track.length >= 2)
      .map((ev) => ({
        id: ev.id,
        coords: ev.track,
        color: ev.color || '#38BDF8',
        title: ev.title,
      }));
  }, [visibleEvents, layers.tracks]);

  // Severe weather polygon footprints (from US NWS)
  const alertPolygons = useMemo(() => {
    if (!layers.tracks) return [];
    return visibleEvents
      .filter((ev) => ev.polygon && ev.polygon.coordinates)
      .map((ev) => ({
        id: ev.id,
        geometry: ev.polygon,
        color: ev.color || '#38BDF8',
        event: ev,
      }));
  }, [visibleEvents, layers.tracks]);

  // Initialize Globe.GL WebGL scene once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const tex = EARTH_TEXTURES.night;
    const globe = Globe()(el)
      .globeImageUrl(tex.globe)
      .bumpImageUrl(tex.bump)
      .backgroundImageUrl(tex.sky)
      .showAtmosphere(true)
      .atmosphereColor(tex.atmosphere)
      .atmosphereAltitude(0.16)
      .width(el.clientWidth)
      .height(el.clientHeight)
      // 1. Flush surface beacon dots for calamities (details on hover only)
      .pointLat('lat')
      .pointLng('lng')
      .pointColor('color')
      .pointAltitude(0.004)
      .pointRadius((d) => {
        const base = d.severity === 'critical' ? 0.44 : d.severity === 'high' ? 0.34 : 0.24;
        return base * (d.ageFactor || 1);
      })
      .pointLabel(
        (d) => `
          <div style="background:rgba(255,255,255,0.97);border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;color:#0F172A;font-family:Inter,sans-serif;max-width:280px;box-shadow:0 12px 28px rgba(15,23,42,0.22);backdrop-filter:blur(8px);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
              <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${d.color};">${d.category}</span>
              <span style="font-size:10px;color:#64748B;font-family:monospace;">${formatTimeAgo(d.timestamp)}</span>
            </div>
            <div style="font-size:13px;font-weight:600;line-height:1.35;color:#0F172A;">${d.title}</div>
            <div style="font-size:11.5px;color:#475569;margin-top:3px;">${d.location}</div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;padding-top:6px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;">
              <span>Coords: <b style="color:#0F172A;">${d.lat.toFixed(2)}°, ${d.lng.toFixed(2)}°</b></span>
              ${d.magnitude != null ? `<span>Intensity: <b style="color:#0F172A;">${d.magnitude}${d.magnitudeUnit ? ' ' + d.magnitudeUnit : ''}</b></span>` : ''}
              ${d.depthKm != null ? `<span>Depth: <b style="color:#0F172A;">${d.depthKm.toFixed(1)} km</b></span>` : ''}
            </div>
          </div>
        `
      )
      .onPointClick((d) => {
        setSelectedEvent(d);
        setSelectedNgo(null);
        setAutoRotate(false);
        globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1100);
      })
      // 1b. Distinct Emerald Diamond HTML/SVG markers for Global NGOs & Foundations
      .htmlLat('lat')
      .htmlLng('lng')
      .htmlAltitude(0.014)
      .htmlElement((d) => {
        const wrapper = document.createElement('div');
        wrapper.style.position = 'relative';
        wrapper.style.width = '14px';
        wrapper.style.height = '14px';
        wrapper.style.transform = 'translate(-50%, -50%)';
        wrapper.style.cursor = 'pointer';
        wrapper.style.pointerEvents = 'auto';

        wrapper.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 16 16" style="display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.45));transition:transform 0.15s ease;">
            <path d="M8 1 L15 8 L8 15 L1 8 Z" fill="${d.color}" stroke="#FFFFFF" stroke-width="1.6" />
            <circle cx="8" cy="8" r="2" fill="#FFFFFF" />
          </svg>
          <div data-tip style="display:none;position:absolute;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(255,255,255,0.97);border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;color:#0F172A;font-family:Inter,sans-serif;width:230px;box-shadow:0 12px 28px rgba(15,23,42,0.22);backdrop-filter:blur(8px);pointer-events:none;z-index:50;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${d.color};margin-bottom:3px;">${d.kind}</div>
            <div style="font-size:12.5px;font-weight:600;line-height:1.3;color:#0F172A;">${d.name}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">HQ: ${d.hq}</div>
          </div>
        `;

        const svg = wrapper.querySelector('svg');
        const tip = wrapper.querySelector('[data-tip]');
        wrapper.onmouseenter = () => {
          if (svg) svg.style.transform = 'scale(1.35)';
          if (tip) tip.style.display = 'block';
          wrapper.style.zIndex = '40';
        };
        wrapper.onmouseleave = () => {
          if (svg) svg.style.transform = 'scale(1)';
          if (tip) tip.style.display = 'none';
          wrapper.style.zIndex = 'auto';
        };
        wrapper.onclick = (e) => {
          e.stopPropagation();
          setSelectedNgo(d);
          setSelectedEvent(null);
          setAutoRotate(false);
          globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1100);
        };

        return wrapper;
      })
      // 2. Delicate surface sonar rings
      .ringLat('lat')
      .ringLng('lng')
      .ringAltitude(0.008)
      .ringColor((d) => (t) => {
        const hex = d.color || '#38BDF8';
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${Math.max(0, (1 - t) * 0.75).toFixed(2)})`;
      })
      .ringMaxRadius((d) => (d.severity === 'critical' ? 3.4 : 2.1))
      .ringPropagationSpeed((d) => (d.severity === 'critical' ? 1.8 : 1.2))
      .ringRepeatPeriod((d) => (d.severity === 'critical' ? 1300 : 2100))
      // 3. NASA EONET storm & wildfire progression paths
      .pathPoints('coords')
      .pathPointLat((p) => p[0])
      .pathPointLng((p) => p[1])
      .pathPointAlt(0.006)
      .pathColor((d) => d.color)
      .pathStroke(1.6)
      .pathDashLength(0.25)
      .pathDashGap(0.12)
      .pathDashAnimateTime(3500)
      .pathLabel((d) => d.title)
      // 4. Severe weather alert polygons flush on surface
      .polygonGeoJsonGeometry('geometry')
      .polygonAltitude(0.003)
      .polygonCapColor((d) => `${d.color}44`)
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor((d) => d.color)
      .onPolygonClick((d) => {
        if (d.event) {
          setSelectedEvent(d.event);
          setAutoRotate(false);
          globe.pointOfView({ lat: d.event.lat, lng: d.event.lng, altitude: 0.9 }, 1100);
        }
      });

    globe.pointOfView(GLOBAL_POV, 0);
    globe.controls().enableDamping = true;
    globe.controls().dampingFactor = 0.08;
    globeRef.current = globe;

    const handleResize = () => {
      if (containerRef.current && globeRef.current) {
        globeRef.current
          .width(containerRef.current.clientWidth)
          .height(containerRef.current.clientHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      globe._destructor?.();
      globeRef.current = null;
    };
  }, []);

  // Sync textures
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const tex = EARTH_TEXTURES[themeMode];
    globe.globeImageUrl(tex.globe).atmosphereColor(tex.atmosphere);
  }, [themeMode]);

  // Sync auto-rotate
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    globe.controls().autoRotate = autoRotate;
    globe.controls().autoRotateSpeed = 0.4;
  }, [autoRotate]);

  // Sync flush beacons, sonar rings, paths & polygons
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    globe.pointsData(visibleEvents);
    globe.htmlElementsData(visibleNgos);
    globe.ringsData(layers.sonar ? pulseRings : []);
    globe.pathsData(stormPaths);
    globe.polygonsData(alertPolygons);
    globe.labelsData([]);
  }, [visibleEvents, visibleNgos, pulseRings, stormPaths, alertPolygons, layers.sonar]);

  const flyToEvent = (ev) => {
    setSelectedEvent(ev);
    setSelectedNgo(null);
    setAutoRotate(false);
    globeRef.current?.pointOfView({ lat: ev.lat, lng: ev.lng, altitude: 0.9 }, 1100);
  };

  const flyToNgo = (org) => {
    setSelectedNgo(org);
    setSelectedEvent(null);
    setAutoRotate(false);
    globeRef.current?.pointOfView({ lat: org.lat, lng: org.lng, altitude: 0.9 }, 1100);
  };

  const resetCamera = () => {
    setSelectedEvent(null);
    setSelectedNgo(null);
    globeRef.current?.pointOfView(GLOBAL_POV, 1000);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Full-bleed WebGL Globe Canvas */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Overlay UI Shell */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col p-4 gap-3">
        {/* Top Command Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="pointer-events-auto flex items-center gap-3 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl px-3.5 py-2 shadow-lg text-gray-900">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft size={14} />
              Home
            </Link>
            <div className="h-4 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[#0e632d] flex items-center justify-center text-white font-bold text-xs">
                A
              </div>
              <span className="font-display font-bold text-sm tracking-tight text-gray-900">
                Live Calamity Globe
              </span>
              <span className="relative flex h-2 w-2" title={streamStatus === 'live' ? 'Live stream connected' : 'Syncing'}>
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    streamStatus === 'live' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    streamStatus === 'live' ? 'bg-emerald-600' : 'bg-amber-500'
                  }`}
                />
              </span>
            </div>
          </div>

          {/* Compact View & Layer Controls */}
          <div className="pointer-events-auto relative flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl p-1.5 shadow-lg">
            <button
              onClick={() => setLayersOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                layersOpen
                  ? 'bg-emerald-50 text-[#0e632d] border border-emerald-200'
                  : 'text-gray-700 hover:bg-gray-100 border border-transparent'
              }`}
            >
              <Layers size={13} />
              Layers
            </button>

            <div className="h-5 w-px bg-gray-200 mx-0.5" />

            <button
              onClick={() => {
                fetchLiveFeeds(true);
                fetchGlobalNgos(true);
              }}
              disabled={isLoading || ngosLoading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 cursor-pointer disabled:opacity-50"
              title="Refresh live feeds"
            >
              <RefreshCw size={13} className={isLoading || ngosLoading ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                autoRotate ? 'bg-emerald-50 text-[#0e632d]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
              }`}
              title="Toggle Auto-Rotate"
            >
              <Compass size={14} />
            </button>

            <button
              onClick={() => setThemeMode((m) => (m === 'night' ? 'day' : 'night'))}
              className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"
              title="Switch Night / Satellite Day"
            >
              {themeMode === 'night' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            <button
              onClick={resetCamera}
              className="p-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"
              title="Reset Global View"
            >
              <RotateCcw size={14} />
            </button>

            {layersOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl p-2 shadow-xl z-30 flex flex-col gap-1">
                {[
                  { key: 'globalNgos', label: `Global NGOs (${globalNgos.length})`, icon: Building2 },
                  { key: 'usgs', label: `USGS (${sources?.usgs?.count ?? 0})`, icon: Radio },
                  { key: 'eonet', label: `EONET (${sources?.eonet?.count ?? 0})`, icon: Globe2 },
                  { key: 'gdacs', label: `GDACS (${sources?.gdacs?.count ?? 0})`, icon: ShieldAlert },
                  { key: 'kanari', label: `Kanari (${sources?.kanari?.count ?? 0})`, icon: Flame },
                  { key: 'nws', label: `NWS (${sources?.nws?.count ?? 0})`, icon: CloudLightning },
                  { key: 'sonar', label: 'Sonar Rings', icon: Layers },
                  { key: 'tracks', label: 'Storm Tracks', icon: Compass },
                ].map(({ key, label, icon: IconComp }) => (
                  <button
                    key={key}
                    onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      layers[key]
                        ? 'bg-emerald-50 text-[#0e632d] font-semibold'
                        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <IconComp size={13} />
                      {label}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        layers[key] ? 'bg-[#0e632d]' : 'bg-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Body Overlay: Left Live Events / Global NGOs Panel + Bottom-Right Arrival Pill */}
        <div className="flex-1 min-h-0 flex items-start justify-between gap-4">
          <aside className="w-80 max-w-[calc(100vw-2rem)] max-h-full flex flex-col gap-3">
            <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl p-3.5 shadow-xl flex flex-col max-h-[62vh] text-gray-900">
              {/* 2-Tab Switcher: NGOs & Foundations vs Live Calamities */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-gray-100 mb-3">
                <button
                  onClick={() => setActivePanelTab('ngos')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    activePanelTab === 'ngos'
                      ? 'bg-white text-[#0e632d] shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Building2 size={12} />
                  NGOs ({visibleNgos.length})
                </button>
                <button
                  onClick={() => setActivePanelTab('calamities')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    activePanelTab === 'calamities'
                      ? 'bg-white text-[#0e632d] shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Globe2 size={12} />
                  Calamities ({visibleEvents.length})
                </button>
              </div>

              {activePanelTab === 'ngos' ? (
                <>
                  {/* Global NGOs Search */}
                  <div className="relative mb-2">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={ngoSearch}
                      onChange={(e) => setNgoSearch(e.target.value)}
                      placeholder="Search NGOs, foundations, cities..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-[#0e632d] text-gray-900"
                    />
                    {ngoSearch && (
                      <button
                        onClick={() => setNgoSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  {/* Kind filter pills */}
                  <div className="flex flex-wrap gap-1 mb-2.5">
                    {[
                      { id: 'ALL', label: 'All' },
                      { id: 'NGO', label: 'NGOs' },
                      { id: 'Foundation', label: 'Foundations' },
                      { id: 'Charity', label: 'Charities' },
                      { id: 'Nonprofit', label: 'Nonprofits' },
                    ].map((k) => (
                      <button
                        key={k.id}
                        onClick={() => setNgoKindFilter(k.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                          ngoKindFilter === k.id
                            ? 'bg-[#0e632d] text-white font-semibold'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>

                  {ngosLoading && visibleNgos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      Loading global NGOs &amp; foundations...
                    </div>
                  ) : visibleNgos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      No organizations found.
                    </div>
                  ) : (
                    <div className="space-y-1.5 overflow-y-auto pr-1">
                      {visibleNgos.slice(0, 100).map((org) => {
                        const isSelected = selectedNgo?.id === org.id;
                        return (
                          <button
                            key={org.id}
                            onClick={() => flyToNgo(org)}
                            className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50/80 border-emerald-500/60 shadow-sm'
                                : 'bg-gray-50/80 border-gray-200 hover:border-gray-300 hover:bg-gray-100/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide"
                                style={{ color: org.color }}
                              >
                                <span className="w-2 h-2 rotate-45 rounded-[1px]" style={{ backgroundColor: org.color }} />
                                {org.kind}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-gray-900 line-clamp-1">{org.name}</div>
                            <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5 truncate">
                              <MapPin size={11} className="shrink-0" />
                              <span className="truncate">{org.hq}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                      <Globe2 size={14} className="text-[#0e632d]" />
                      Live Calamities ({visibleEvents.length})
                    </h2>
                    <span className="text-[11px] font-mono text-gray-400">
                      {updatedAt ? formatTimeAgo(updatedAt) : 'Syncing...'}
                    </span>
                  </div>

                  {/* Category filter pills */}
                  <div className="flex flex-wrap gap-1 mb-2.5">
                    {[
                      { id: 'ALL', label: 'All' },
                      { id: 'EARTHQUAKE', label: 'Quakes' },
                      { id: 'WILDFIRE', label: 'Wildfires' },
                      { id: 'STORM', label: 'Storms' },
                      { id: 'VOLCANO', label: 'Volcanoes' },
                      { id: 'FLOOD', label: 'Floods' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                          categoryFilter === cat.id
                            ? 'bg-[#0e632d] text-white font-semibold'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {errorMsg ? (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                      {errorMsg}
                    </div>
                  ) : isLoading && visibleEvents.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      Loading live events...
                    </div>
                  ) : visibleEvents.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500">
                      No events found.
                    </div>
                  ) : (
                    <div className="space-y-1.5 overflow-y-auto pr-1">
                      {visibleEvents.slice(0, 75).map((ev) => {
                        const isSelected = selectedEvent?.id === ev.id;
                        return (
                          <button
                            key={ev.id}
                            onClick={() => flyToEvent(ev)}
                            className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50/80 border-emerald-500/60 shadow-sm'
                                : 'bg-gray-50/80 border-gray-200 hover:border-gray-300 hover:bg-gray-100/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide"
                                style={{ color: ev.color }}
                              >
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ev.color }} />
                                {ev.category}
                              </span>
                              <span className="text-[10px] font-mono text-gray-400">
                                {formatTimeAgo(ev.timestamp)}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-gray-900 line-clamp-1">{ev.title}</div>
                            <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5 truncate">
                              <MapPin size={11} className="shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Selected Organization Inspector */}
            {selectedNgo && (
              <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-emerald-500/50 rounded-xl p-4 shadow-xl text-gray-900">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      color: selectedNgo.color,
                      borderColor: `${selectedNgo.color}55`,
                      backgroundColor: `${selectedNgo.color}14`,
                    }}
                  >
                    {selectedNgo.kind}
                  </span>
                  <button
                    onClick={() => setSelectedNgo(null)}
                    className="text-gray-400 hover:text-gray-700 p-0.5 cursor-pointer"
                    aria-label="Close organization details"
                  >
                    <X size={15} />
                  </button>
                </div>

                <h3 className="text-sm font-bold text-gray-900 mt-2 leading-snug">{selectedNgo.name}</h3>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <MapPin size={12} />
                  {selectedNgo.hq} ({selectedNgo.lat.toFixed(2)}°, {selectedNgo.lng.toFixed(2)}°)
                </p>

                <div className="mt-3 flex gap-2">
                  {(selectedNgo.website || selectedNgo.wikidataUrl) && (
                    <a
                      href={selectedNgo.website || selectedNgo.wikidataUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#0e632d] hover:bg-[#0b4f24] text-white text-xs font-semibold transition-colors"
                    >
                      {selectedNgo.website ? 'Official Website' : 'Wikidata Record'}
                      <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    onClick={resetCamera}
                    className="py-1.5 px-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium cursor-pointer"
                  >
                    Zoom Out
                  </button>
                </div>
              </div>
            )}

            {/* Selected Live Event Inspector */}
            {selectedEvent && (
              <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-emerald-500/50 rounded-xl p-4 shadow-xl text-gray-900">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      color: selectedEvent.color,
                      borderColor: `${selectedEvent.color}55`,
                      backgroundColor: `${selectedEvent.color}14`,
                    }}
                  >
                    {selectedEvent.category}
                  </span>
                  <button
                    onClick={() => setSelectedEvent(null)}
                    className="text-gray-400 hover:text-gray-700 p-0.5 cursor-pointer"
                    aria-label="Close event details"
                  >
                    <X size={15} />
                  </button>
                </div>

                <h3 className="text-sm font-bold text-gray-900 mt-2 leading-snug">{selectedEvent.title}</h3>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <MapPin size={12} />
                  {selectedEvent.location} ({selectedEvent.lat.toFixed(2)}°, {selectedEvent.lng.toFixed(2)}°)
                </p>

                <div className="mt-3 pt-2.5 border-t border-gray-200 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] uppercase text-gray-400">Reported</div>
                    <div className="text-gray-900 font-medium">{formatTimeAgo(selectedEvent.timestamp)}</div>
                  </div>
                  {selectedEvent.magnitude != null && (
                    <div>
                      <div className="text-[10px] uppercase text-gray-400">Intensity</div>
                      <div className="text-gray-900 font-mono font-bold">
                        {selectedEvent.magnitude}
                        {selectedEvent.magnitudeUnit ? ` ${selectedEvent.magnitudeUnit}` : ''}
                      </div>
                    </div>
                  )}
                  {selectedEvent.depthKm != null && (
                    <div>
                      <div className="text-[10px] uppercase text-gray-400">Depth</div>
                      <div className="text-gray-900 font-mono">{selectedEvent.depthKm.toFixed(1)} km</div>
                    </div>
                  )}
                  <div>
                    <div className="text-[10px] uppercase text-gray-400">Severity</div>
                    <div className="text-gray-900 capitalize font-medium">{selectedEvent.severity}</div>
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  {selectedEvent.url && (
                    <a
                      href={selectedEvent.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#0e632d] hover:bg-[#0b4f24] text-white text-xs font-semibold transition-colors"
                    >
                      Official Source
                      <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    onClick={resetCamera}
                    className="py-1.5 px-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium cursor-pointer"
                  >
                    Zoom Out
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* Bottom-Right Live Arrival Notice */}
          <div className="pointer-events-auto self-end flex flex-col items-end gap-2">
            {arrivalNotice && (
              <button
                onClick={() => flyToEvent(arrivalNotice.top)}
                className="bg-white/95 backdrop-blur-md border border-emerald-500/60 rounded-xl px-3.5 py-2 shadow-xl text-left cursor-pointer hover:border-emerald-600 transition-colors max-w-xs"
              >
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0e632d]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  +{arrivalNotice.count} New Live Update{arrivalNotice.count > 1 ? 's' : ''}
                </div>
                <div className="text-xs font-semibold text-gray-900 truncate mt-0.5">
                  {arrivalNotice.top?.title}
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
