import React, { useState } from 'react';
import Icon from '../../../components/Dashboard/Icons';
import StatusBadge from '../../../components/Dashboard/StatusBadge';
import { VolunteerProfileModal } from '../../../components/Dashboard/Modals';
import { fmtDate, initials } from '../../../data/mockData';
import { API_BASE } from '../../../config/api';

export default function VolunteersPage({ campaigns, onNavCampaign, onDecideVolunteer, serviceOffers = [], onRespondServiceOffer }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [aiRankings, setAiRankings] = useState({ volunteers: {}, offers: {} });
  const [rankBusy, setRankBusy] = useState(false);

  const handleAiRank = async () => {
    setRankBusy(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE}/api/ai/volunteers/rank`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI ranking failed');
      const vMap = {};
      (data.volunteerRankings || []).forEach((r) => { vMap[r.id] = r; });
      const oMap = {};
      (data.offerRankings || []).forEach((r) => { oMap[r.id] = r; });
      setAiRankings({ volunteers: vMap, offers: oMap });
    } catch (err) {
      alert(err.message);
    } finally {
      setRankBusy(false);
    }
  };

  const allVolunteers = campaigns.flatMap(c => 
    (c.volunteers || []).map(v => ({ 
      ...v, 
      campaignId: c.id, 
      campaignName: c.name 
    }))
  );

  const campaignFilteredVolunteers = campaignFilter === 'all'
    ? allVolunteers
    : allVolunteers.filter(v => String(v.campaignId) === String(campaignFilter));

  let list = campaignFilteredVolunteers;
  if (statusFilter !== "all") {
    list = list.filter(v => (v.status || '').toLowerCase() === statusFilter.toLowerCase());
  }
  if (query) {
    list = list.filter(v => (v.name || '').toLowerCase().includes(query.toLowerCase()));
  }

  const counts = { all: campaignFilteredVolunteers.length };
  ["pending", "active", "rejected"].forEach(s => {
    counts[s] = campaignFilteredVolunteers.filter(v => (v.status || '').toLowerCase() === s).length;
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Volunteers</h1>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={handleAiRank} disabled={rankBusy}>
          {rankBusy ? 'Ranking...' : 'AI Match & Rank'}
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label htmlFor="volunteer-campaign-filter" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink-soft)', whiteSpace: 'nowrap' }}>
              Campaign:
            </label>
            <select
              id="volunteer-campaign-filter"
              className="field-input"
              style={{
                width: 'auto',
                minWidth: '220px',
                maxWidth: '320px',
                padding: '5px 10px',
                fontSize: '12.5px',
                height: '32px',
                cursor: 'pointer'
              }}
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
            >
              <option value="all">All campaigns ({allVolunteers.length})</option>
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({(c.volunteers || []).length})
                </option>
              ))}
            </select>
          </div>

          <div className="pillrow">
            <button className={`pill-filter ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>
              All ({counts.all})
            </button>
            <button className={`pill-filter ${statusFilter === 'pending' ? 'active' : ''}`} onClick={() => setStatusFilter('pending')}>
              Pending review ({counts.pending})
            </button>
            <button className={`pill-filter ${statusFilter === 'active' ? 'active' : ''}`} onClick={() => setStatusFilter('active')}>
              Active ({counts.active})
            </button>
            <button className={`pill-filter ${statusFilter === 'rejected' ? 'active' : ''}`} onClick={() => setStatusFilter('rejected')}>
              Declined ({counts.rejected})
            </button>
          </div>
        </div>

        <div className="search-box" style={{ maxWidth: '220px' }}>
          <Icon name="search" />
          <input 
            type="text" 
            placeholder="Search name…" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <div className="empty-title">No volunteers found</div>
          <div className="empty-sub">
            {campaignFilter !== 'all'
              ? 'No volunteers found for the selected campaign and filter.'
              : 'Try a different filter or search term.'}
          </div>
          {(campaignFilter !== 'all' || statusFilter !== 'all' || query) && (
            <button
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '12px' }}
              onClick={() => {
                setCampaignFilter('all');
                setStatusFilter('all');
                setQuery('');
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Volunteer</th>
                <th>Campaign</th>
                <th>Role &amp; Skills</th>
                <th>Applied</th>
                <th>Hours</th>
                <th>Supporting Document / CV</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {list.map(v => {
                const docPath = v.document_path || v.documentPath;
                const isPending = (v.status || '').toLowerCase() === 'pending' || v.status === 'APPLIED';
                return (
                  <tr key={v.id}>
                    <td 
                      style={{ display: 'flex', alignItems: 'center', gap: '9px', cursor: 'pointer' }}
                      onClick={() => setSelectedVolunteer(v)}
                      title="Click to view volunteer dossier"
                    >
                      <div className="avatar-sm" style={{ background: '#eaf6ee', color: '#0e632d', fontWeight: 700 }}>
                        {initials(v.name || 'V')}
                      </div>
                      <div>
                        <div className="cell-main" style={{ color: '#0e632d', fontWeight: 600 }}>{v.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>View profile dossier →</div>
                      </div>
                    </td>
                    <td className="faint row-clickable" onClick={() => onNavCampaign(v.campaignId, 'volunteers')}>
                      {v.campaignName}
                    </td>
                    <td>
                      <div className="cell-main">{v.role || 'Volunteer'}</div>
                      {v.skills && (
                        <div className="cell-sub faint">
                          {Array.isArray(v.skills) ? v.skills.join(', ') : v.skills}
                        </div>
                      )}
                      {aiRankings.volunteers[v.id] && (
                        <div style={{ marginTop: '4px', fontSize: '11px', color: '#0e632d', background: '#f0fdf4', padding: '3px 6px', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                          <strong>Fit {aiRankings.volunteers[v.id].fitScore}%</strong> · {aiRankings.volunteers[v.id].reason}
                        </div>
                      )}
                    </td>
                    <td className="mono">{fmtDate(v.appliedOn || v.applied_on)}</td>
                    <td className="mono">{v.hoursLogged || v.hours_logged || 0}</td>
                    <td>
                      {docPath ? (
                        <a
                          href={`${API_BASE}/${docPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none' }}
                        >
                          <Icon name="reports" /> View CV / Doc
                        </a>
                      ) : (
                        <span className="faint" style={{ fontSize: '11px' }}>—</span>
                      )}
                    </td>
                    <td><StatusBadge status={v.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <button
                          title="View Full Profile Dossier"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedVolunteer(v)}
                        >
                          Profile
                        </button>
                        {isPending ? (
                          <>
                            <button
                              title="Decline Volunteer"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onDecideVolunteer(v.campaignId, v.id, 'rejected')}
                            >
                              Decline
                            </button>
                            <button
                              title="Approve Volunteer"
                              className="btn btn-primary btn-sm"
                              onClick={() => onDecideVolunteer(v.campaignId, v.id, 'active')}
                            >
                              Approve
                            </button>
                          </>
                        ) : (v.status || '').toLowerCase() === 'active' ? (
                          <button
                            title="Decline Volunteer"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onDecideVolunteer(v.campaignId, v.id, 'rejected')}
                          >
                            Decline
                          </button>
                        ) : (
                          <button
                            title="Approve Volunteer"
                            className="btn btn-primary btn-sm"
                            onClick={() => onDecideVolunteer(v.campaignId, v.id, 'active')}
                          >
                            Approve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedVolunteer && (
        <VolunteerProfileModal
          volunteer={selectedVolunteer}
          onClose={() => setSelectedVolunteer(null)}
          onDecideVolunteer={(campId, vid, status) => {
            onDecideVolunteer(campId, vid, status);
            setSelectedVolunteer(prev => prev ? { ...prev, status } : null);
          }}
        />
      )}

      {/* Incoming Service & Camp Teaching Offers */}
      <div style={{ marginTop: '32px' }}>
        <div className="page-head" style={{ marginBottom: '12px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
              Incoming Service &amp; Teaching Offers ({serviceOffers.length})
            </h2>
            <div className="page-sub">
              Volunteers and community members offering classes, medical skills, or camp support directly to your organization.
            </div>
          </div>
        </div>

        {serviceOffers.length === 0 ? (
          <div className="card" style={{ padding: '24px', textAlign: 'center', color: 'var(--ink-soft)', fontSize: '13px' }}>
            No incoming service offers yet. Anyone can submit one from your public NGO Directory card.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '14px' }}>
            {serviceOffers.map((offer) => (
              <div key={offer.id} className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span className="badge" style={{ background: '#eaf6ee', color: '#0e632d', fontSize: '11px', fontWeight: 700 }}>
                    {offer.service_category}
                  </span>
                  <StatusBadge status={offer.status === 'accepted' ? 'active' : offer.status === 'declined' ? 'rejected' : 'pending'} />
                </div>

                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--ink)' }}>{offer.title}</div>
                <div style={{ fontSize: '12.5px', color: 'var(--ink-soft)', lineHeight: 1.45 }}>{offer.description}</div>
                {aiRankings.offers[offer.id] && (
                  <div style={{ fontSize: '11.5px', color: '#0e632d', background: '#f0fdf4', padding: '6px 8px', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                    <strong>Fit {aiRankings.offers[offer.id].fitScore}%</strong> ({aiRankings.offers[offer.id].recommendedCampaign}): {aiRankings.offers[offer.id].reason}
                  </div>
                )}

                <div style={{ fontSize: '12px', color: 'var(--ink-soft)', borderTop: '1px solid var(--line)', paddingTop: '8px', marginTop: 'auto' }}>
                  <div><strong>From:</strong> {offer.sender_name} ({offer.sender_email})</div>
                  {offer.sender_phone && <div><strong>Phone:</strong> {offer.sender_phone}</div>}
                  {offer.availability && <div><strong>Availability:</strong> {offer.availability}</div>}
                  {offer.preferred_city && <div><strong>City:</strong> {offer.preferred_city}</div>}
                </div>

                {onRespondServiceOffer && (
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                    {offer.status !== 'accepted' && (
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => onRespondServiceOffer(offer.id, 'accepted')}
                      >
                        Accept
                      </button>
                    )}
                    {offer.status !== 'declined' && (
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => onRespondServiceOffer(offer.id, 'declined')}
                      >
                        Decline
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
