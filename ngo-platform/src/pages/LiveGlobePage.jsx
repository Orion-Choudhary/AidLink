import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Globe from 'globe.gl';
import * as THREE from 'three';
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

// Shared Three.js geometries for GPU InstancedMesh rendering (2 total draw calls!)
const GLOBE_RADIUS = 100;
const NGO_DIAMOND_GEOMETRY = new THREE.OctahedronGeometry(0.75, 0);
const EVENT_BEACON_GEOMETRY = new THREE.SphereGeometry(0.45, 8, 8);
const SHARED_INSTANCED_MATERIAL = new THREE.MeshBasicMaterial({ color: '#ffffff' });

function polar2Cartesian(lat, lng, relAltitude = 0) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((90 - lng) * Math.PI) / 180;
  const r = GLOBE_RADIUS * (1 + relAltitude);
  const phiSin = Math.sin(phi);
  return {
    x: r * phiSin * Math.cos(theta),
    y: r * Math.cos(phi),
    z: r * phiSin * Math.sin(theta),
  };
}

function downsampleRing(ring = [], maxPts = 28) {
  if (ring.length <= maxPts) return ring;
  const step = ring.length / maxPts;
  const sampled = [];
  for (let i = 0; i < maxPts; i++) {
    sampled.push(ring[Math.floor(i * step)]);
  }
  sampled.push(sampled[0]);
  return sampled;
}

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
  const ngoMeshRef = useRef(null);
  const eventMeshRef = useRef(null);
  const ngoDataRef = useRef([]);
  const eventDataRef = useRef([]);
  const [hoverTip, setHoverTip] = useState(null); // { item, x, y }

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
      } catch (_) { }
    });

    es.addEventListener('heartbeat', (e) => {
      try {
        const meta = JSON.parse(e.data);
        if (meta.updatedAt) setUpdatedAt(meta.updatedAt);
        if (meta.sources) setSources(meta.sources);
        setStreamStatus('live');
      } catch (_) { }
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
      } catch (_) { }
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

  // High/critical events + newly arrived SSE deltas get sonar rings (capped at 12 for 60fps)
  const pulseRings = useMemo(() => {
    const base = visibleEvents.filter(
      (ev) => ev.severity === 'critical' || ev.severity === 'high' || (ev.magnitude && ev.magnitude >= 4.8)
    );
    const seen = new Set(base.map((b) => b.id));
    const extras = freshBursts.filter((b) => !seen.has(b.id));
    return [...extras, ...base].slice(0, 12);
  }, [visibleEvents, freshBursts]);

  // Spatially thin overlapping city markers on the 3D globe (max 2 per ~1.5° cell)
  // while keeping all 494+ organizations searchable in the left panel
  const globeNgos = useMemo(() => {
    const cellCounts = new Map();
    const out = [];
    for (const org of visibleNgos) {
      const cell = `${Math.round(org.lat / 1.5)}:${Math.round(org.lng / 1.5)}`;
      const count = cellCounts.get(cell) || 0;
      if (count < 2 || selectedNgo?.id === org.id) {
        out.push(org);
        cellCounts.set(cell, count + 1);
      }
    }
    return out;
  }, [visibleNgos, selectedNgo]);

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

  function signedRingArea(ring = []) {
    let sum = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x0, y0] = ring[i];
      const [x1, y1] = ring[(i + 1) % ring.length];
      sum += x0 * y1 - x1 * y0;
    }
    return sum / 2;
  }

  function isBoundedRing(ring = []) {
    if (ring.length < 3) return false;
    let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
    return maxLng - minLng < 30 && maxLat - minLat < 30;
  }

  function normalizePolygonGeometry(geom) {
    if (!geom || !geom.coordinates) return null;
    if (geom.type === 'Polygon') {
      const outer = geom.coordinates[0];
      if (!isBoundedRing(outer)) return null;
      // three-globe / d3-geo expects clockwise outer rings (negative signed area)
      const fixed = geom.coordinates.map((ring, idx) => {
        const simplified = downsampleRing(ring, 28);
        const area = signedRingArea(simplified);
        if (idx === 0) return area > 0 ? [...simplified].reverse() : simplified;
        return area < 0 ? [...simplified].reverse() : simplified;
      });
      return { ...geom, coordinates: fixed };
    }
    if (geom.type === 'MultiPolygon') {
      const validPolys = geom.coordinates
        .filter((poly) => isBoundedRing(poly[0]))
        .map((poly) =>
          poly.map((ring, idx) => {
            const simplified = downsampleRing(ring, 28);
            const area = signedRingArea(simplified);
            if (idx === 0) return area > 0 ? [...simplified].reverse() : simplified;
            return area < 0 ? [...simplified].reverse() : simplified;
          })
        );
      if (validPolys.length === 0) return null;
      return { ...geom, coordinates: validPolys };
    }
    return null;
  }

  // Severe weather polygon footprints (from US NWS, normalized for three-globe winding)
  const alertPolygons = useMemo(() => {
    if (!layers.tracks) return [];
    const out = [];
    for (const ev of visibleEvents) {
      if (!ev.polygon || !ev.polygon.coordinates) continue;
      const normalized = normalizePolygonGeometry(ev.polygon);
      if (!normalized) continue;
      out.push({
        id: ev.id,
        geometry: normalized,
        color: ev.color || '#38BDF8',
        event: ev,
      });
    }
    return out;
  }, [visibleEvents, layers.tracks]);

  // Initialize Globe.GL WebGL scene once (using GPU InstancedMesh layers for locked 60fps)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Pause global Lenis RAF loop so it doesn't compete with WebGL globe spinning
    window.__lenis?.stop();

    const tex = EARTH_TEXTURES.night;
    const globe = Globe()(el)
      .globeImageUrl(tex.globe)
      .backgroundImageUrl(tex.sky)
      .showAtmosphere(true)
      .atmosphereColor(tex.atmosphere)
      .atmosphereAltitude(0.1)
      .enablePointerInteraction(false)
      .width(el.clientWidth)
      .height(el.clientHeight)
      // Delicate surface sonar rings (capped at 12)
      .ringLat('lat')
      .ringLng('lng')
      .ringAltitude(0.008)
      .ringColor((d) => (t) => {
        const hex = d.color || '#38BDF8';
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${Math.max(0, (1 - t) * 0.7).toFixed(2)})`;
      })
      .ringMaxRadius((d) => (d.severity === 'critical' ? 3.2 : 2.0))
      .ringPropagationSpeed((d) => (d.severity === 'critical' ? 1.8 : 1.2))
      .ringRepeatPeriod((d) => (d.severity === 'critical' ? 1400 : 2200))
      // NASA EONET storm & wildfire progression paths
      .pathPoints('coords')
      .pathPointLat((p) => p[0])
      .pathPointLng((p) => p[1])
      .pathPointAlt(0.006)
      .pathColor((d) => d.color)
      .pathStroke(1.5)
      .pathDashLength(0.25)
      .pathDashGap(0.12)
      .pathDashAnimateTime(3500)
      // Simplified NWS storm alert polygons (clockwise winding)
      .polygonGeoJsonGeometry('geometry')
      .polygonAltitude(0.002)
      .polygonCapColor((d) => `${d.color}38`)
      .polygonSideColor(() => 'rgba(0,0,0,0)')
      .polygonStrokeColor((d) => d.color);

    globe.pointOfView(GLOBAL_POV, 0);
    const controls = globe.controls();
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    globe.renderer()?.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    // Add 2 GPU InstancedMeshes directly to scene (1 draw call for all NGOs + 1 for all Calamities)
    const scene = globe.scene();
    const ngoMesh = new THREE.InstancedMesh(NGO_DIAMOND_GEOMETRY, SHARED_INSTANCED_MATERIAL, 600);
    ngoMesh.count = 0;
    ngoMesh.frustumCulled = false;
    scene.add(ngoMesh);
    ngoMeshRef.current = ngoMesh;

    const eventMesh = new THREE.InstancedMesh(EVENT_BEACON_GEOMETRY, SHARED_INSTANCED_MATERIAL, 600);
    eventMesh.count = 0;
    eventMesh.frustumCulled = false;
    scene.add(eventMesh);
    eventMeshRef.current = eventMesh;

    globeRef.current = globe;

    // Lightweight 2-object Raycaster (throttled & paused while spinning/dragging)
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let isDragging = false;
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const onControlStart = () => {
      isDragging = true;
      setHoverTip(null);
    };
    const onControlEnd = () => {
      isDragging = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const pickTarget = (clientX, clientY) => {
      const rect = el.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, globe.camera());

      const targets = [];
      if (ngoMesh.count > 0) targets.push(ngoMesh);
      if (eventMesh.count > 0) targets.push(eventMesh);
      if (targets.length === 0) return null;

      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      if (hit.object === ngoMesh && hit.instanceId != null) {
        return { kind: 'ngo', data: ngoDataRef.current[hit.instanceId] };
      }
      if (hit.object === eventMesh && hit.instanceId != null) {
        return { kind: 'event', data: eventDataRef.current[hit.instanceId] };
      }
      return null;
    };

    const onPointerMove = (e) => {
      if (isDragging) return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      const hit = pickTarget(e.clientX, e.clientY);
      if (hit?.data) {
        el.style.cursor = 'pointer';
        setHoverTip({ kind: hit.kind, item: hit.data, x: e.clientX, y: e.clientY });
      } else {
        el.style.cursor = 'grab';
        setHoverTip(null);
      }
    };

    const onPointerDown = (e) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 5) return; // drag ended, not a click
      const hit = pickTarget(e.clientX, e.clientY);
      if (!hit?.data) return;

      if (hit.kind === 'ngo') {
        setSelectedNgo(hit.data);
        setSelectedEvent(null);
      } else {
        setSelectedEvent(hit.data);
        setSelectedNgo(null);
      }
      setAutoRotate(false);
      globe.pointOfView({ lat: hit.data.lat, lng: hit.data.lng, altitude: 0.9 }, 900);
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerdown', onPointerDown, { passive: true });
    el.addEventListener('pointerup', onPointerUp, { passive: true });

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
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerup', onPointerUp);
      scene.remove(ngoMesh);
      scene.remove(eventMesh);
      ngoMesh.dispose();
      eventMesh.dispose();
      window.__lenis?.start();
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

  // Update GPU InstancedMeshes + rings/paths/polygons
  useEffect(() => {
    const globe = globeRef.current;
    const ngoMesh = ngoMeshRef.current;
    const eventMesh = eventMeshRef.current;
    if (!globe || !ngoMesh || !eventMesh) return;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    // Update NGO Diamonds InstancedMesh
    const ngosToDraw = globeNgos.slice(0, 600);
    ngoDataRef.current = ngosToDraw;
    ngoMesh.count = ngosToDraw.length;
    for (let i = 0; i < ngosToDraw.length; i++) {
      const org = ngosToDraw[i];
      const pos = polar2Cartesian(org.lat, org.lng, 0.015);
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.lookAt(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      ngoMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.set(org.color || '#0E632D');
      ngoMesh.setColorAt(i, tmpColor);
    }
    ngoMesh.instanceMatrix.needsUpdate = true;
    if (ngoMesh.instanceColor) ngoMesh.instanceColor.needsUpdate = true;
    ngoMesh.computeBoundingSphere();

    // Update Calamity Beacons InstancedMesh
    const eventsToDraw = visibleEvents.slice(0, 600);
    eventDataRef.current = eventsToDraw;
    eventMesh.count = eventsToDraw.length;
    for (let i = 0; i < eventsToDraw.length; i++) {
      const ev = eventsToDraw[i];
      const pos = polar2Cartesian(ev.lat, ev.lng, 0.005);
      const s =
        (ev.severity === 'critical' ? 1.45 : ev.severity === 'high' ? 1.15 : 0.85) *
        (ev.ageFactor || 1);
      dummy.position.set(pos.x, pos.y, pos.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      eventMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.set(ev.color || '#F59E0B');
      eventMesh.setColorAt(i, tmpColor);
    }
    eventMesh.instanceMatrix.needsUpdate = true;
    if (eventMesh.instanceColor) eventMesh.instanceColor.needsUpdate = true;
    eventMesh.computeBoundingSphere();

    globe.ringsData(layers.sonar ? pulseRings : []);
    globe.pathsData(stormPaths);
    globe.polygonsData(alertPolygons);
  }, [visibleEvents, globeNgos, pulseRings, stormPaths, alertPolygons, layers.sonar]);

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

      {/* Single Lightweight Floating Hover Tooltip */}
      {hoverTip && (
        <div
          className="pointer-events-none fixed z-30 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl px-3 py-2.5 shadow-xl text-gray-900 max-w-[260px]"
          style={{ left: hoverTip.x + 14, top: hoverTip.y - 12 }}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: hoverTip.item.color }}
            >
              {hoverTip.kind === 'ngo' ? hoverTip.item.kind : hoverTip.item.category}
            </span>
            {hoverTip.kind === 'event' && (
              <span className="text-[10px] font-mono text-gray-400">
                {formatTimeAgo(hoverTip.item.timestamp)}
              </span>
            )}
          </div>
          <div className="text-xs font-semibold text-gray-900 leading-snug">
            {hoverTip.kind === 'ngo' ? hoverTip.item.name : hoverTip.item.title}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5 truncate">
            {hoverTip.kind === 'ngo' ? `HQ: ${hoverTip.item.hq}` : hoverTip.item.location}
          </div>
        </div>
      )}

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
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${streamStatus === 'live' ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${streamStatus === 'live' ? 'bg-emerald-600' : 'bg-amber-500'
                    }`}
                />
              </span>
            </div>
          </div>

          {/* Compact View & Layer Controls */}
          <div className="pointer-events-auto relative flex items-center gap-1.5 bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl p-1.5 shadow-lg">
            <button
              onClick={() => setLayersOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${layersOpen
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
              className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${autoRotate ? 'bg-emerald-50 text-[#0e632d]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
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
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${layers[key]
                        ? 'bg-emerald-50 text-[#0e632d] font-semibold'
                        : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                      }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <IconComp size={13} />
                      {label}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${layers[key] ? 'bg-[#0e632d]' : 'bg-gray-300'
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
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${activePanelTab === 'ngos'
                      ? 'bg-white text-[#0e632d] shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  <Building2 size={12} />
                  NGOs ({visibleNgos.length})
                </button>
                <button
                  onClick={() => setActivePanelTab('calamities')}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${activePanelTab === 'calamities'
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
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${ngoKindFilter === k.id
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
                            className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${isSelected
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
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${categoryFilter === cat.id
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
                            className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${isSelected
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
