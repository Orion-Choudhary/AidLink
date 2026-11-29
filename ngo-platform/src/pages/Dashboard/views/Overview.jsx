import React from 'react';
import { Flag, Users, UserCheck, FileWarning } from 'lucide-react';
import Icon from '../../../components/Dashboard/Icons';
import StatusBadge from '../../../components/Dashboard/StatusBadge';
import { fmtDate, daysAgo } from '../../../data/mockData';

function formatAuditTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTimelineTone(action = '') {
  const lower = action.toLowerCase();
  if (lower.includes('expense') || lower.includes('audit') || lower.includes('fund')) {
    return { border: 'var(--warn)', tint: 'var(--warn-tint)' };
  }
  if (lower.includes('distribution') || lower.includes('activity') || lower.includes('medical') || lower.includes('relief')) {
    return { border: 'var(--info)', tint: 'var(--info-tint)' };
  }
  if (lower.includes('volunteer') || lower.includes('workshop') || lower.includes('review')) {
    return { border: 'var(--indigo)', tint: 'var(--indigo-tint)' };
  }
  return { border: 'var(--accent)', tint: 'var(--accent-tint)' };
}

function MiniSparkline({ points, color, id }) {
  const w = 72;
  const h = 28;
  const pad = 2;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = (w - pad * 2) / Math.max(points.length - 1, 1);
  const coords = points.map((v, i) => ({
    x: pad + i * step,
    y: h - pad - ((v - min) / span) * (h - pad * 2),
  }));
  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${h} L${coords[0].x.toFixed(1)},${h} Z`;

  return (
    <svg className="kpi-spark" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r="2.2" fill={color} />
    </svg>
  );
}

export default function Overview({ campaigns, volunteers, expenses, notifications, onNav, onNavCampaign, onShowToast }) {
  const activeCampaigns = campaigns.filter(c => c.status === "active");
  const draftCampaigns = campaigns.filter(c => c.status === "draft");
  const totalHouseholds = activeCampaigns.reduce((s, c) => s + c.beneficiaries.householdsReached, 0);
  const pendingVols = volunteers.filter(v => v.status === "pending");
  const missingEv = expenses.filter(e => e.status === "missing_evidence");
  
  const overdueUpdates = activeCampaigns
    .map(c => ({ c, days: daysAgo(c.lastUpdatePublished) }))
    .filter(x => x.days !== null && x.days > 14);

  const upcomingActivities = campaigns
    .flatMap(c => c.activities.map(a => ({ ...a, campaignId: c.id, campaignName: c.name })))
    .filter(a => a.status === "scheduled" || a.status === "in_progress")
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  const recentActivity = campaigns
    .flatMap(c => c.audit.map(a => ({ ...a, campaignName: c.name, campaignId: c.id })))
    .sort((a, b) => new Date(b.ts) - new Date(a.ts))
    .slice(0, 7);

  // Attention items builder
  const attentionItems = [];
  if (pendingVols.length > 0) {
    attentionItems.push({
      icon: "volunteers",
      tone: "warn",
      title: `${pendingVols.length} volunteer application${pendingVols.length > 1 ? 's' : ''} awaiting review`,
      sub: pendingVols.slice(0, 3).map(v => v.name).join(", ") + (pendingVols.length > 3 ? ` +${pendingVols.length - 3} more` : ""),
      action: <button className="btn btn-secondary btn-sm" onClick={() => onNav('volunteers')}>Review</button>
    });
  }
  missingEv.forEach(e => {
    attentionItems.push({
      icon: "expenses",
      tone: "warn",
      title: `Expense missing evidence — ₹${Number(e.amount).toLocaleString("en-IN")}`,
      sub: `${e.category} · ${e.campaignName}`,
      action: <button className="btn btn-secondary btn-sm" onClick={() => onNavCampaign(e.campaignId, 'expenses')}>Open</button>
    });
  });
  overdueUpdates.forEach(o => {
    attentionItems.push({
      icon: "reports",
      tone: "danger",
      title: `Progress update overdue — ${o.days} days since last update`,
      sub: o.c.name,
      action: <button className="btn btn-secondary btn-sm" onClick={() => onNavCampaign(o.c.id, 'updates')}>Publish update</button>
    });
  });
  activeCampaigns.forEach(c => {
    c.resources.filter(r => (r.allocated - r.deployed) < r.allocated * 0.15 && r.deployed > 0).forEach(r => {
      attentionItems.push({
        icon: "resources",
        tone: "info",
        title: `${r.name} running low — ${(r.allocated - r.deployed).toLocaleString("en-IN")} ${r.unit} remaining`,
        sub: c.name,
        action: <button className="btn btn-secondary btn-sm" onClick={() => onNavCampaign(c.id, 'resources')}>View</button>
      });
    });
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <div className="page-sub">What's happening across relief campaigns right now, what needs your attention, and what to document next.</div>
        </div>
        <button className="btn btn-secondary" onClick={() => onNav('campaigns')}>
          View all campaigns <Icon name="chevronRight" />
        </button>
      </div>

      <div className="grid grid-4" style={{ marginBottom: '18px' }}>
        <div className="card card-pad kpi-card row-clickable" onClick={() => onNav('campaigns')}>
          <div className="kpi-top">
            <div className="stat-label" style={{ marginBottom: 0 }}>Active campaigns</div>
            <div className="kpi-icon-badge" style={{ background: 'var(--accent-tint)', color: 'var(--accent)' }}>
              <Flag />
            </div>
          </div>
          <div className="kpi-main">
            <div className="kpi-num">{activeCampaigns.length}</div>
            <MiniSparkline points={[1, 1, 2, 1, activeCampaigns.length || 1]} color="#0E632D" id="spark-campaigns" />
          </div>
          <div className="kpi-foot">
            <span className="badge badge-neutral">{draftCampaigns.length} in draft</span>
          </div>
        </div>

        <div className="card card-pad kpi-card">
          <div className="kpi-top">
            <div className="stat-label" style={{ marginBottom: 0 }}>Households reached</div>
            <div className="kpi-icon-badge" style={{ background: 'var(--info-tint)', color: 'var(--info)' }}>
              <Users />
            </div>
          </div>
          <div className="kpi-main">
            <div className="kpi-num">{totalHouseholds.toLocaleString("en-IN")}</div>
            <MiniSparkline points={[320, 680, 940, 1280, totalHouseholds || 1625]} color="#0284C7" id="spark-households" />
          </div>
          <div className="kpi-foot">
            <span className="faint">across active campaigns</span>
          </div>
        </div>

        <div className="card card-pad kpi-card row-clickable" onClick={() => onNav('volunteers')}>
          <div className="kpi-top">
            <div className="stat-label" style={{ marginBottom: 0 }}>Pending volunteer review</div>
            <div
              className="kpi-icon-badge"
              style={{
                background: pendingVols.length > 0 ? 'var(--warn-tint)' : 'var(--indigo-tint)',
                color: pendingVols.length > 0 ? 'var(--warn)' : 'var(--indigo)',
              }}
            >
              <UserCheck />
            </div>
          </div>
          <div className="kpi-main">
            <div
              className="kpi-num"
              style={{ color: pendingVols.length > 0 ? 'var(--warn)' : 'var(--ink)' }}
            >
              {pendingVols.length}
            </div>
            <span className={`badge ${pendingVols.length > 0 ? 'badge-warn' : 'badge-neutral'}`}>
              <span className="badge-dot" />
              {pendingVols.length > 0 ? 'Action needed' : 'Caught up'}
            </span>
          </div>
          <div className="kpi-foot">
            <span className="faint">{pendingVols.length > 0 ? "needs a decision" : "no pending applications"}</span>
          </div>
        </div>

        <div className="card card-pad kpi-card row-clickable" onClick={() => onNav('evidence')}>
          <div className="kpi-top">
            <div className="stat-label" style={{ marginBottom: 0 }}>Expenses missing evidence</div>
            <div
              className="kpi-icon-badge"
              style={{
                background: missingEv.length > 0 ? 'var(--danger-tint)' : 'var(--teal-tint)',
                color: missingEv.length > 0 ? 'var(--danger)' : 'var(--teal)',
              }}
            >
              <FileWarning />
            </div>
          </div>
          <div className="kpi-main">
            <div
              className="kpi-num"
              style={{ color: missingEv.length > 0 ? 'var(--danger)' : 'var(--ink)' }}
            >
              {missingEv.length}
            </div>
            <span className={`badge ${missingEv.length > 0 ? 'badge-danger' : 'badge-info'}`}>
              <span className="badge-dot" />
              {missingEv.length > 0 ? 'Audit gap' : 'Verified'}
            </span>
          </div>
          <div className="kpi-foot">
            <span className="faint">{missingEv.length > 0 ? "documentation gap" : "all expenses documented"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <div className="section-title-row">
            <div className="card-title">Needs your attention</div>
          </div>
          {attentionItems.length === 0 ? (
            <div className="empty">
              <div className="empty-title">Nothing needs attention right now</div>
              <div className="empty-sub">New volunteer applications, evidence gaps and overdue updates will show up here.</div>
            </div>
          ) : (
            attentionItems.map((it, idx) => (
              <div key={idx} className="attn-item">
                <div 
                  className="attn-icon" 
                  style={{
                    background: `var(--${it.tone === 'warn' ? 'warn' : it.tone === 'danger' ? 'danger' : 'info'}-tint)`,
                    color: `var(--${it.tone === 'warn' ? 'warn' : it.tone === 'danger' ? 'danger' : 'info'})`
                  }}
                >
                  <Icon name={it.icon} />
                </div>
                <div className="attn-body">
                  <div className="attn-title">{it.title}</div>
                  <div className="attn-sub">{it.sub}</div>
                </div>
                <div className="attn-action">{it.action}</div>
              </div>
            ))
          )}
        </div>

        <div className="card card-pad">
          <div className="section-title-row">
            <div className="card-title">Active campaign health</div>
            <span className="link-all" onClick={() => onNav('campaigns')}>View all</span>
          </div>
          {activeCampaigns.map(c => (
            <div 
              key={c.id}
              className="row-clickable" 
              onClick={() => onNavCampaign(c.id)} 
              style={{ padding: '11px 0', borderBottom: '1px solid var(--border)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '7px', gap: '10px' }}>
                <div style={{ fontWeight: 600, fontSize: '13.4px' }}>{c.name}</div>
                <StatusBadge status={c.health} />
              </div>
              <div className="progress-row">
                <div className="progress-track">
                  <div 
                    className="progress-fill" 
                    style={{
                      width: `${c.progress}%`,
                      background: c.health === 'at_risk' ? 'var(--warn)' : c.health === 'delayed' ? 'var(--danger)' : 'var(--accent)'
                    }}
                  ></div>
                </div>
                <div className="progress-num">{c.progress}%</div>
              </div>
              <div className="faint" style={{ fontSize: '11.5px', marginTop: '5px' }}>{c.region}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start', marginTop: '16px' }}>
        <div className="card card-pad">
          <div className="section-title-row">
            <div className="card-title">Upcoming &amp; in-progress activities</div>
            <span className="link-all" onClick={() => onNav('activities')}>View all</span>
          </div>
          {upcomingActivities.length === 0 ? (
            <div className="empty">
              <div className="empty-title">No upcoming activities</div>
              <div className="empty-sub">Scheduled or in-progress activities across campaigns will appear here.</div>
            </div>
          ) : (
            <table>
              <tbody>
                {upcomingActivities.map(a => (
                  <tr key={a.id} className="row-clickable" onClick={() => onNavCampaign(a.campaignId, 'activities')}>
                    <td>
                      <div className="cell-main">{a.title}</div>
                      <div className="cell-sub">{a.campaignName} · {a.location}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(a.date)}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card card-pad">
          <div className="section-title-row">
            <div className="card-title">Recent system activity</div>
            <span className="link-all" onClick={() => onNav('transparency')}>Full audit trail</span>
          </div>
          <div className="timeline">
            {recentActivity.map((a, idx) => {
              const tone = getTimelineTone(a.action);
              return (
                <div key={idx} className="tl-item">
                  <div
                    className="tl-dot"
                    style={{ borderColor: tone.border, background: tone.tint }}
                  ></div>
                  <div className="tl-when">{formatAuditTime(a.ts)}</div>
                  <div className="tl-title">{a.action}</div>
                  <div className="tl-body">{a.detail} <span className="faint">— {a.campaignName}</span></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
