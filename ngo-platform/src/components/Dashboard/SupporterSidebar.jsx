import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Compass,
  GraduationCap,
  FileText,
  CalendarCheck2,
  HeartHandshake,
  Sparkles,
  History,
  MessageSquare,
  Settings,
  LogOut,
  Globe,
  X,
} from "lucide-react";

export const SUPPORTER_NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "discover", label: "Discover Campaigns", icon: Compass },
  { id: "workshops", label: "Workshops", icon: GraduationCap },
  { id: "applications", label: "Applications", icon: FileText },
  { id: "commitments", label: "Commitments", icon: CalendarCheck2 },
  { id: "donations", label: "Donations", icon: HeartHandshake },
  { id: "impact", label: "My Impact", icon: Sparkles },
  { id: "history", label: "Activity History", icon: History },
  { id: "feedback", label: "Feedback", icon: MessageSquare },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function SupporterSidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  supporterName,
  campaignsCount = 0,
  pendingApplicationsCount = 0,
}) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <>
      <div
        id="sidebar-scrim"
        style={{ display: isOpen ? "block" : "none" }}
        onClick={onClose}
      />

      <aside id="sidebar" className={isOpen ? "open" : ""}>
        <div
          className="brand"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}
        >
          <Link to="/" className="brand-mark" style={{ textDecoration: "none", minWidth: 0 }}>
            <div className="brand-logo">A</div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-name">AidLink</div>
              <div className="brand-org" title={supporterName}>
                {supporterName || "Volunteer Portal"}
              </div>
            </div>
          </Link>
          {isOpen && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className="icon-btn"
              style={{ flexShrink: 0 }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <nav className="mainnav" aria-label="Volunteer Navigation">
          <div className="nav-section-label">Navigation</div>
          {SUPPORTER_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id || (id === "settings" && activeTab === "profile");
            let pill = null;
            if (id === "discover" && campaignsCount > 0) {
              pill = <span className="sup-nav-pill forest">{campaignsCount}</span>;
            }
            if (id === "applications" && pendingApplicationsCount > 0) {
              pill = <span className="sup-nav-pill amber">{pendingApplicationsCount}</span>;
            }
            return (
              <button
                key={id}
                onClick={() => {
                  onSelectTab(id);
                  if (onClose) onClose();
                }}
                className={`nav-item ${isActive ? "active" : ""}`}
              >
                <Icon size={16} strokeWidth={1.85} />
                <span>{label}</span>
                {pill}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-foot" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <Link
            to="/"
            className="nav-item"
            style={{ textDecoration: "none", marginBottom: 0, fontSize: "13px" }}
          >
            <Globe size={15} strokeWidth={1.85} />
            <span>Public Home</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="nav-item"
            style={{ marginBottom: 0, fontSize: "13px", color: "var(--danger)" }}
          >
            <LogOut size={15} strokeWidth={1.85} style={{ color: "var(--danger)" }} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
