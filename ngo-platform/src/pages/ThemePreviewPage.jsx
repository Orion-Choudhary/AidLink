import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  Flame,
  Users,
  HeartHandshake,
  ArrowUpRight,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Layers,
  ArrowLeft,
  ChevronRight,
  TrendingUp,
  FileCheck,
  Building2
} from 'lucide-react';

const PALETTES = {
  emerald: {
    id: 'emerald',
    name: 'Palette A: Verified Institutional Emerald',
    subtitle: 'AidLink Anchor · WCAG AAA (7.39:1)',
    badge: 'Recommended for UN / Red Cross Level Trust',
    description:
      'Retains AidLink\'s iconic #0e632d base green while elevating it with crisp slate neutrals, mint-whisper container surfaces, and crimson crisis alerts. Gives supreme institutional credibility and audit-readiness.',
    tokens: {
      brand: '#0e632d',
      brandDark: '#073c1a',
      brandHover: '#0a4d23',
      brandLight: '#eaf6ee',
      brandBorder: '#b8e2c5',
      accentCrisis: '#dc2626',
      accentCrisisBg: '#fef2f2',
      accentCrisisBorder: '#fecaca',
      accentAmber: '#d97706',
      accentAmberBg: '#fffbeb',
      bgPage: '#f8fafc',
      bgCard: '#ffffff',
      borderSubtle: '#e2e8f0',
      textPrimary: '#0f172a',
      textSecondary: '#475569',
      textFaint: '#94a3b8',
    },
    metrics: {
      contrastWhite: '7.39:1',
      wcagRating: 'AAA Normal Text',
      apcaScore: 'Lc 85 (High Legibility)',
      psychology: 'Public Trust, Resilience, Verification',
    }
  },
  teal: {
    id: 'teal',
    name: 'Palette B: Rapid Crisis Marine Teal',
    subtitle: 'Command & Telemetry · WCAG AA (5.47:1)',
    badge: 'High-Tech Emergency Operations Room',
    description:
      'Shifts the base green towards a deep maritime emergency teal (#0f766e) paired with beacon coral (#ea580c) and glacial cyan surfaces. Evokes live satellite telemetry, coast guard, and rapid airborne logistics.',
    tokens: {
      brand: '#0f766e',
      brandDark: '#115e59',
      brandHover: '#0d655f',
      brandLight: '#f0fdfa',
      brandBorder: '#99f6e4',
      accentCrisis: '#ea580c',
      accentCrisisBg: '#fff7ed',
      accentCrisisBorder: '#fed7aa',
      accentAmber: '#f59e0b',
      accentAmberBg: '#fffbeb',
      bgPage: '#f4f4f5',
      bgCard: '#ffffff',
      borderSubtle: '#e4e4e7',
      textPrimary: '#09090b',
      textSecondary: '#52525b',
      textFaint: '#a1a1aa',
    },
    metrics: {
      contrastWhite: '5.47:1',
      wcagRating: 'AA Normal / AAA Large',
      apcaScore: 'Lc 77 (Solid Readability)',
      psychology: 'Swift Action, Logistics, Technology',
    }
  },
  earthy: {
    id: 'earthy',
    name: 'Palette C: Humanitarian Forest & Sun Gold',
    subtitle: 'Grassroots Community · WCAG AAA (7.12:1)',
    badge: 'Humanitarian Care & Rehabilitation',
    description:
      'Deep evergreen (#1e5631) anchored by solar gold (#d97706) and soothing sage surfaces (#edf2f1). Emphasizes human recovery, community volunteer empowerment, shelter restoration, and long-term hope.',
    tokens: {
      brand: '#1e5631',
      brandDark: '#143c22',
      brandHover: '#184728',
      brandLight: '#edf2f1',
      brandBorder: '#cad5cf',
      accentCrisis: '#c2410c',
      accentCrisisBg: '#fff7ed',
      accentCrisisBorder: '#fed7aa',
      accentAmber: '#d97706',
      accentAmberBg: '#fef3c7',
      bgPage: '#fafaf9',
      bgCard: '#ffffff',
      borderSubtle: '#e7e5e4',
      textPrimary: '#1c1917',
      textSecondary: '#57534e',
      textFaint: '#a8a29e',
    },
    metrics: {
      contrastWhite: '7.12:1',
      wcagRating: 'AAA Normal Text',
      apcaScore: 'Lc 83 (High Legibility)',
      psychology: 'Warmth, Rehabilitation, Solidarity',
    }
  }
};

export default function ThemePreviewPage() {
  const [selectedTheme, setSelectedTheme] = useState('emerald');
  const theme = PALETTES[selectedTheme];
  const t = theme.tokens;

  return (
    <div
      style={{
        backgroundColor: t.bgPage,
        color: t.textPrimary,
        minHeight: '100vh',
        fontFamily: 'Inter, system-ui, sans-serif',
        transition: 'background-color 0.25s ease'
      }}
    >
      {/* 1. TOP CONTROL BAR FOR COLOR SELECTION */}
      <nav
        style={{
          backgroundColor: '#0f172a',
          color: '#ffffff',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          padding: '12px 24px',
        }}
      >
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link
              to="/dashboard"
              style={{
                color: '#94a3b8',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                textDecoration: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255,255,255,0.06)'
              }}
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </Link>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 700, fontSize: '15px', color: '#ffffff' }}>AidLink Brand Architecture</span>
                <span style={{ fontSize: '11px', backgroundColor: 'rgba(255,255,255,0.15)', padding: '2px 8px', borderRadius: '12px', color: '#38bdf8' }}>
                  Powered by @colorsandfonts/mcp
                </span>
              </div>
              <p style={{ fontSize: '11.5px', color: '#94a3b8', margin: 0 }}>
                Live side-by-side color evaluation for disaster relief & NGO mission alignment
              </p>
            </div>
          </div>

          {/* Theme Selector Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {Object.values(PALETTES).map((p) => {
              const active = selectedTheme === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedTheme(p.id)}
                  style={{
                    backgroundColor: active ? p.tokens.brand : 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                    border: active ? `2px solid #ffffff` : '1px solid rgba(255,255,255,0.15)',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                    boxShadow: active ? `0 0 15px ${p.tokens.brand}` : 'none'
                  }}
                >
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: p.tokens.brand,
                      border: '1.5px solid #ffffff'
                    }}
                  />
                  <span>{p.name.split(':')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* 2. PALETTE SUMMARY & ACCESSIBILITY SPECIFICATIONS */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 24px 0' }}>
        <div
          style={{
            backgroundColor: t.bgCard,
            border: `1px solid ${t.borderSubtle}`,
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            marginBottom: '24px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ flex: '1 1 500px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <span
                  style={{
                    backgroundColor: t.brandLight,
                    color: t.brand,
                    border: `1px solid ${t.brandBorder}`,
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: '999px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}
                >
                  {theme.badge}
                </span>
                <span style={{ fontSize: '13px', color: t.textSecondary, fontWeight: 500 }}>
                  {theme.subtitle}
                </span>
              </div>
              <h1 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 8px 0', color: t.textPrimary }}>
                {theme.name}
              </h1>
              <p style={{ fontSize: '14px', lineHeight: 1.6, color: t.textSecondary, margin: 0, maxWidth: '800px' }}>
                {theme.description}
              </p>
            </div>

            {/* MCP Accessibility Swatches */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <div
                style={{
                  padding: '12px 16px',
                  backgroundColor: t.brandLight,
                  border: `1px solid ${t.brandBorder}`,
                  borderRadius: '12px',
                  minWidth: '130px'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 600, color: t.textSecondary, textTransform: 'uppercase' }}>
                  Base Contrast
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: t.brand, marginTop: '2px' }}>
                  {theme.metrics.contrastWhite}
                </div>
                <div style={{ fontSize: '11.5px', color: t.brand, fontWeight: 600 }}>
                  {theme.metrics.wcagRating}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 16px',
                  backgroundColor: t.bgPage,
                  border: `1px solid ${t.borderSubtle}`,
                  borderRadius: '12px',
                  minWidth: '130px'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 600, color: t.textSecondary, textTransform: 'uppercase' }}>
                  APCA Score
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: t.textPrimary, marginTop: '2px' }}>
                  {theme.metrics.apcaScore.split(' ')[0]}
                </div>
                <div style={{ fontSize: '11.5px', color: t.textSecondary }}>
                  {theme.metrics.apcaScore.split('(')[1]?.replace(')', '') || 'Legible'}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 16px',
                  backgroundColor: t.bgPage,
                  border: `1px solid ${t.borderSubtle}`,
                  borderRadius: '12px',
                  minWidth: '160px'
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 600, color: t.textSecondary, textTransform: 'uppercase' }}>
                  Psychological Tone
                </div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: t.textPrimary, marginTop: '4px' }}>
                  {theme.metrics.psychology}
                </div>
              </div>
            </div>
          </div>

          {/* Color Tokens Strip */}
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: `1px solid ${t.borderSubtle}`, display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: t.textSecondary }}>Key Color Tokens:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500 }}>
                <span style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: t.brand, border: '1px solid rgba(0,0,0,0.1)' }} />
                <span>Brand ({t.brand})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500 }}>
                <span style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: t.brandLight, border: `1px solid ${t.brandBorder}` }} />
                <span>Surface ({t.brandLight})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500 }}>
                <span style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: t.accentCrisis, border: '1px solid rgba(0,0,0,0.1)' }} />
                <span>Crisis Alert ({t.accentCrisis})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500 }}>
                <span style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: t.accentAmber, border: '1px solid rgba(0,0,0,0.1)' }} />
                <span>Warning ({t.accentAmber})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 500 }}>
                <span style={{ width: '16px', height: '16px', borderRadius: '4px', backgroundColor: t.textPrimary, border: '1px solid rgba(0,0,0,0.1)' }} />
                <span>Primary Text ({t.textPrimary})</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. LIVE SAMPLE DASHBOARD PAGE */}
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px 60px' }}>
        {/* Mock Topbar Navigation */}
        <div
          style={{
            backgroundColor: t.bgCard,
            border: `1px solid ${t.borderSubtle}`,
            borderRadius: '16px 16px 0 0',
            padding: '16px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `1px solid ${t.borderSubtle}`
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: t.brand,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '18px'
              }}
            >
              A
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: t.textPrimary }}>AidLink Command Portal</div>
              <div style={{ fontSize: '12px', color: t.textSecondary }}>Mission Control & Transparency Ledger</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              style={{
                backgroundColor: t.brandLight,
                color: t.brand,
                border: `1px solid ${t.brandBorder}`,
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <FileCheck size={14} /> Audit Ledger
            </button>
            <button
              style={{
                backgroundColor: t.brand,
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <HeartHandshake size={15} /> Dispatch Aid
            </button>
          </div>
        </div>

        {/* Dashboard Body */}
        <div
          style={{
            backgroundColor: t.bgCard,
            border: `1px solid ${t.borderSubtle}`,
            borderTop: 'none',
            borderRadius: '0 0 16px 16px',
            padding: '32px 28px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
          }}
        >
          {/* Header Greeting */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '28px', fontWeight: 800, margin: 0, color: t.textPrimary }}>
                  Operational Overview
                </h2>
                <span
                  style={{
                    backgroundColor: t.brandLight,
                    color: t.brand,
                    border: `1px solid ${t.brandBorder}`,
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <ShieldCheck size={12} /> VERIFIED DISASTER SYSTEM
                </span>
              </div>
              <p style={{ fontSize: '14px', color: t.textSecondary, marginTop: '4px' }}>
                Real-time mobilization status across active disaster zones and frontline response teams.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '12px', color: t.textSecondary, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} /> Telemetry Synced: Just now
              </span>
            </div>
          </div>

          {/* Metric Cards Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            {/* Stat 1 */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '12px',
                padding: '20px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: t.textSecondary, fontSize: '13px', fontWeight: 600 }}>
                <span>Active Relief Missions</span>
                <Flame size={18} style={{ color: t.accentCrisis }} />
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: t.textPrimary, marginTop: '8px' }}>
                14
              </div>
              <div style={{ fontSize: '12px', color: t.accentCrisis, fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: t.accentCrisis }} />
                3 Critical Flooding Zones
              </div>
            </div>

            {/* Stat 2 */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '12px',
                padding: '20px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: t.textSecondary, fontSize: '13px', fontWeight: 600 }}>
                <span>Certified Responders</span>
                <Users size={18} style={{ color: t.brand }} />
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: t.textPrimary, marginTop: '8px' }}>
                1,280
              </div>
              <div style={{ fontSize: '12px', color: t.brand, fontWeight: 600, marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <TrendingUp size={13} /> +84 Deployed this week
              </div>
            </div>

            {/* Stat 3 */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '12px',
                padding: '20px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: t.textSecondary, fontSize: '13px', fontWeight: 600 }}>
                <span>Relief Funds Dispatched</span>
                <HeartHandshake size={18} style={{ color: t.brand }} />
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: t.brand, marginTop: '8px' }}>
                ₹48,50,000
              </div>
              <div style={{ fontSize: '12px', color: t.textSecondary, marginTop: '4px' }}>
                100% On-chain Verified Receipts
              </div>
            </div>

            {/* Stat 4 */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '12px',
                padding: '20px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: t.textSecondary, fontSize: '13px', fontWeight: 600 }}>
                <span>Community Training</span>
                <CheckCircle2 size={18} style={{ color: t.accentAmber }} />
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: t.textPrimary, marginTop: '8px' }}>
                36 Workshops
              </div>
              <div style={{ fontSize: '12px', color: t.accentAmber, fontWeight: 600, marginTop: '4px' }}>
                Next: Flood Safety in 48h
              </div>
            </div>
          </div>

          {/* Critical Mission Alert Banner */}
          <div
            style={{
              backgroundColor: t.accentCrisisBg,
              border: `1px solid ${t.accentCrisisBorder}`,
              borderRadius: '12px',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '32px',
              flexWrap: 'wrap',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span
                style={{
                  backgroundColor: t.accentCrisis,
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: '4px',
                  letterSpacing: '0.5px'
                }}
              >
                CRITICAL RELIEF
              </span>
              <div>
                <strong style={{ fontSize: '14px', color: '#991b1b' }}>
                  Brahmaputra Basin Flash Floods — Sector 4 Emergency Evacuation
                </strong>
                <p style={{ fontSize: '12px', color: '#7f1d1d', margin: '2px 0 0 0' }}>
                  240 families cut off near Majuli. Immediate boat relays and drinking water purification sachets required.
                </p>
              </div>
            </div>
            <button
              style={{
                backgroundColor: t.accentCrisis,
                color: '#ffffff',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              Coordinate Dispatch <ArrowUpRight size={14} />
            </button>
          </div>

          {/* Split Content: Active Missions + Training Workshop Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
            {/* Left Card: Active Relief Deployment */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '14px',
                padding: '24px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: t.textPrimary }}>
                  Active Mission Deployment
                </h3>
                <span
                  style={{
                    backgroundColor: t.brandLight,
                    color: t.brand,
                    border: `1px solid ${t.brandBorder}`,
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px'
                  }}
                >
                  On Ground
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    backgroundColor: t.bgCard,
                    border: `1px solid ${t.borderSubtle}`,
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: t.textPrimary }}>
                      Kerala Landslide First Response
                    </div>
                    <div style={{ fontSize: '12px', color: t.textSecondary, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: t.brand }} /> Wayanad District
                      </span>
                      <span>·</span>
                      <span>By Sahayata Foundation</span>
                    </div>
                  </div>
                  <button
                    style={{
                      backgroundColor: t.brandLight,
                      color: t.brand,
                      border: `1px solid ${t.brandBorder}`,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Details
                  </button>
                </div>

                <div
                  style={{
                    backgroundColor: t.bgCard,
                    border: `1px solid ${t.borderSubtle}`,
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: t.textPrimary }}>
                      Odisha Cyclone Shelter Medical Camp
                    </div>
                    <div style={{ fontSize: '12px', color: t.textSecondary, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: t.brand }} /> Puri Coast
                      </span>
                      <span>·</span>
                      <span>By Red Cross Alliance</span>
                    </div>
                  </div>
                  <button
                    style={{
                      backgroundColor: t.brandLight,
                      color: t.brand,
                      border: `1px solid ${t.brandBorder}`,
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>

            {/* Right Card: Simplified Community Workshop Card */}
            <div
              style={{
                backgroundColor: t.bgPage,
                border: `1px solid ${t.borderSubtle}`,
                borderRadius: '14px',
                padding: '24px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: t.textPrimary }}>
                  Community Workshop
                </h3>
                <span
                  style={{
                    backgroundColor: t.brandLight,
                    color: t.brand,
                    border: `1px solid ${t.brandBorder}`,
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px'
                  }}
                >
                  Training
                </span>
              </div>

              <div
                style={{
                  backgroundColor: t.bgCard,
                  border: `1px solid ${t.borderSubtle}`,
                  borderRadius: '10px',
                  padding: '16px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: t.textPrimary }}>
                    Trauma First Aid & Water Rescue Certification
                  </h4>
                  <span style={{ fontSize: '11.5px', color: t.textSecondary, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={12} style={{ color: t.brand }} /> Patna, Bihar
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: t.brand, fontWeight: 600, marginBottom: '12px' }}>
                  Organized by Disaster Response Corps
                </div>

                <div
                  style={{
                    backgroundColor: t.bgPage,
                    border: `1px solid ${t.borderSubtle}`,
                    borderRadius: '8px',
                    padding: '8px 12px',
                    fontSize: '12px',
                    color: t.textSecondary,
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Calendar size={13} style={{ color: t.brand }} />
                  <span>Saturday, Nov 21 · 10:00 AM - 4:00 PM</span>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    style={{
                      flex: 1,
                      backgroundColor: t.bgPage,
                      color: t.textPrimary,
                      border: `1px solid ${t.borderSubtle}`,
                      padding: '8px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    View Details
                  </button>
                  <button
                    style={{
                      flex: 1,
                      backgroundColor: t.brand,
                      color: '#ffffff',
                      border: 'none',
                      padding: '8px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Register
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

