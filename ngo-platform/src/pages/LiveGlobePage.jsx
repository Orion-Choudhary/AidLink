import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Globe from 'globe.gl';
import {
  ArrowLeft,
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
    atmosphere: '#38BDF8',
  },
  day: {
    globe: 'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
    bump: 'https://unpkg.com/three-globe/example/img/earth-topology.png',
    sky: 'https://unpkg.com/three-globe/example/img/night-sky.png',
    atmosphere: '#0EA5E9',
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

  // Toggleable real-time feed layers
  const [layers, setLayers] = useState({
    usgs: true,
    eonet: true,
    gdacs: true,
    labels: true,
    sonar: true,
  });
  const [themeMode, setThemeMode] = useState('night');
  const [autoRotate, setAutoRotate] = useState(true);
  const [visualStyle, setVisualStyle] = useState('beacons'); // 'beacons' | 'hybrid' | 'reticles' | 'hex'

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

  // Initial fetch + auto-refresh every 2 minutes
  useEffect(() => {
    fetchLiveFeeds(false);
    const interval = setInterval(() => fetchLiveFeeds(false), 120000);
    return () => clearInterval(interval);
  }, [fetchLiveFeeds]);

  // Filter events by active source layers and category pill
  const visibleEvents = useMemo(() => {
    return events
      .filter((ev) => {
        if (ev.source === 'USGS' && !layers.usgs) return false;
        if (ev.source === 'NASA EONET' && !layers.eonet) return false;
        if (ev.source === 'GDACS' && !layers.gdacs) return false;
        if (categoryFilter === 'ALL') return true;
        if (categoryFilter === 'EARTHQUAKE') return ev.category.toLowerCase().includes('earthquake');
        if (categoryFilter === 'WILDFIRE') return ev.category.toLowerCase().includes('wildfire');
        if (categoryFilter === 'STORM') return ev.category.toLowerCase().includes('storm') || ev.category.toLowerCase().includes('cyclone');
        if (categoryFilter === 'VOLCANO') return ev.category.toLowerCase().includes('volcano');
        if (categoryFilter === 'FLOOD') return ev.category.toLowerCase().includes('flood');
        return true;
      })
      .map((ev) => ({
        ...ev,
        weight:
          ev.source === 'USGS' && ev.magnitude
            ? Math.min(1.5, Math.max(0.3, (ev.magnitude - 2.0) * 0.25))
            : ev.severity === 'critical'
              ? 1.4
              : ev.severity === 'high'
                ? 0.9
                : 0.5,
      }));
  }, [events, layers, categoryFilter]);

  // Highlight high/critical events with delicate sonar rings
  const pulseRings = useMemo(() => {
    return visibleEvents.filter(
      (ev) => ev.severity === 'critical' || ev.severity === 'high' || (ev.magnitude && ev.magnitude >= 4.8)
    );
  }, [visibleEvents]);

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
      // 1. Flush surface beacon dots (zero vertical towers)
      // 1. Flush surface beacon dots (zero vertical towers, details on hover only)
      .pointLat('lat')
      .pointLng('lng')
      .pointColor('color')
      .pointAltitude(0.004)
      .pointRadius((d) => (d.severity === 'critical' ? 0.42 : d.severity === 'high' ? 0.34 : 0.24))
      .pointRadius((d) => (d.severity === 'critical' ? 0.48 : d.severity === 'high' ? 0.38 : 0.28))
      .pointLabel(
        (d) => `
          <div style="background:rgba(15,23,42,0.94);border:1px solid rgba(148,163,184,0.3);border-radius:8px;padding:8px 10px;color:#F8FAFC;font-family:Inter,sans-serif;max-width:260px;box-shadow:0 8px 24px rgba(0,0,0,0.45);">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${d.color};margin-bottom:3px;">${d.source} · ${d.category}</div>
            <div style="font-size:12.5px;font-weight:600;line-height:1.3;">${d.title}</div>
            <div style="font-size:11px;color:#94A3B8;margin-top:3px;">${d.location}</div>
            ${d.magnitude ? `<div style="font-size:11px;color:#CBD5E1;margin-top:4px;">Magnitude: <b>${d.magnitude}${d.magnitudeUnit ? ' ' + d.magnitudeUnit : ''}</b></div>` : ''}
          <div style="background:rgba(15,23,42,0.96);border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px 12px;color:#F8FAFC;font-family:Inter,sans-serif;max-width:290px;box-shadow:0 12px 30px rgba(0,0,0,0.55);backdrop-filter:blur(8px);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
              <span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:${d.color};">${d.source} · ${d.category}</span>
              <span style="font-size:10px;color:#94A3B8;font-family:monospace;">${formatTimeAgo(d.timestamp)}</span>
            </div>
            <div style="font-size:13px;font-weight:600;line-height:1.35;color:#FFFFFF;">${d.title}</div>
            <div style="font-size:11.5px;color:#CBD5E1;margin-top:4px;">${d.location}</div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(51,65,85,0.8);font-size:11px;color:#94A3B8;">
              <span>Coords: <b style="color:#E2E8F0;">${d.lat.toFixed(2)}°, ${d.lng.toFixed(2)}°</b></span>
              ${d.magnitude != null ? `<span>Mag: <b style="color:#E2E8F0;">${d.magnitude}${d.magnitudeUnit ? ' ' + d.magnitudeUnit : ''}</b></span>` : ''}
              ${d.depthKm != null ? `<span>Depth: <b style="color:#E2E8F0;">${d.depthKm.toFixed(1)} km</b></span>` : ''}
              <span>Severity: <b style="color:${d.color};text-transform:capitalize;">${d.severity}</b></span>
            </div>
            <div style="font-size:10px;color:#64748B;margin-top:5px;">Click beacon to focus &amp; open official source</div>
          </div>
        `
      )
      .onPointClick((d) => {
        setSelectedEvent(d);
        setAutoRotate(false);
        globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1100);
      })
      // 2. Delicate surface sonar rings
      // 2. Delicate surface sonar rings on high/critical alerts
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
      // 3. Smooth Gaussian surface heatmap glow
      .heatmapPointLat('lat')
      .heatmapPointLng('lng')
      .heatmapPointWeight('weight')
      .heatmapTopAltitude(0.006)
      .heatmapBandwidth(2.6)
      .heatmapColorSaturation(2.6)
      // 4. Flat / paper-thin geospatial hex mosaic
      .hexBinPointLat('lat')
      .hexBinPointLng('lng')
      .hexBinPointWeight('weight')
      .hexBinResolution(3)
      .hexMargin(0.32)
      .hexAltitude((d) => Math.min(0.016, 0.004 + d.points.length * 0.0025))
      .hexTopColor((d) => {
        const hasCritical = d.points.some((p) => p.severity === 'critical');
        const hasHigh = d.points.some((p) => p.severity === 'high');
        return hasCritical ? 'rgba(244,63,94,0.88)' : hasHigh ? 'rgba(251,146,60,0.82)' : 'rgba(56,189,248,0.75)';
      })
      .hexSideColor((d) => {
        const hasCritical = d.points.some((p) => p.severity === 'critical');
        return hasCritical ? 'rgba(244,63,94,0.45)' : 'rgba(56,189,248,0.35)';
      })
      .hexLabel((d) => {
        const top = d.points[0];
        return `<div style="background:rgba(15,23,42,0.92);border:1px solid rgba(148,163,184,0.3);border-radius:8px;padding:7px 10px;color:#F8FAFC;font-family:Inter,sans-serif;font-size:11.5px;"><b>${d.points.length} active event${d.points.length > 1 ? 's' : ''}</b><div style="color:#94A3B8;margin-top:2px;">${top?.title || ''}</div></div>`;
      })
      .onHexClick((d) => {
        const top = d.points?.[0];
        if (top) {
          setSelectedEvent(top);
          setAutoRotate(false);
          globe.pointOfView({ lat: top.lat, lng: top.lng, altitude: 0.9 }, 1100);
        }
      })
      // 5. Minimalist glowing tactical reticles (HTML/SVG)
      .htmlLat('lat')
      .htmlLng('lng')
      .htmlAltitude(0.006)
      .htmlElement((d) => {
        const size = d.severity === 'critical' ? 14 : d.severity === 'high' ? 11 : 8;
        const el = document.createElement('button');
        el.type = 'button';
        el.title = `${d.source} · ${d.title}`;
        el.style.cssText = `
          width:${size}px;height:${size}px;border-radius:999px;
          border:1.5px solid ${d.color};
          background:radial-gradient(circle, ${d.color} 0%, ${d.color}55 45%, transparent 72%);
          box-shadow:0 0 ${size}px ${d.color}99;
          cursor:pointer;pointer-events:auto;padding:0;
          transform:translate(-50%,-50%);transition:transform 0.15s ease;
        `;
        el.onmouseenter = () => { el.style.transform = 'translate(-50%,-50%) scale(1.45)'; };
        el.onmouseleave = () => { el.style.transform = 'translate(-50%,-50%) scale(1)'; };
        el.onclick = () => {
          setSelectedEvent(d);
          setAutoRotate(false);
          globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1100);
        };
        return el;
      })
      // Labels
      .labelLat('lat')
      .labelLng('lng')
      .labelAltitude(0.012)
      .labelText((d) => (d.title || '').slice(0, 26))
      .labelSize(0.54)
      .labelDotRadius(0.18)
      .labelColor(() => 'rgba(248, 250, 252, 0.82)')
      .labelResolution(2)
      .onLabelClick((d) => {
        setSelectedEvent(d);
        setAutoRotate(false);
        globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1100);
      });
      .ringRepeatPeriod((d) => (d.severity === 'critical' ? 1300 : 2100));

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

  // Sync live hazard data onto globe layers based on selected surface style
  // Sync flush beacons & sonar rings (no permanent overlapping text labels)
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const criticalOnly = pulseRings.filter((e) => e.severity === 'critical');
    globe.pointsData(visibleEvents);
    globe.ringsData(layers.sonar ? pulseRings : []);
    globe.labelsData([]);
  }, [visibleEvents, pulseRings, layers.sonar]);

    globe.pointsData(
      visualStyle === 'beacons' || visualStyle === 'hybrid' ? visibleEvents : []
    );
    globe.ringsData(
      visualStyle === 'beacons'
        ? pulseRings
        : visualStyle === 'hybrid' || visualStyle === 'reticles'
          ? criticalOnly
          : []
    );
    globe.heatmapsData(
      visualStyle === 'hybrid' && visibleEvents.length > 0 ? [visibleEvents] : []
    );
    globe.hexBinPointsData(visualStyle === 'hex' ? visibleEvents : []);
    globe.htmlElementsData(visualStyle === 'reticles' ? visibleEvents.slice(0, 55) : []);
    globe.labelsData(layers.labels ? pulseRings.slice(0, 16) : []);
  }, [visibleEvents, pulseRings, layers.labels, visualStyle]);

  const flyToEvent = (ev) => {
    setSelectedEvent(ev);
    setAutoRotate(false);
    globeRef.current?.pointOfView({ lat: ev.lat, lng: ev.lng, altitude: 0.9 }, 1100);
  };

  const resetCamera = () => {
    setSelectedEvent(null);
    globeRef.current?.pointOfView(GLOBAL_POV, 1000);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* Full-bleed WebGL Globe Canvas */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Overlay UI Shell — flex column prevents header/panel overlap at any screen width */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col p-4 gap-3">
        {/* Top Command Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="pointer-events-auto flex items-center gap-3 bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3.5 py-2 shadow-xl">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft size={14} />
              Home
            </Link>
            <div className="h-4 w-px bg-slate-700" />
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500" />
              </span>
              <span className="font-display font-bold text-sm tracking-tight text-white">
                Global Calamity Feed
              </span>
              <span className="hidden sm:inline text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                USGS · NASA EONET · GDACS
              </span>
            </div>
          </div>

          {/* Feed Layer & View Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-1.5 shadow-xl">
            {[
              { key: 'usgs', label: `USGS (${sources?.usgs?.count ?? 0})`, icon: Radio },
              { key: 'eonet', label: `EONET (${sources?.eonet?.count ?? 0})`, icon: Flame },
              { key: 'gdacs', label: `GDACS (${sources?.gdacs?.count ?? 0})`, icon: ShieldAlert },
              { key: 'labels', label: 'Labels', icon: Layers },
              { key: 'sonar', label: 'Sonar Rings', icon: Layers },
            ].map(({ key, label, icon: IconComp }) => (
              <button
                key={key}
                onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  layers[key]
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800 border border-transparent'
                }`}
              >
                <IconComp size={13} />
                {label}
              </button>
            ))}

            <div className="h-5 w-px bg-slate-700 mx-1" />

            <button
              onClick={() => fetchLiveFeeds(true)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer disabled:opacity-50"
              title="Force refresh live upstream APIs"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
              Refresh
            </button>

            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                autoRotate ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title="Toggle Auto-Rotate"
            >
              <Compass size={14} />
            </button>

            <button
              onClick={() => setThemeMode((m) => (m === 'night' ? 'day' : 'night'))}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Switch Night / Satellite Day"
            >
              {themeMode === 'night' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            <button
              onClick={resetCamera}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Reset Global View"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </header>

        {/* Body Overlay: Left Live Events Panel + Bottom-Right Legend */}
        <div className="flex-1 min-h-0 flex items-start justify-between gap-4">
          <aside className="w-80 max-w-[calc(100vw-2rem)] max-h-full flex flex-col gap-3">
        <div className="pointer-events-auto bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-3.5 shadow-2xl flex flex-col max-h-[62vh]">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Globe2 size={14} className="text-sky-400" />
              Live Calamities ({visibleEvents.length})
            </h2>
            <span className="text-[10px] font-mono text-slate-400">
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
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {errorMsg ? (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              {errorMsg}
            </div>
          ) : isLoading && visibleEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Fetching live feeds from USGS, NASA EONET &amp; GDACS...
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No live events match the active filters.
            </div>
          ) : (
            <div className="space-y-1.5 overflow-y-auto pr-1">
              {visibleEvents.slice(0, 50).map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    onClick={() => flyToEvent(ev)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/95 border-sky-400/60 shadow-md'
                        : 'bg-slate-950/50 border-slate-800 hover:border-slate-600 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide"
                        style={{ color: ev.color }}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ev.color }} />
                        {ev.source} · {ev.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {formatTimeAgo(ev.timestamp)}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white line-clamp-1">{ev.title}</div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin size={11} className="shrink-0" />
                      <span className="truncate">{ev.location}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Live Event Inspector */}
        {selectedEvent && (
          <div className="pointer-events-auto bg-slate-900/92 backdrop-blur-md border border-sky-500/40 rounded-xl p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                style={{
                  color: selectedEvent.color,
                  borderColor: `${selectedEvent.color}55`,
                  backgroundColor: `${selectedEvent.color}18`,
                }}
              >
                {selectedEvent.source} · {selectedEvent.category}
              </span>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                aria-label="Close event details"
              >
                <X size={15} />
              </button>
            </div>

            <h3 className="text-sm font-bold text-white mt-2 leading-snug">{selectedEvent.title}</h3>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <MapPin size={12} />
              {selectedEvent.location} ({selectedEvent.lat.toFixed(2)}°, {selectedEvent.lng.toFixed(2)}°)
            </p>

            <div className="mt-3 pt-2.5 border-t border-slate-800 grid grid-cols-2 gap-2 text-xs">
              <div>
                <div className="text-[10px] uppercase text-slate-500">Reported</div>
                <div className="text-slate-200 font-medium">{formatTimeAgo(selectedEvent.timestamp)}</div>
              </div>
              {selectedEvent.magnitude != null && (
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Magnitude</div>
                  <div className="text-slate-200 font-mono font-bold">
                    {selectedEvent.magnitude}
                    {selectedEvent.magnitudeUnit ? ` ${selectedEvent.magnitudeUnit}` : ''}
                  </div>
                </div>
              )}
              {selectedEvent.depthKm != null && (
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Depth</div>
                  <div className="text-slate-200 font-mono">{selectedEvent.depthKm.toFixed(1)} km</div>
                </div>
              )}
              <div>
                <div className="text-[10px] uppercase text-slate-500">Severity</div>
                <div className="text-slate-200 capitalize font-medium">{selectedEvent.severity}</div>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              {selectedEvent.url && (
                <a
                  href={selectedEvent.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
                >
                  Official Source
                  <ExternalLink size={12} />
                </a>
              )}
              <button
                onClick={resetCamera}
                className="py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                Zoom Out
              </button>
            </div>
          </div>
        )}
          </aside>

          {/* Bottom-Right Style Switcher & Feed Legend */}
          <div className="pointer-events-auto self-end flex flex-col items-end gap-2.5">
            <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1.5 shadow-2xl flex flex-wrap items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">
                Hotspot Style
          {/* Bottom-Right Feed Legend */}
          <div className="pointer-events-auto self-end hidden md:block bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3.5 py-2 shadow-2xl text-[11px]">
            <div className="flex flex-wrap items-center gap-3 text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                USGS Quakes (24h, M2.5+)
              </span>
              {[
                { id: 'beacons', label: 'Flush Beacons + Sonar' },
                { id: 'hybrid', label: 'Heatmap + Beacons' },
                { id: 'reticles', label: 'Tactical Reticles' },
                { id: 'hex', label: 'Flat Hex Grid' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setVisualStyle(st.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    visualStyle === st.id
                      ? 'bg-sky-500 text-slate-950 font-semibold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {st.label}
                </button>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-orange-400" />
                NASA EONET Events
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                GDACS Alerts
              </span>
              <span className="text-slate-500">· Hover any beacon for full details</span>
            </div>

            <div className="hidden md:block bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3.5 py-2 shadow-2xl text-[11px]">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  USGS Quakes (24h, M2.5+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-orange-400" />
                  NASA EONET Events
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  GDACS Alerts
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
