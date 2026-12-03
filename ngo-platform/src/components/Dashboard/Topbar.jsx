import React, { useState, useRef, useEffect } from 'react';
import { Bell, CalendarPlus, Plus, Menu, BadgeCheck } from 'lucide-react';
import { initials } from '../../data/mockData';

const VIEW_CRUMB_MAP = {
  overview: ['Operations', 'Overview'],
  campaigns: ['Operations', 'Campaigns'],
  'campaign-detail': ['Campaigns', 'Detail'],
  workshops: ['Operations', 'Workshops'],
  activities: ['Operations', 'Activities'],
  volunteers: ['Operations', 'Volunteers'],
  resources: ['Operations', 'Resources'],
  donations: ['Finance & Audit', 'Donations'],
  expenses: ['Finance & Audit', 'Expenses'],
  evidence: ['Finance & Audit', 'Evidence'],
  reports: ['Finance & Audit', 'Reports'],
  transparency: ['Finance & Audit', 'Transparency'],
  feedback: ['Organization', 'Feedback'],
  'org-profile': ['Organization', 'Organisation Profile'],
};

export default function Topbar({
  org,
  currentView = 'overview',
  currentCampaignName,
  notifications = [],
  onDismissNotification,
  onMarkAllNotificationsRead,
  onToggleSidebar,
  onOpenNewCampaignModal,
  onOpenNewWorkshopModal,
  onNav,
  onNavCampaign,
}) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const unreadCount = Array.isArray(notifications) ? notifications.length : 0;
  const [sectionLabel, defaultPageLabel] = VIEW_CRUMB_MAP[currentView] || ['Operations', 'Overview'];
  const pageLabel =
    currentView === 'campaign-detail' && currentCampaignName ? currentCampaignName : defaultPageLabel;

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    if (isNotifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isNotifOpen]);

  const handleNotificationClick = (notif) => {
    setIsNotifOpen(false);
    if (onDismissNotification) {
      onDismissNotification(notif.id);
    }
    if (notif.campaignId && onNavCampaign) {
      const tab =
        notif.type === 'volunteer'
          ? 'volunteers'
          : notif.type === 'evidence'
            ? 'evidence'
            : notif.type === 'resource'
              ? 'resources'
              : notif.type === 'update'
                ? 'updates'
                : 'chain';
      onNavCampaign(notif.campaignId, tab);
    } else if (notif.type === 'volunteer') {
      onNav('volunteers');
    } else if (notif.type === 'evidence') {
      onNav('evidence');
    } else if (notif.type === 'verification') {
      onNav('org-profile');
    } else {
      onNav('overview');
    }
  };

  return (
    <header id="topbar">
      <button
        id="menu-btn"
        className="icon-btn"
        onClick={onToggleSidebar}
        aria-label="Open menu"
      >
        <Menu size={17} />
      </button>

      <div className="topbar-crumb">
        <span className="topbar-crumb-section">{sectionLabel}</span>
        <span className="topbar-crumb-sep">/</span>
        <span className="topbar-crumb-page" title={pageLabel}>{pageLabel}</span>
      </div>

      <div className="topbar-right">
        <button className="btn btn-secondary btn-sm" onClick={onOpenNewWorkshopModal}>
          <CalendarPlus size={14} style={{ color: 'var(--accent)' }} />
          <span>Organize workshop</span>
        </button>
        <button className="btn btn-primary btn-sm" onClick={onOpenNewCampaignModal}>
          <Plus size={15} />
          <span>New campaign</span>
        </button>

        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="icon-btn"
            aria-label="Notifications"
            title="Notifications"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            style={{
              background: '#FFFFFF',
              borderColor: isNotifOpen ? 'var(--accent)' : 'var(--border)',
              color: isNotifOpen ? 'var(--accent)' : 'var(--ink-soft)',
              borderRadius: '10px',
              padding: '7px',
            }}
          >
            <Bell size={16} />
            {unreadCount > 0 && <span className="dot-badge" style={{ background: 'var(--warn)' }} />}
          </button>

          {isNotifOpen && (
            <div className="notif-dropdown">
              <div className="notif-head">
                <div className="notif-head-title">
                  <span>Operations Alerts</span>
                  {unreadCount > 0 && <span className="badge badge-info">{unreadCount}</span>}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={() => onMarkAllNotificationsRead && onMarkAllNotificationsRead()}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent)',
                      fontSize: '11.5px',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--ink-soft)' }}>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--ink)' }}>
                      No unread alerts
                    </div>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const dotColor =
                      n.severity === 'warn'
                        ? 'var(--warn)'
                        : n.severity === 'action'
                          ? 'var(--danger)'
                          : 'var(--info)';
                    return (
                      <div key={n.id} className="notif-item" onClick={() => handleNotificationClick(n)}>
                        <span
                          style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: dotColor,
                            marginTop: '5px',
                            flexShrink: 0,
                          }}
                        />
                        <div className="notif-item-body">
                          <div className="notif-item-title">{n.text}</div>
                          <div className="notif-item-sub">
                            {n.campaignId && <span style={{ fontWeight: 600 }}>{n.campaignId}</span>}
                            {n.campaignId && <span>·</span>}
                            <span>{n.ts}</span>
                          </div>
                        </div>
                        <button
                          className="notif-item-dismiss"
                          title="Dismiss"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onDismissNotification) onDismissNotification(n.id);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="topbar-org-pill"
          onClick={() => onNav && onNav('org-profile')}
          title={org?.name || 'Organisation Profile'}
        >
          <span className="topbar-org-avatar">{initials(org?.shortName || org?.name || 'NG')}</span>
          <span className="topbar-org-name">{org?.name || 'Organisation'}</span>
          <BadgeCheck size={15} style={{ color: '#15803D', flexShrink: 0 }} />
        </button>
      </div>
    </header>
  );
}
