import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Flag,
  GraduationCap,
  Activity,
  Users,
  Boxes,
  Wallet,
  Receipt,
  FileCheck2,
  BarChart3,
  ShieldCheck,
  MessageSquare,
  Building2,
  Globe,
  LogOut,
  X,
} from 'lucide-react';

const NAV_SECTIONS = [
  {
    label: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutGrid },
      { id: 'campaigns', label: 'Campaigns', icon: Flag },
      { id: 'workshops', label: 'Workshops', icon: GraduationCap },
      { id: 'activities', label: 'Activities', icon: Activity },
      { id: 'volunteers', label: 'Volunteers', icon: Users },
      { id: 'resources', label: 'Resources', icon: Boxes },
    ],
  },
  {
    label: 'Finance & Audit',
    items: [
      { id: 'donations', label: 'Donations', icon: Wallet },
      { id: 'expenses', label: 'Expenses', icon: Receipt },
      { id: 'evidence', label: 'Evidence', icon: FileCheck2 },
      { id: 'reports', label: 'Reports', icon: BarChart3 },
      { id: 'transparency', label: 'Transparency', icon: ShieldCheck },
    ],
  },
  {
    label: 'Organization',
    items: [
      { id: 'feedback', label: 'Feedback', icon: MessageSquare },
      { id: 'org-profile', label: 'Organisation Profile', icon: Building2 },
    ],
  },
];

export default function Sidebar({
  currentView,
  onNav,
  pendingVolCount,
  missingEvidenceCount,
  orgName,
  isSidebarOpen,
  onCloseSidebar,
}) {
  const navigate = useNavigate();
  const activeItem = currentView === 'campaign-detail' ? 'campaigns' : currentView;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <>
      <div
        id="sidebar-scrim"
        style={{ display: isSidebarOpen ? 'block' : 'none' }}
        onClick={onCloseSidebar}
      />
      <aside id="sidebar" className={isSidebarOpen ? 'open' : ''}>
        <div className="brand" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div className="brand-mark" style={{ minWidth: 0 }}>
            <div className="brand-logo">A</div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-name">AidLink</div>
              <div className="brand-org" title={orgName}>{orgName || 'NGO Operations'}</div>
            </div>
          </div>
          {isSidebarOpen && (
            <button
              type="button"
              onClick={onCloseSidebar}
              aria-label="Close navigation"
              className="icon-btn"
              style={{ flexShrink: 0 }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="mainnav" aria-label="NGO Operations Navigation">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="nav-section-label">{section.label}</div>
              {section.items.map((item) => {
                const NavIcon = item.icon;
                let badge = null;
                if (item.id === 'volunteers' && pendingVolCount > 0) {
                  badge = <span className="nav-badge">{pendingVolCount}</span>;
                }
                if (item.id === 'expenses' && missingEvidenceCount > 0) {
                  badge = <span className="nav-badge">{missingEvidenceCount}</span>;
                }
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${activeItem === item.id ? 'active' : ''}`}
                    onClick={() => onNav(item.id)}
                  >
                    <NavIcon size={16} strokeWidth={1.85} />
                    <span>{item.label}</span>
                    {badge}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <Link
            to="/"
            className="nav-item"
            style={{ textDecoration: 'none', marginBottom: 0, fontSize: '13px' }}
          >
            <Globe size={15} strokeWidth={1.85} />
            <span>Public Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="nav-item"
            style={{ marginBottom: 0, fontSize: '13px', color: 'var(--danger)' }}
          >
            <LogOut size={15} strokeWidth={1.85} style={{ color: 'var(--danger)' }} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
