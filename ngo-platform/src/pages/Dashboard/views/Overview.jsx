import React, { useMemo, useState } from 'react';
import {
  Flag,
  Users,
  UserCheck,
  ShieldCheck,
  FileWarning,
  MapPin,
  CheckCircle2,
  Download,
  PlusCircle,
} from 'lucide-react';
import StatusBadge from '../../../components/Dashboard/StatusBadge';
import { fmtDate, fmtINR, daysAgo, initials } from '../../../data/mockData';

function formatAuditTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTimelineTone(action = '') {
  const lower = action.toLowerCase();
  if (lower.includes('expense') || lower.includes('audit') || lower.includes('fund')) {
    return { border: '#D97706', tint: '#FFFBEB' };
  }
  if (lower.includes('distribution') || lower.includes('activity') || lower.includes('medical') || lower.includes('relief')) {
    return { border: '#0D9488', tint: '#F0FDFA' };
  }
  return { border: '#14532D', tint: '#DCFCE7' };
}

function ReachAreaSparkline({ points }) {
  const safe = points.length >= 2 ? points : [0, points[0] || 1];
  const w = 86;
  const h = 34;
  const pad = 3;
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const step = (w - pad * 2) / Math.max(safe.length - 1, 1);
  const coords = safe.map((v, i) => ({
    x: pad + i * step,
    y: h - pad - ((v - min) / span) * (h - pad * 2),
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${h} L${coords[0].x.toFixed(1)},${h} Z`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id="opsReachGrad" x1="0" y1="0" x2="0" y2={h} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D9488" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#opsReachGrad)" />
      <path d={linePath} stroke="#0D9488" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r="2.5" fill="#0D9488" />
    </svg>
  );
}

export default function Overview({
  campaigns = [],
  volunteers = [],
  expenses = [],
  donations = [],
  onNav,
  onNavCampaign,
  onOpenNewWorkshopModal,
  onShowToast,
}) {
  const [actFilter, setActFilter] = useState('all');

  const activeCampaigns = campaigns.filter((c) => c.status === 'active');
  const draftCampaigns = campaigns.filter((c) => c.status === 'draft');
  const totalHouseholds = activeCampaigns.reduce(
    (s, c) => s + (Number(c.beneficiaries?.householdsReached) || 0),
    0
  );
  const totalTargetHouseholds = activeCampaigns.reduce(
    (s, c) => s + (Number(c.targetHouseholds) || 0),
    0
  );
  const pendingVols = volunteers.filter((v) => (v.status || '').toLowerCase() === 'pending');
  const missingEv = expenses.filter((e) => e.status === 'missing_evidence');

  const totalExpensesAmt = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalDonationsAmt = useMemo(() => {
    if (Array.isArray(donations) && donations.length > 0) {
      return donations.reduce((s, d) => s + (Number(d.amount) || 0), 0);
    }
    return campaigns.reduce(
      (s, c) => s + (c.donations || []).reduce((sub, d) => sub + (Number(d.amount) || 0), 0),
      0
    );
  }, [donations, campaigns]);

  const fundUtilPct =
    totalDonationsAmt > 0 ? Math.min(Math.round((totalExpensesAmt / totalDonationsAmt) * 100), 100) : 0;
  const documentedExpCount = expenses.filter((e) => e.evidenceLinked || e.evidence_linked || e.status === 'verified').length;
  const evidenceCovPct =
    expenses.length > 0 ? Math.round((documentedExpCount / expenses.length) * 100) : 100;

  const overdueUpdates = activeCampaigns
    .map((c) => ({ c, days: daysAgo(c.lastUpdatePublished) }))
    .filter((x) => x.days !== null && x.days > 14);

  const upcomingActivities = useMemo(() => {
    const base = campaigns
      .flatMap((c) =>
        (c.activities || []).map((a) => ({ ...a, campaignId: c.id, campaignName: c.name }))
      )
      .filter((a) => a.status === 'scheduled' || a.status === 'in_progress')
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    if (actFilter === 'all') return base.slice(0, 6);
    return base.filter((a) => a.status === actFilter).slice(0, 6);
  }, [campaigns, actFilter]);

  const recentActivity = useMemo(
    () =>
      campaigns
        .flatMap((c) => (c.audit || []).map((a) => ({ ...a, campaignName: c.name, campaignId: c.id })))
        .sort((a, b) => new Date(b.ts) - new Date(a.ts))
        .slice(0, 6),
    [campaigns]
  );

  // Triage items
  const attentionItems = [];
  pendingVols.slice(0, 3).forEach((v) => {
    attentionItems.push({
      id: `vol-${v.id}`,
      initials: initials(v.name || 'V'),
      title: v.name || 'Volunteer applicant',
      sub: `${v.role || 'Field Volunteer'}${v.campaignName ? ` · ${v.campaignName}` : ''}`,
      actionLabel: 'Review',
      onAction: () => onNav('volunteers'),
    });
  });
  missingEv.slice(0, 2).forEach((e) => {
    attentionItems.push({
      id: `exp-${e.id}`,
      initials: '₹',
      title: `Receipt missing — ${fmtINR(e.amount)}`,
      sub: `${e.category}${e.campaignName ? ` · ${e.campaignName}` : ''}`,
      actionLabel: 'Open',
      onAction: () => onNavCampaign(e.campaignId, 'expenses'),
    });
  });
  overdueUpdates.slice(0, 2).forEach((o) => {
    attentionItems.push({
      id: `upd-${o.c.id}`,
      initials: '!',
      title: `Update overdue (${o.days}d)`,
      sub: o.c.name,
      actionLabel: 'Update',
      onAction: () => onNavCampaign(o.c.id, 'updates'),
    });
  });

  const handleExportCsv = () => {
    const header = ['Campaign', 'Category', 'Vendor', 'Amount (INR)', 'Date', 'Status'];
    const rows = expenses.map((e) => [
      e.campaignName || '',
      e.category || '',
      e.vendor || '',
      e.amount || 0,
      e.date || '',
      e.status || '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aidlink-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast?.('Audit ledger CSV downloaded.');
  };

  const reachPoints = activeCampaigns.length
    ? [
        Math.round(totalHouseholds * 0.28),
        Math.round(totalHouseholds * 0.52),
        Math.round(totalHouseholds * 0.76),
        totalHouseholds,
      ]
    : [0, 0];

  return (
    <div>
      {/* 1. 4-Card KPI Bento Row */}
      <section className="ops-kpi-grid">
        {/* KPI 1: Active campaigns */}
        <div
          className="bento-card bento-interactive ops-kpi-tile row-clickable"
          onClick={() => onNav('campaigns')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-soft)' }}>Active campaigns</span>
            <div className="kpi-icon-badge" style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#DCFCE7', color: '#14532D' }}>
              <Flag size={16} />
            </div>
          </div>
          <div className="ops-kpi-num">{activeCampaigns.length}</div>
          <div className="ops-kpi-foot">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: '#14532D' }}>
              <span className="ops-live-dot" style={{ color: '#16A34A' }} />
              {activeCampaigns.length} Live
            </span>
            <span style={{ padding: '2px 7px', borderRadius: '6px', background: '#F5F4EF', border: '1px solid var(--border)', fontSize: '11px', fontWeight: 600 }}>
              {draftCampaigns.length} in draft
            </span>
          </div>
        </div>

        {/* KPI 2: Households reached */}
        <div className="bento-card bento-interactive ops-kpi-tile">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-soft)' }}>Households reached</span>
            <div className="kpi-icon-badge" style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#F0FDFA', color: '#0D9488' }}>
              <Users size={16} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px' }}>
            <div className="ops-kpi-num">{totalHouseholds.toLocaleString('en-IN')}</div>
            <ReachAreaSparkline points={reachPoints} />
          </div>
          <div className="ops-kpi-foot">
            <span>Target {totalTargetHouseholds.toLocaleString('en-IN')}</span>
            <span style={{ fontWeight: 600, color: '#14532D' }}>
              {totalTargetHouseholds > 0 ? `${Math.round((totalHouseholds / totalTargetHouseholds) * 100)}%` : '0%'}
            </span>
          </div>
        </div>

        {/* KPI 3: Pending volunteer review */}
        <div
          className={`${pendingVols.length > 0 ? 'bento-amber' : 'bento-card bento-interactive'} ops-kpi-tile row-clickable`}
          onClick={() => onNav('volunteers')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-soft)' }}>Pending volunteer review</span>
            <div
              className="kpi-icon-badge"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: pendingVols.length > 0 ? '#FEF3C7' : '#ECFDF5',
                color: pendingVols.length > 0 ? '#D97706' : '#15803D',
              }}
            >
              <UserCheck size={16} />
            </div>
          </div>
          <div
            className="ops-kpi-num"
            style={{ color: pendingVols.length > 0 ? '#D97706' : 'var(--ink)' }}
          >
            {pendingVols.length}
          </div>
          <div
            className="ops-kpi-foot"
            style={{ borderTopColor: pendingVols.length > 0 ? 'rgba(253, 230, 138, 0.8)' : undefined }}
          >
            {pendingVols.length > 0 ? (
              <>
                <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#FEF3C7', color: '#92400E', fontSize: '11px', fontWeight: 600 }}>
                  Action needed
                </span>
                <span style={{ fontWeight: 700, color: '#B45309' }}>Review →</span>
              </>
            ) : (
              <span style={{ color: '#15803D', fontWeight: 600 }}>Caught up</span>
            )}
          </div>
        </div>

        {/* KPI 4: Expenses missing evidence */}
        <div
          className="bento-card bento-interactive ops-kpi-tile row-clickable"
          onClick={() => onNav('expenses')}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink-soft)' }}>Expenses missing evidence</span>
            <div
              className="kpi-icon-badge"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: missingEv.length > 0 ? '#FEF2F2' : '#ECFDF5',
                color: missingEv.length > 0 ? '#DC2626' : '#15803D',
              }}
            >
              {missingEv.length > 0 ? <FileWarning size={16} /> : <ShieldCheck size={16} />}
            </div>
          </div>
          <div
            className="ops-kpi-num"
            style={{ color: missingEv.length > 0 ? '#DC2626' : 'var(--ink)' }}
          >
            {missingEv.length}
          </div>
          <div className="ops-kpi-foot">
            {missingEv.length === 0 ? (
              <>
                <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#ECFDF5', color: '#15803D', fontSize: '11px', fontWeight: 600 }}>
                  100% Verified
                </span>
                <span>{expenses.length} logged</span>
              </>
            ) : (
              <>
                <span style={{ padding: '2px 8px', borderRadius: '999px', background: '#FEF2F2', color: '#DC2626', fontSize: '11px', fontWeight: 600 }}>
                  Audit gap
                </span>
                <span style={{ fontWeight: 600, color: '#DC2626' }}>Resolve →</span>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. Asymmetric 65 / 35 Command Split */}
      <section className="ops-command-split">
        {/* LEFT COLUMN (8 cols) */}
        <div className="ops-col-stack">
          {/* Card A: Active campaign health */}
          <div className="bento-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '-0.015em', margin: 0 }}>
                Active campaign health
              </h2>
              <span className="link-all" style={{ color: 'var(--accent)', fontWeight: 600 }} onClick={() => onNav('campaigns')}>
                View all →
              </span>
            </div>

            {activeCampaigns.length === 0 ? (
              <div className="empty" style={{ padding: '24px 12px' }}>
                <div className="empty-title">No active campaigns</div>
              </div>
            ) : (
              activeCampaigns.slice(0, 3).map((c) => {
                const cDonations = (c.donations || []).reduce((s, d) => s + (Number(d.amount) || 0), 0);
                const cExpenses = (c.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
                const activeVols = (c.volunteers || []).filter((v) => (v.status || '').toLowerCase() === 'active').length;
                return (
                  <div key={c.id} className="ops-campaign-inset">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>{c.name}</h3>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '6px', background: '#F5F4EF', border: '1px solid var(--border)', fontSize: '11.5px', color: 'var(--ink-soft)' }}>
                          <MapPin size={11} />
                          {c.region}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <StatusBadge status={c.health} />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onNavCampaign(c.id)}
                        >
                          Manage →
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                        <span style={{ color: 'var(--ink-soft)', fontWeight: 500 }}>Relief progress</span>
                        <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>{c.progress}%</span>
                      </div>
                      <div className="ops-progress-bar-lg">
                        <div className="ops-progress-fill-lg" style={{ width: `${Math.min(Number(c.progress) || 0, 100)}%` }} />
                        <span className="ops-tick" style={{ left: '25%' }} />
                        <span className="ops-tick" style={{ left: '50%' }} />
                        <span className="ops-tick" style={{ left: '75%' }} />
                      </div>
                    </div>

                    <div className="ops-micro-strip">
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>Households</div>
                        <div className="mono" style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
                          {(c.beneficiaries?.householdsReached || 0).toLocaleString('en-IN')}{' '}
                          <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--ink-faint)' }}>
                            / {(c.targetHouseholds || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>Spent / Raised</div>
                        <div className="mono" style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
                          {fmtINR(cExpenses)}{' '}
                          <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--ink-faint)' }}>
                            / {fmtINR(cDonations)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>Field Team</div>
                        <div className="mono" style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
                          {activeVols}{' '}
                          <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--ink-faint)' }}>active</span>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>Activities</div>
                        <div className="mono" style={{ fontSize: '13.5px', fontWeight: 700, marginTop: '2px' }}>
                          {(c.activities || []).length}{' '}
                          <span style={{ fontWeight: 500, fontSize: '11.5px', color: 'var(--ink-faint)' }}>logged</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Card B: Upcoming & in-progress activities */}
          <div className="bento-card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <h2 style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '-0.015em', margin: 0 }}>
                  Upcoming &amp; in-progress activities
                </h2>
                <div className="ops-filter-group" role="tablist">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'scheduled', label: 'Scheduled' },
                    { id: 'in_progress', label: 'In Progress' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`ops-filter-btn ${actFilter === f.id ? 'active' : ''}`}
                      onClick={() => setActFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <span className="link-all" style={{ color: 'var(--accent)', fontWeight: 600 }} onClick={() => onNav('activities')}>
                View all →
              </span>
            </div>

            {upcomingActivities.length === 0 ? (
              <div className="empty" style={{ padding: '20px 10px' }}>
                <div className="empty-title">No matching activities</div>
              </div>
            ) : (
              <table>
                <tbody>
                  {upcomingActivities.map((a) => (
                    <tr
                      key={a.id}
                      className="row-clickable"
                      onClick={() => onNavCampaign(a.campaignId, 'activities')}
                    >
                      <td style={{ paddingLeft: '6px' }}>
                        <div className="cell-main">{a.title}</div>
                        <div className="cell-sub">{a.campaignName} · {a.location}</div>
                      </td>
                      <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: '12px', color: 'var(--ink-soft)' }}>
                        {fmtDate(a.date)}
                      </td>
                      <td style={{ textAlign: 'right', paddingRight: '6px' }}>
                        <StatusBadge status={a.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <button
              type="button"
              className="ops-dashed-cta"
              onClick={() => (onOpenNewWorkshopModal ? onOpenNewWorkshopModal() : onNav('workshops'))}
            >
              <PlusCircle size={15} />
              <span>Organize workshop</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols) */}
        <div className="ops-col-stack">
          {/* Card C: Needs your attention */}
          <div
            className={`bento-card ${attentionItems.length > 0 ? 'ops-attn-card-warn' : 'ops-attn-card-ok'}`}
            style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <h2 style={{ fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.015em', margin: 0 }}>
                Needs your attention
              </h2>
              <span
                className="mono"
                style={{
                  padding: '2px 9px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: attentionItems.length > 0 ? '#FEF3C7' : '#DCFCE7',
                  color: attentionItems.length > 0 ? '#92400E' : '#14532D',
                }}
              >
                {attentionItems.length > 0 ? `${attentionItems.length} pending` : 'Clear'}
              </span>
            </div>

            {attentionItems.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--ink-soft)', padding: '6px 0' }}>
                No pending reviews or compliance gaps.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {attentionItems.map((it) => (
                  <div key={it.id} className="ops-attn-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '999px',
                          background: '#ECECE5',
                          border: '1px solid #E2E0D7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: 'var(--ink)',
                          flexShrink: 0,
                        }}
                      >
                        {it.initials}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {it.title}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--ink-faint)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {it.sub}
                        </div>
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={it.onAction}>
                      {it.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 500, color: missingEv.length === 0 ? '#15803D' : '#B45309' }}>
              <CheckCircle2 size={14} />
              <span>
                {missingEv.length === 0
                  ? 'All declared expenses have receipts'
                  : `${missingEv.length} expense${missingEv.length > 1 ? 's' : ''} missing receipts`}
              </span>
            </div>
          </div>

          {/* Card D: Finance & audit pulse */}
          <div className="bento-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <h2 style={{ fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.015em', margin: 0 }}>
                Finance &amp; audit pulse
              </h2>
              <span className="link-all" style={{ color: 'var(--accent)', fontWeight: 600 }} onClick={() => onNav('transparency')}>
                Transparency →
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                  <span style={{ fontWeight: 600 }}>Fund Utilization</span>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>{fundUtilPct}%</span>
                </div>
                <div className="ops-progress-bar-lg" style={{ height: '7px' }}>
                  <div className="ops-progress-fill-lg" style={{ width: `${fundUtilPct}%`, background: '#14532D' }} />
                </div>
                <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-faint)' }}>
                  {fmtINR(totalExpensesAmt)} spent of {fmtINR(totalDonationsAmt)}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
                  <span style={{ fontWeight: 600 }}>Evidence Coverage</span>
                  <span className="mono" style={{ fontWeight: 700, color: '#15803D' }}>{evidenceCovPct}%</span>
                </div>
                <div className="ops-progress-bar-lg" style={{ height: '7px' }}>
                  <div className="ops-progress-fill-lg" style={{ width: `${evidenceCovPct}%`, background: '#16A34A' }} />
                </div>
                <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-faint)' }}>
                  {documentedExpCount} / {expenses.length} vouchers linked
                </div>
              </div>
            </div>

            <div style={{ paddingTop: '10px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)', fontWeight: 500 }}>Audit ledger CSV</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportCsv}
                style={{ background: '#F5F4EF' }}
              >
                <Download size={12} style={{ color: 'var(--accent)' }} />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Card E: Recent system activity */}
          <div className="bento-card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '15.5px', fontWeight: 700, letterSpacing: '-0.015em', margin: 0 }}>
                Recent system activity
              </h2>
              <span className="link-all" style={{ color: 'var(--accent)', fontWeight: 600 }} onClick={() => onNav('transparency')}>
                Full trail →
              </span>
            </div>

            {recentActivity.length === 0 ? (
              <div style={{ fontSize: '12.5px', color: 'var(--ink-faint)' }}>No audit entries recorded.</div>
            ) : (
              <div className="timeline">
                {recentActivity.map((a, idx) => {
                  const tone = getTimelineTone(a.action);
                  return (
                    <div key={idx} className="tl-item">
                      <div className="tl-dot" style={{ borderColor: tone.border, background: tone.tint }} />
                      <div className="tl-when">{formatAuditTime(a.ts)}</div>
                      <div className="tl-title">{a.action}</div>
                      <div className="tl-body">
                        {a.detail} <span className="faint">— {a.campaignName}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
