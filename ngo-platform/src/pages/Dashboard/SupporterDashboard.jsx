import React, { useState, useEffect, useRef } from "react";
import {
  ShieldCheck,
  AlertCircle,
  Bell,
  MapPin,
  CheckCircle2,
  FileCheck,
  ImagePlus,
  MessageCircle,
  HeartHandshake,
  Compass,
  GraduationCap,
  ClipboardList,
  ListChecks,
  Calendar,
  Clock,
  TrendingUp,
  Search,
  Filter,
  User,
  Settings as SettingsIcon,
  Check,
  ChevronRight,
  X,
  Share2,
  Award,
  Upload,
  FileText,
  ExternalLink,
  Info,
  Menu
} from "lucide-react";
import SupporterSidebar from "../../components/Dashboard/SupporterSidebar";
import "./NGODashboard.css";
import "./SupporterDashboard.css";
import SupporterDashboardSkeleton from "./skeletons/SupporterDashboardSkeleton";
import usePageTitle from "../../hooks/usePageTitle";
import { API_BASE as SERVER_BASE } from "../../config/api";

const API_BASE = `${SERVER_BASE}/api`;

const IndianRupee = ({ size = 24, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M6 3h12" />
    <path d="M6 8h12" />
    <path d="m6 13 8.5 8" />
    <path d="M6 13h3" />
    <path d="M9 13c6.667 0 6.667-10 0-10" />
  </svg>
);

function getCampaignAccent(disaster = "") {
  const d = disaster.toLowerCase();
  if (d.includes("flood") || d.includes("cyclone") || d.includes("monsoon")) {
    return { bar: "bg-sky-600", pill: "bg-sky-50 text-sky-700 border-sky-200", fill: "bg-sky-600" };
  }
  if (d.includes("landslide") || d.includes("earthquake") || d.includes("fire")) {
    return { bar: "bg-amber-600", pill: "bg-amber-50 text-amber-800 border-amber-200", fill: "bg-amber-600" };
  }
  if (d.includes("dengue") || d.includes("epidemic") || d.includes("medical") || d.includes("health")) {
    return { bar: "bg-indigo-600", pill: "bg-indigo-50 text-indigo-700 border-indigo-200", fill: "bg-indigo-600" };
  }
  return { bar: "bg-emerald-700", pill: "bg-emerald-50 text-emerald-700 border-emerald-200", fill: "bg-emerald-700" };
}

function DiscoverCampaignCard({ camp, serverBase, applicationStatus, onApplyVolunteer, onDonate }) {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = getCampaignAccent(camp.disaster);
  const progress = Math.min(Math.max(Number(camp.progress) || 0, 0), 100);
  const showImage = Boolean(camp.cover_image_path) && !imgFailed;

  return (
    <div className="bg-white border border-hairline rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between h-full">
      <div>
        {showImage ? (
          <div className="w-full h-28 overflow-hidden bg-slate-100 border-b border-hairline/60">
            <img
              src={`${serverBase}/${camp.cover_image_path}`}
              alt={camp.name}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className={`h-1.5 w-full ${accent.bar}`} />
        )}

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border truncate max-w-[75%] ${accent.pill}`}>
              {camp.disaster || "Disaster Relief"}
            </span>
            {camp.is_urgent && (
              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                Urgent
              </span>
            )}
          </div>

          <h3 className="font-display text-[15px] font-semibold text-ink leading-snug line-clamp-2 min-h-[2.6rem]">
            {camp.name}
          </h3>

          <div className="mt-1.5 space-y-0.5">
            <p className="text-xs font-medium text-slate-600 truncate">
              By {camp.org_name || "Verified NGO Partner"}
            </p>
            <p className="text-xs text-ink-soft flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 truncate">
                <MapPin size={12} className="shrink-0 text-slate-400" />
                <span className="truncate">{camp.region}</span>
              </span>
              {typeof camp.distance_km === "number" && (
                <span className="shrink-0 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F4EF] border border-hairline text-ink-soft tabular-nums">
                  {camp.distance_km < 30 ? "Nearby" : `~${camp.distance_km.toLocaleString("en-IN")} km`}
                </span>
              )}
            </p>
          </div>

          <p className="text-xs text-ink-soft line-clamp-2 leading-relaxed mt-2.5 min-h-[2.25rem]">
            {camp.objective || "Providing urgent relief kits, medical supplies, and shelter assistance."}
          </p>

          <div className="mt-3.5 space-y-1.5">
            <div className="flex justify-between text-[11px] font-medium text-ink-soft tabular-nums">
              <span>Target: {(camp.target_households || 100).toLocaleString("en-IN")} households</span>
              <span className="font-semibold text-ink">{progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className={`${accent.fill} h-1.5 rounded-full transition-all`}
                style={{ width: `${Math.max(progress, 4)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 bg-slate-50/60 border-t border-hairline/70 flex items-center gap-2">
        {applicationStatus === "pending" ? (
          <button
            type="button"
            disabled
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 cursor-not-allowed"
          >
            <Clock size={14} />
            Awaiting Approval
          </button>
        ) : applicationStatus === "active" ? (
          <button
            type="button"
            disabled
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-not-allowed"
          >
            <CheckCircle2 size={14} />
            Approved
          </button>
        ) : applicationStatus === "rejected" ? (
          <button
            type="button"
            disabled
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed"
          >
            Declined
          </button>
        ) : (
          <button
            onClick={() => onApplyVolunteer(camp)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <User size={14} />
            Apply as Volunteer
          </button>
        )}
        <button
          onClick={() => onDonate(camp)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors shadow-xs cursor-pointer"
        >
          <HeartHandshake size={14} />
          Donate
        </button>
      </div>
    </div>
  );
}

export default function SupporterDashboard() {
  usePageTitle('Supporter Portal');
  const [activeTab, setActiveTab] = useState("overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Supporter Profile State — REAL DATA ONLY (No mock defaults)
  const [supporter, setSupporter] = useState({
    id: null,
    name: "",
    email: "",
    city: "",
    state: "",
    helpTypes: [],
    resumePath: null,
    verifiedOn: "",
    status: "Active"
  });

  // Real Aggregated Metrics (No fake stats)
  const [stats, setStats] = useState({
    campaigns: 0,
    activities: 0,
    volunteerHours: 0,
    totalDonations: 0,
    totalDonatedAmount: 0
  });

  const [upcomingActivities, setUpcomingActivities] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [localCampaigns, setLocalCampaigns] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [hoveredLocationId, setHoveredLocationId] = useState(null);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [workshopsList, setWorkshopsList] = useState([]);
  const [registeredWorkshopIds, setRegisteredWorkshopIds] = useState([]);
  const [registeringWorkshopId, setRegisteringWorkshopId] = useState(null);
  const [volunteeringList, setVolunteeringList] = useState([]);
  const [donationsList, setDonationsList] = useState([]);
  const [ngosList, setNgosList] = useState([]);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [pulseFilter, setPulseFilter] = useState("all");

  // Participated activity feedback state
  const [participatedCampaigns, setParticipatedCampaigns] = useState([]);
  const [participatedActivities, setParticipatedActivities] = useState([]);
  const [submittedFeedback, setSubmittedFeedback] = useState([]);
  const [feedbackTargetKey, setFeedbackTargetKey] = useState("");
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackDims, setFeedbackDims] = useState({
    Coordination: 5,
    "Field Safety": 5,
    "Resource Readiness": 5,
  });
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Modals state
  const [activeModal, setActiveModal] = useState(null); // 'volunteer' | 'donate' | 'log-hours' | 'workshop-info'
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedVolunteerRecord, setSelectedVolunteerRecord] = useState(null);

  // Form states for modals
  const [volunteerForm, setVolunteerForm] = useState({ 
    role: "On-ground Volunteer", 
    skills: "Emergency Aid, Logistics" 
  });
  const [volunteerDocFile, setVolunteerDocFile] = useState(null);
  const [profileDocFile, setProfileDocFile] = useState(null);
  const [isUploadingProfileDoc, setIsUploadingProfileDoc] = useState(false);

  const [donationForm, setDonationForm] = useState({ amount: "1000", purpose: "Medical & Food Aid", method: "UPI" });

  const fileInputRef = useRef(null);
  const profileFileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3200);
  };

  const getAuthToken = () => localStorage.getItem("token") || "";

  // 1. Fetch Supporter Profile & Dashboard Summary from Real Database
  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const token = getAuthToken();
      if (!token) return;

      const res = await fetch(`${API_BASE}/supporters/dashboard`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (res.ok) {
        const data = await res.json();
        if (data.supporter) setSupporter(data.supporter);
        if (data.stats) setStats(data.stats);
        if (Array.isArray(data.upcomingActivities)) setUpcomingActivities(data.upcomingActivities);
        if (Array.isArray(data.localCampaigns)) setLocalCampaigns(data.localCampaigns);
        if (Array.isArray(data.recentActivities)) {
          setRecentActivities(data.recentActivities);
        } else if (Array.isArray(data.localCampaigns)) {
          setRecentActivities(data.localCampaigns);
        }
        if (Array.isArray(data.recentActivity)) {
          setRecentActivity(
            data.recentActivity.map((a) => ({
              ...a,
              icon: a.type === "donation" ? HeartHandshake : CheckCircle2
            }))
          );
        }
      }
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    } finally {
      setTimeout(() => {
        setIsLoading(false);
      }, 1000);
    }
  };

  // 2. Fetch Discover Campaigns
  const loadCampaigns = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/supporters/campaigns`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      }
    } catch (err) {
      console.error("Error fetching discover campaigns:", err);
    }
  };

  // 3. Fetch Registered NGOs (for direct donations)
  const loadNgos = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/supporters/ngos`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNgosList(data);
      }
    } catch (err) {
      console.error("Error fetching registered NGOs:", err);
    }
  };

  // 4. Fetch Volunteer Applications & Commitments
  const loadVolunteering = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/supporters/volunteering`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVolunteeringList(data);
      }
    } catch (err) {
      console.error("Error fetching volunteering list:", err);
    }
  };

  // 5. Fetch Donations
  const loadDonations = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/supporters/donations`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDonationsList(data);
      }
    } catch (err) {
      console.error("Error fetching donations:", err);
    }
  };

  // 6. Fetch Open Community Workshops
  const loadWorkshops = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/workshops`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setWorkshopsList(data);
      }
    } catch (err) {
      console.error("Error fetching workshops:", err);
    }
  };

  // 7. Fetch Participated Activities & Submitted Feedback
  const loadFeedbackContext = async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const res = await fetch(`${API_BASE}/feedback/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const camps = Array.isArray(data.participatedCampaigns) ? data.participatedCampaigns : [];
        const acts = Array.isArray(data.participatedActivities) ? data.participatedActivities : [];
        setParticipatedCampaigns(camps);
        setParticipatedActivities(acts);
        setSubmittedFeedback(Array.isArray(data.submittedFeedback) ? data.submittedFeedback : []);
        if (acts.length > 0) {
          setFeedbackTargetKey((prev) => prev || `act:${acts[0].campaign_id}:${acts[0].title}`);
        } else if (camps.length > 0) {
          setFeedbackTargetKey((prev) => prev || `camp:${camps[0].campaign_id}:`);
        }
      }
    } catch (err) {
      console.error("Error fetching feedback context:", err);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackTargetKey || !feedbackComment.trim()) {
      showToast("Select a participated activity and enter your feedback.");
      return;
    }
    const parts = feedbackTargetKey.split(":");
    const campaignId = Number(parts[1]);
    const activityTitle = parts.slice(2).join(":") || "";

    setIsSubmittingFeedback(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          campaignId,
          activityTitle,
          comment: feedbackComment.trim(),
          dimensions: feedbackDims,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit feedback.");
      setSubmittedFeedback((prev) => [data, ...prev]);
      setFeedbackComment("");
      showToast("Activity feedback submitted!");
    } catch (err) {
      showToast(err.message || "Failed to submit feedback.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    loadCampaigns();
    loadWorkshops();
    loadNgos();
    loadVolunteering();
    loadDonations();
    loadFeedbackContext();
  }, []);

  // Handle Volunteer Application Submit (Enforcing Supporting Document Upload)
  const handleVolunteerSubmit = async (e) => {
    e.preventDefault();

    if (!volunteerDocFile && !supporter.resumePath) {
      showToast("Please upload a CV or supporting document to apply.");
      return;
    }

    try {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append("campaignId", selectedCampaign?.id || "");
      formData.append("role", volunteerForm.role);
      formData.append("skills", volunteerForm.skills);
      if (volunteerDocFile) {
        formData.append("document", volunteerDocFile);
      }

      const res = await fetch(`${API_BASE}/supporters/volunteer`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Application & document submitted for NGO review!");
        setActiveModal(null);
        setVolunteerDocFile(null);
        loadDashboardData();
        loadVolunteering();
      } else {
        showToast(data.error || "Error submitting application.");
      }
    } catch (err) {
      showToast("Unable to reach server. Please try again.");
    }
  };

  // Handle Profile Document Upload (CV / Resume in Profile Section)
  const handleProfileDocUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingProfileDoc(true);
    try {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append("document", file);

      const res = await fetch(`${API_BASE}/supporters/profile/document`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (res.ok) {
        showToast("CV / Supporting document updated successfully!");
        setSupporter((prev) => ({ ...prev, resumePath: data.resumePath }));
      } else {
        showToast(data.error || "Failed to upload document.");
      }
    } catch (err) {
      showToast("Upload failed.");
    } finally {
      setIsUploadingProfileDoc(false);
    }
  };

  // Handle Donation Submit
  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCampaign && !selectedNgo) {
      showToast("Please select a registered NGO or campaign to donate to.");
      return;
    }

    try {
      const token = getAuthToken();
      let campId = null;
      if (selectedCampaign) {
        if (selectedCampaign.rawId) {
          campId = selectedCampaign.rawId;
        } else if (selectedCampaign.id) {
          const digits = String(selectedCampaign.id).replace(/\D/g, '');
          if (digits) campId = parseInt(digits, 10);
        }
      }

      let ngoId = null;
      if (selectedCampaign?.ngo_id || selectedCampaign?.ngoId) {
        ngoId = selectedCampaign.ngo_id || selectedCampaign.ngoId;
      } else if (selectedNgo?.id) {
        ngoId = selectedNgo.id;
      }

      const res = await fetch(`${API_BASE}/supporters/donate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          campaignId: campId,
          ngoId: ngoId,
          amount: parseFloat(donationForm.amount) || 500,
          purpose: donationForm.purpose,
          method: donationForm.method
        })
      });

      if (res.ok) {
        const recipientName = selectedCampaign ? selectedCampaign.name : (selectedNgo?.org_name || "the NGO");
        showToast(`Thank you! ₹${donationForm.amount} donation recorded for ${recipientName}.`);
        setActiveModal(null);
        loadDashboardData();
        loadDonations();
      } else {
        showToast("Error processing donation.");
      }
    } catch (err) {
      showToast("Unable to reach server.");
    }
  };



  const handleRegisterWorkshop = async (ws) => {
    if (!ws || registeringWorkshopId === ws.id) return;
    setRegisteringWorkshopId(ws.id);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE}/workshops/${ws.id}/register`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to register.");
      const updatedWs = data.workshop || ws;
      setWorkshopsList((prev) =>
        prev.map((item) => (item.id === ws.id ? { ...item, ...updatedWs } : item))
      );
      setSelectedWorkshop((prev) =>
        prev && prev.id === ws.id ? { ...prev, ...updatedWs } : prev
      );
      setRegisteredWorkshopIds((prev) =>
        prev.includes(ws.id) ? prev : [...prev, ws.id]
      );
      showToast(`Registered for ${ws.title}!`);
      if (ws.form_url && ws.form_url.trim().startsWith("http")) {
        window.open(ws.form_url.trim(), "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(err.message || "Registration failed.");
    } finally {
      setRegisteringWorkshopId(null);
    }
  };

  // Filtered campaigns for discovery
  const filteredCampaigns = campaigns.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.disaster && c.disaster.toLowerCase().includes(q)) ||
      (c.region && c.region.toLowerCase().includes(q)) ||
      (c.org_name && c.org_name.toLowerCase().includes(q))
    );
  });

  const isApprovedVolStatus = (s) =>
    ["active", "accepted", "approved", "completed"].includes((s || "").toLowerCase());
  const isDeclinedVolStatus = (s) =>
    ["rejected", "declined"].includes((s || "").toLowerCase());
  const formatVolStatusLabel = (s, detailed = false) => {
    const low = (s || "").toLowerCase();
    if (low === "completed") return "Completed";
    if (isApprovedVolStatus(low)) return detailed ? "Approved & Assigned" : "Approved";
    if (isDeclinedVolStatus(low)) return "Declined";
    return "Pending Review";
  };

  const applicationStatusByCampaignId = volunteeringList.reduce((acc, v) => {
    const cid = Number(v.campaign_id);
    if (!Number.isFinite(cid)) return acc;
    const normalized = isApprovedVolStatus(v.status)
      ? "active"
      : isDeclinedVolStatus(v.status)
        ? "rejected"
        : "pending";
    if (!acc[cid] || normalized === "active") {
      acc[cid] = normalized;
    }
    return acc;
  }, {});

  const feedbackOptions =
    participatedActivities.length > 0
      ? participatedActivities.map((a) => ({
          key: `act:${a.campaign_id}:${a.title}`,
          label: `${a.title} — ${a.campaign_name}${a.date ? ` (${new Date(a.date).toLocaleDateString()})` : ""}`,
        }))
      : participatedCampaigns.map((c) => ({
          key: `camp:${c.campaign_id}:`,
          label: `${c.campaign_name} (${c.role || "Field Volunteer"})`,
        }));

  const urgentCampaignsCount = campaigns.filter((c) => Boolean(c.is_urgent || c.isUrgent)).length;
  const pendingApplicationsCount = volunteeringList.filter(
    (v) => (v.status || "").toLowerCase() === "pending" || v.status === "APPLIED"
  ).length;
  const approvedApplicationsCount = volunteeringList.filter((v) =>
    isApprovedVolStatus(v.status)
  ).length;
  const readinessPct =
    40 + (supporter.resumePath ? 35 : 0) + (volunteeringList.length > 0 ? 25 : 0);
  const readinessDashOffset = Number((113.1 * (1 - readinessPct / 100)).toFixed(1));

  const filteredPulseActivities = recentActivities.filter((item) => {
    if (pulseFilter === "urgent") return Boolean(item.isUrgent || item.is_urgent);
    if (pulseFilter === "workshops") return item.type === "workshop";
    return true;
  });

  return (
    <div id="appshell" className="supporter-dashboard-root min-h-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-800 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-fade-in">
          <Check size={18} className="text-emerald-300" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <SupporterSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        supporterName={supporter.name}
        campaignsCount={campaigns.length}
        pendingApplicationsCount={pendingApplicationsCount}
      />

      {/* Main Content Area */}
      <div id="main">
        {/* Top Utility Bar */}
        <header id="topbar">
          <button
            id="menu-btn"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={18} />
          </button>

          <div className="sup-live-pill">
            <span className="sup-ping-dot" />
            <span>
              <strong style={{ fontWeight: 600, color: "#18231B" }}>
                {campaigns.length} Active Relief Operation{campaigns.length === 1 ? "" : "s"}
              </strong>
              {urgentCampaignsCount > 0 ? ` · ${urgentCampaignsCount} urgent` : ""}
            </span>
          </div>

          <div className="topbar-right">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setActiveTab("discover")}
              style={{ borderRadius: "999px", padding: "6px 12px" }}
            >
              <Compass size={14} /> Discover
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSelectedCampaign(null);
                setSelectedNgo(ngosList.length > 0 ? ngosList[0] : null);
                setActiveModal("donate");
              }}
              style={{ borderRadius: "999px", padding: "7px 15px" }}
            >
              <HeartHandshake size={14} /> Donate
            </button>
            <button
              className="icon-btn"
              aria-label="Notifications"
              onClick={() => setActiveTab("notifications")}
              style={{
                background: "#FFFFFF",
                borderColor: "var(--border)",
                borderRadius: "999px",
                padding: "7px",
              }}
            >
              <Bell size={16} />
              {recentActivity.length > 0 && <span className="dot-badge" />}
            </button>
            <button
              type="button"
              className="sup-user-pill"
              onClick={() => setActiveTab("profile")}
            >
              <span className="sup-user-avatar">
                {supporter.name ? supporter.name.charAt(0).toUpperCase() : "S"}
              </span>
              <span className="hidden sm:inline text-[13px] font-semibold text-ink">
                {supporter.name || "Supporter"}
              </span>
            </button>
          </div>
        </header>

        {/* Dynamic Views */}
        <div id="content" className="w-full">
          {isLoading ? (
            <SupporterDashboardSkeleton />
          ) : (
            <>
              {/* 1. OVERVIEW TAB (Opens directly into 4-Column Bento KPI Strip + 7/5 Split) */}
              {activeTab === "overview" && (
                <div>
                  {/* 4-Column Bento KPI Strip */}
                  <section className="sup-kpi-grid">
                    {/* KPI 1: Available Campaigns */}
                    <div
                      onClick={() => setActiveTab("discover")}
                      className="sup-bento sup-bento-interactive p-5 flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#14532D] flex items-center justify-center">
                          <Compass size={19} />
                        </div>
                        <svg width="70" height="26" viewBox="0 0 74 28" fill="none" aria-hidden="true">
                          <path
                            d="M2 22 C12 20, 18 14, 26 16 C34 18, 42 8, 52 10 C60 11, 66 5, 72 3"
                            stroke="#14532D"
                            strokeWidth="2"
                            strokeLinecap="round"
                            fill="none"
                          />
                          <circle cx="72" cy="3" r="2.5" fill="#14532D" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-medium text-ink-soft">Available Campaigns</div>
                        <div className="flex items-baseline justify-between mt-1 gap-2">
                          <span className="text-[28px] font-bold text-ink tabular-nums leading-none">
                            {stats.campaigns}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-[11px] font-semibold">
                            {urgentCampaignsCount > 0 ? `${urgentCampaignsCount} urgent` : "Active"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* KPI 2: Volunteer Applications */}
                    <div
                      onClick={() => setActiveTab("applications")}
                      className="sup-bento sup-bento-interactive p-5 flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
                          <ClipboardList size={19} />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            pendingApplicationsCount > 0
                              ? "bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C]"
                              : "bg-[#DCFCE7] text-[#14532D]"
                          }`}
                        >
                          {pendingApplicationsCount > 0
                            ? `${pendingApplicationsCount} In Review`
                            : `${approvedApplicationsCount} Approved`}
                        </span>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-medium text-ink-soft">Volunteer Applications</div>
                        <div className="flex items-center justify-between gap-3 mt-1.5">
                          <span className="text-[28px] font-bold text-ink tabular-nums leading-none">
                            {stats.activities}
                          </span>
                          <div className="flex items-center gap-1 w-24">
                            <div
                              className="h-1.5 flex-1 rounded-full"
                              style={{ background: stats.activities > 0 ? "#14532D" : "#ECECE5" }}
                            />
                            <div
                              className="h-1.5 flex-1 rounded-full"
                              style={{
                                background:
                                  pendingApplicationsCount > 0
                                    ? "#D97706"
                                    : approvedApplicationsCount > 0
                                      ? "#14532D"
                                      : "#ECECE5",
                              }}
                            />
                            <div
                              className="h-1.5 flex-1 rounded-full"
                              style={{ background: approvedApplicationsCount > 0 ? "#14532D" : "#ECECE5" }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* KPI 3: Total Donated */}
                    <div
                      onClick={() => {
                        setSelectedCampaign(null);
                        setSelectedNgo(ngosList.length > 0 ? ngosList[0] : null);
                        setActiveModal("donate");
                      }}
                      className={`${
                        stats.totalDonatedAmount === 0 ? "sup-bento-amber" : "sup-bento sup-bento-interactive"
                      } p-5 flex flex-col justify-between gap-3 cursor-pointer`}
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            stats.totalDonatedAmount === 0
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-[#DCFCE7] text-[#14532D]"
                          }`}
                        >
                          <HeartHandshake size={19} />
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            stats.totalDonatedAmount === 0
                              ? "bg-[#FEF3C7] text-[#92400E]"
                              : "bg-[#DCFCE7] text-[#14532D]"
                          }`}
                        >
                          {stats.totalDonatedAmount === 0
                            ? "Ready"
                            : `${stats.totalDonations} donation${stats.totalDonations === 1 ? "" : "s"}`}
                        </span>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-medium text-ink-soft">Total Donated</div>
                        <div className="text-[28px] font-bold text-ink tabular-nums leading-none mt-1">
                          ₹{stats.totalDonatedAmount ? stats.totalDonatedAmount.toLocaleString("en-IN") : "0"}
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="text-ink-faint">
                            {stats.totalDonatedAmount === 0 ? "₹500 funds 1 ration kit" : "80G verified"}
                          </span>
                          <span className="font-bold text-[#B45309] whitespace-nowrap">
                            {stats.totalDonatedAmount === 0 ? "Donate →" : "Contribute →"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* KPI 4: Volunteer Readiness (SVG Ring from Real Profile State) */}
                    <div
                      onClick={() => setActiveTab("settings")}
                      className="sup-bento sup-bento-interactive p-5 flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#14532D] flex items-center justify-center">
                          <ShieldCheck size={19} />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] text-[11px] font-semibold">
                          {supporter.resumePath ? "CV Ready" : "Upload CV"}
                        </span>
                      </div>
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <div className="text-[12.5px] font-medium text-ink-soft">Field Readiness</div>
                          <div className="text-[24px] font-bold text-ink leading-none mt-1">
                            {readinessPct === 100 ? "Verified" : "In Setup"}
                          </div>
                          <div className="text-[11px] text-ink-faint mt-1.5">
                            {[supporter.city, supporter.state].filter(Boolean).join(", ") || "Aadhaar verified"}
                          </div>
                        </div>
                        <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
                            <circle cx="22" cy="22" r="18" fill="none" stroke="#ECECE5" strokeWidth="4" />
                            <circle
                              cx="22"
                              cy="22"
                              r="18"
                              fill="none"
                              stroke="#14532D"
                              strokeWidth="4"
                              strokeLinecap="round"
                              strokeDasharray="113.1"
                              strokeDashoffset={readinessDashOffset}
                            />
                          </svg>
                          <span className="absolute text-[10.5px] font-bold text-[#14532D] tabular-nums">
                            {readinessPct}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 7 / 5 Asymmetric Bento Workspace */}
                  <section className="sup-split">
                    {/* LEFT COLUMN (7 cols): Your Volunteer Commitments */}
                    <div className="flex flex-col gap-3.5">
                      <div className="flex items-center justify-between px-0.5">
                        <h2 className="text-[16px] font-bold text-ink tracking-tight">
                          Your Volunteer Commitments
                        </h2>
                        {upcomingActivities.length > 0 && (
                          <button
                            onClick={() => setActiveTab("applications")}
                            className="text-[12.5px] font-semibold text-verified hover:underline cursor-pointer"
                          >
                            View all
                          </button>
                        )}
                      </div>

                      {upcomingActivities.length === 0 ? (
                        <div className="sup-bento p-8 text-center">
                          <p className="text-ink font-semibold text-sm">No volunteer commitments yet</p>
                          <button
                            onClick={() => setActiveTab("discover")}
                            className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#14532D] text-white cursor-pointer"
                          >
                            <Compass size={13} /> Discover Campaigns
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4">
                          {upcomingActivities.map((activity) => {
                            const isApproved = isApprovedVolStatus(activity.status);
                            const isDeclined = isDeclinedVolStatus(activity.status);
                            return (
                              <article
                                key={activity.id}
                                className="sup-bento sup-bento-interactive p-5 flex flex-col justify-between gap-4"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                  <div className="flex items-start gap-3.5">
                                    <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center shrink-0">
                                      <ShieldCheck size={18} />
                                    </div>
                                    <div>
                                      <h3 className="text-[15px] font-bold text-ink leading-snug">
                                        {activity.title}
                                      </h3>
                                      <p className="text-[13px] text-ink-soft mt-0.5">{activity.campaign}</p>
                                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[12px] text-ink-faint">
                                        <span className="inline-flex items-center gap-1">
                                          <Calendar size={13} /> {activity.date}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                          <MapPin size={13} /> {activity.location}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                                      isApproved
                                        ? "bg-[#DCFCE7] text-[#14532D]"
                                        : isDeclined
                                          ? "bg-red-50 text-red-700"
                                          : "bg-[#FEF3C7] text-[#92400E]"
                                    }`}
                                  >
                                    {formatVolStatusLabel(activity.status)}
                                  </span>
                                </div>

                                {/* 3-Step Horizontal Application Stepper */}
                                <div className="flex items-center gap-2 pt-3 border-t border-hairline">
                                  <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#14532D] shrink-0">
                                    <span className="w-4 h-4 rounded-full bg-[#14532D] text-white flex items-center justify-center text-[10px]">
                                      ✓
                                    </span>
                                    Applied
                                  </div>
                                  <div className="h-[2px] flex-1 bg-[#14532D] rounded-full" />
                                  <div
                                    className={`flex items-center gap-1.5 text-[11.5px] font-semibold shrink-0 ${
                                      isApproved
                                        ? "text-[#14532D]"
                                        : isDeclined
                                          ? "text-red-700"
                                          : "text-[#B45309]"
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                                        isApproved
                                          ? "bg-[#14532D] text-white"
                                          : isDeclined
                                            ? "bg-red-100 text-red-700"
                                            : "bg-[#FEF3C7] border-2 border-[#D97706]"
                                      }`}
                                    >
                                      {isApproved ? "✓" : isDeclined ? "✕" : ""}
                                    </span>
                                    {isDeclined ? "Reviewed" : "Under Review"}
                                  </div>
                                  <div
                                    className={`h-[2px] flex-1 rounded-full ${
                                      isApproved ? "bg-[#14532D]" : "border-t-2 border-dashed border-[#D5D2C6]"
                                    }`}
                                  />
                                  <div
                                    className={`flex items-center gap-1.5 text-[11.5px] shrink-0 ${
                                      isApproved ? "font-semibold text-[#14532D]" : "font-medium text-ink-faint"
                                    }`}
                                  >
                                    <span
                                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                                        isApproved
                                          ? "bg-[#14532D] text-white"
                                          : "border-2 border-[#D5D2C6]"
                                      }`}
                                    >
                                      {isApproved ? "✓" : ""}
                                    </span>
                                    Confirmed
                                  </div>
                                </div>

                                <div className="flex items-center justify-end">
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab(isApproved ? "commitments" : "applications")}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F4EF] hover:bg-[#14532D] hover:text-white text-[12px] font-semibold text-ink transition-colors cursor-pointer"
                                  >
                                    <span>View status</span>
                                    <ChevronRight size={14} />
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* RIGHT COLUMN (5 cols): Recent Activity Feed with Working Filters */}
                    <div className="sup-bento p-5 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[16px] font-bold text-ink tracking-tight">Recent Activity</h2>
                        <button
                          onClick={() => setActiveTab("discover")}
                          className="text-[12.5px] font-semibold text-verified hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Explore all</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>

                      <div className="sup-pulse-tabs" role="tablist">
                        {[
                          { id: "all", label: "All" },
                          { id: "urgent", label: "Urgent" },
                          { id: "workshops", label: "Workshops" },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            onClick={() => setPulseFilter(tab.id)}
                            className={`sup-pulse-tab ${pulseFilter === tab.id ? "active" : ""}`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {filteredPulseActivities.length === 0 ? (
                        <div className="py-8 text-center text-xs text-ink-faint">
                          No matching items right now.
                        </div>
                      ) : (
                        <div className="divide-y divide-hairline -mx-2">
                          {filteredPulseActivities.slice(0, 6).map((item) => {
                            const isWorkshop = item.type === "workshop";
                            const isUrgent = Boolean(item.isUrgent || item.is_urgent);
                            const locString = item.city || item.region || item.location || "On-ground";
                            return (
                              <div
                                key={`${item.type || "campaign"}-${item.id}`}
                                onClick={() => {
                                  if (isWorkshop) {
                                    setSelectedWorkshop(item);
                                    setActiveModal("workshop-info");
                                  } else {
                                    setSelectedCampaign(item);
                                    setActiveModal("campaign-info");
                                  }
                                }}
                                className="px-2.5 py-3 flex items-center justify-between gap-3 cursor-pointer rounded-xl hover:bg-[#F5F4EF]/80 transition-colors group"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  {isUrgent ? (
                                    <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-rose-100 text-rose-800 border border-rose-200">
                                      Urgent
                                    </span>
                                  ) : isWorkshop ? (
                                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase bg-sky-50 text-sky-700 border border-sky-200">
                                      Workshop
                                    </span>
                                  ) : (
                                    <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase bg-[#DCFCE7] text-[#14532D] border border-[#BBF7D0]">
                                      Relief
                                    </span>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[13.5px] font-semibold text-ink group-hover:text-[#14532D] transition-colors truncate leading-snug">
                                      {item.title || item.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 text-[11.5px] text-ink-faint mt-0.5 truncate">
                                      <span className="truncate">
                                        {item.orgName || item.org_name || "Verified NGO"}
                                      </span>
                                      {item.date && (
                                        <>
                                          <span>·</span>
                                          <span className="shrink-0">{item.date}</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {locString && (
                                    <div
                                      className="relative flex items-center"
                                      onMouseEnter={() => setHoveredLocationId(item.id)}
                                      onMouseLeave={() => setHoveredLocationId(null)}
                                    >
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setHoveredLocationId(hoveredLocationId === item.id ? null : item.id);
                                        }}
                                        className="p-1.5 rounded-md text-ink-faint hover:text-[#14532D] hover:bg-white transition-colors"
                                        title={locString}
                                        aria-label={`Location: ${locString}`}
                                      >
                                        <MapPin size={14} />
                                      </button>
                                      {hoveredLocationId === item.id && (
                                        <div
                                          role="tooltip"
                                          className="absolute right-0 bottom-full mb-1.5 px-2.5 py-1 text-[11px] font-medium text-white bg-slate-900 rounded-md shadow-lg pointer-events-none whitespace-nowrap z-50"
                                        >
                                          {locString}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  <ChevronRight size={15} className="text-ink-faint group-hover:text-[#14532D]" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              )}

          {/* 2. DISCOVER CAMPAIGNS TAB */}
          {activeTab === "discover" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="font-display text-2xl font-bold text-ink">Discover Campaigns</h1>
                  {(supporter.city || supporter.state) && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-hairline text-[11.5px] font-medium text-ink-soft">
                      <MapPin size={12} className="text-[#14532D]" />
                      Nearest to {[supporter.city, supporter.state].filter(Boolean).join(", ")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-3 text-ink-soft" />
                  <input
                    type="text"
                    placeholder="Search by disaster, region, NGO..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 text-sm border border-hairline rounded-lg w-full sm:w-72 bg-white focus:outline-emerald-600"
                  />
                </div>
              </div>

              {filteredCampaigns.length === 0 ? (
                <div className="p-12 text-center border border-dashed border-hairline rounded-xl bg-white/40">
                  <Compass size={32} className="mx-auto text-ink-soft mb-2 opacity-50" />
                  <p className="text-ink font-medium">No campaigns found</p>
                  <p className="text-sm text-ink-soft mt-1">Active relief campaigns published by NGOs will appear here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredCampaigns.map((camp) => (
                    <DiscoverCampaignCard
                      key={camp.id}
                      camp={camp}
                      serverBase={SERVER_BASE}
                      applicationStatus={applicationStatusByCampaignId[Number(camp.rawId || camp.id)] || null}
                      onApplyVolunteer={(c) => {
                        setSelectedCampaign(c);
                        setVolunteerDocFile(null);
                        setActiveModal("volunteer");
                      }}
                      onDonate={(c) => {
                        setSelectedCampaign(c);
                        setSelectedNgo(null);
                        setActiveModal("donate");
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WORKSHOPS TAB */}
          {activeTab === "workshops" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink">Community Workshops</h1>
                </div>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-3 text-ink-soft" />
                  <input
                    type="text"
                    placeholder="Search workshops by title, city, NGO..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 text-sm border border-hairline rounded-lg w-full sm:w-72 bg-white focus:outline-emerald-600"
                  />
                </div>
              </div>

              {workshopsList.filter(w => {
                const q = searchQuery.toLowerCase();
                return (
                  (w.title && w.title.toLowerCase().includes(q)) ||
                  (w.city && w.city.toLowerCase().includes(q)) ||
                  (w.location && w.location.toLowerCase().includes(q)) ||
                  (w.org_name && w.org_name.toLowerCase().includes(q))
                );
              }).length === 0 ? (
                <div className="p-12 text-center border border-dashed border-hairline rounded-xl bg-white/40">
                  <GraduationCap size={32} className="mx-auto text-ink-soft mb-2 opacity-50" />
                  <p className="text-ink font-medium">No workshops found</p>
                  <p className="text-sm text-ink-soft mt-1">Upcoming community workshops organized by NGOs will appear here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {workshopsList.filter(w => {
                    const q = searchQuery.toLowerCase();
                    return (
                      (w.title && w.title.toLowerCase().includes(q)) ||
                      (w.city && w.city.toLowerCase().includes(q)) ||
                      (w.location && w.location.toLowerCase().includes(q)) ||
                      (w.org_name && w.org_name.toLowerCase().includes(q))
                    );
                  }).map((ws) => (
                    <div
                      key={ws.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eaf6ee] text-[#0e632d] border border-[#b8e2c5]">
                            Workshop
                          </span>
                          {ws.city && (
                            <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                              <MapPin size={13} className="text-[#0e632d]" />
                              {ws.city}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display text-base md:text-lg font-bold text-slate-900 mb-1 leading-snug">
                          {ws.title}
                        </h3>
                        <p className="text-xs text-[#0e632d] font-semibold mb-3">
                          By {ws.org_name || "Verified NGO Partner"}
                        </p>

                        <div className="space-y-1.5 mb-4 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          <div className="flex items-center gap-2">
                            <Calendar size={13} className="text-slate-400 shrink-0" />
                            <span>{ws.date || "Upcoming"}{ws.time ? ` · ${ws.time}` : ""}</span>
                          </div>
                          {ws.location && (
                            <div className="flex items-center gap-2 truncate">
                              <MapPin size={13} className="text-slate-400 shrink-0" />
                              <span className="truncate">{ws.location}</span>
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 font-medium">
                            Seats: {ws.registered_count || 0} / {ws.target_capacity || 50}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center gap-2.5">
                        <button
                          onClick={() => {
                            setSelectedWorkshop(ws);
                            setActiveModal("workshop-info");
                          }}
                          className="flex-1 py-2 text-xs md:text-sm font-semibold rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors text-center cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          disabled={
                            registeringWorkshopId === ws.id ||
                            registeredWorkshopIds.includes(ws.id) ||
                            (ws.registered_count || 0) >= (ws.target_capacity || 50)
                          }
                          onClick={() => handleRegisterWorkshop(ws)}
                          className="flex-1 py-2 text-xs md:text-sm font-semibold rounded-lg bg-[#0e632d] hover:bg-[#0a4d23] text-white transition-colors text-center shadow-xs cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {registeredWorkshopIds.includes(ws.id)
                            ? "Registered ✓"
                            : (ws.registered_count || 0) >= (ws.target_capacity || 50)
                              ? "Full"
                              : registeringWorkshopId === ws.id
                                ? "Registering..."
                                : "Register"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. APPLICATIONS TAB */}
          {activeTab === "applications" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink">Volunteer Applications</h1>
                </div>
                <button
                  onClick={() => setActiveTab("discover")}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700"
                >
                  <Compass size={16} />
                  Apply for more
                </button>
              </div>

              {volunteeringList.length === 0 ? (
                <div className="p-12 text-center border border-dashed border-hairline rounded-xl bg-white/40">
                  <ClipboardList size={32} className="mx-auto text-ink-soft mb-2 opacity-50" />
                  <p className="text-ink font-medium">No volunteer applications submitted yet</p>
                  <p className="text-sm text-ink-soft mt-1">Browse active campaigns to apply as a volunteer.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {volunteeringList.map((vol) => (
                    <div
                      key={vol.id}
                      className="p-5 bg-white border border-hairline rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-display text-base font-semibold text-ink">
                            {vol.role || "Volunteer"}
                          </h3>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              isApprovedVolStatus(vol.status)
                                ? "bg-emerald-100 text-emerald-800"
                                : isDeclinedVolStatus(vol.status)
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {formatVolStatusLabel(vol.status)}
                          </span>
                        </div>
                        <p className="text-sm text-ink-soft">
                          Campaign: <span className="font-medium text-ink">{vol.campaign_name || "Relief Mission"}</span> ({vol.region || "On-ground"})
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-soft pt-1">
                          <span>Applied on {vol.applied_on ? new Date(vol.applied_on).toLocaleDateString() : "Recently"}</span>
                          {vol.document_path && (
                            <a
                              href={`${SERVER_BASE}/${vol.document_path}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-700 hover:underline flex items-center gap-1 font-medium"
                            >
                              <FileText size={12} /> View Uploaded Supporting Document
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                          isApprovedVolStatus(vol.status)
                            ? 'bg-emerald-100 text-emerald-800' 
                            : isDeclinedVolStatus(vol.status)
                            ? 'bg-red-100 text-red-800' 
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {formatVolStatusLabel(vol.status, true)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. COMMITMENTS TAB */}
          {activeTab === "commitments" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">Active Commitments</h1>
              </div>

              {volunteeringList.filter(v => isApprovedVolStatus(v.status)).length === 0 ? (
                <div className="p-12 text-center border border-dashed border-hairline rounded-xl bg-white/40">
                  <p className="text-ink font-medium">No approved commitments yet</p>
                  <p className="text-sm text-ink-soft mt-1">
                    Once an NGO approves your volunteer application, your scheduled mission will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {volunteeringList.filter(v => isApprovedVolStatus(v.status)).map((act) => (
                    <div
                      key={act.id}
                      className="p-6 bg-white border border-hairline rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                          <h3 className="font-display text-lg font-semibold text-ink">{act.role || "Volunteer Mission"}</h3>
                        </div>
                        <p className="text-sm text-ink-soft">
                          Campaign: <span className="font-medium text-ink">{act.campaign_name}</span> ({act.region || "On-ground"})
                        </p>
                        <p className="text-xs text-ink-faint mt-1">
                          Organized by {act.org_name || "Verified NGO Partner"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Active Duty
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. DONATIONS TAB */}
          {activeTab === "donations" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink">Donations &amp; Contributions</h1>
                </div>
                <button
                  onClick={() => {
                    setSelectedCampaign(null);
                    setSelectedNgo(ngosList.length > 0 ? ngosList[0] : null);
                    setActiveModal("donate");
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 shadow-xs"
                >
                  <HeartHandshake size={16} />
                  Make a donation
                </button>
              </div>

              {/* Total Donated Card (REAL DATA) */}
              <div className="bg-emerald-900 text-white rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-emerald-200 text-xs font-semibold tracking-wider uppercase">
                    Total Cumulative Donations
                  </p>
                  <p className="font-display text-3xl md:text-4xl font-bold mt-1">
                    ₹{stats.totalDonatedAmount ? stats.totalDonatedAmount.toLocaleString("en-IN") : "0"}
                  </p>
                  <p className="text-emerald-200 text-xs mt-1">
                    100% routed through 80G tax-exempt verified relief funds.
                  </p>
                </div>
                <div className="bg-white/10 px-4 py-3 rounded-lg border border-white/20 text-center">
                  <p className="text-2xl font-bold">{donationsList.length}</p>
                  <p className="text-xs text-emerald-200">Donations Made</p>
                </div>
              </div>

              {/* Donation History Table */}
              <div className="bg-white border border-hairline rounded-xl overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-hairline font-display text-base font-semibold text-ink">
                  Donation History
                </div>
                {donationsList.length === 0 ? (
                  <div className="p-8 text-center text-ink-soft text-sm">
                    No donation records found yet. Click "Make a donation" to contribute!
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 border-b border-hairline text-xs font-semibold text-ink-soft">
                        <tr>
                          <th className="px-6 py-3">Cause / Recipient</th>
                          <th className="px-6 py-3">Type</th>
                          <th className="px-6 py-3">Amount</th>
                          <th className="px-6 py-3">Method</th>
                          <th className="px-6 py-3">Date</th>
                          <th className="px-6 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {donationsList.map((d) => (
                          <tr key={d.id} className="hover:bg-gray-50/50">
                            <td className="px-6 py-4 font-medium text-ink">
                              {d.campaign_name ? (
                                <div>
                                  <div className="font-semibold text-ink">{d.campaign_name}</div>
                                  <div className="text-xs text-ink-soft">{d.ngo_name ? `NGO: ${d.ngo_name}` : (d.purpose || "Relief Mission")}</div>
                                </div>
                              ) : (
                                <div>
                                  <div className="font-semibold text-ink">{d.ngo_name || "Registered NGO Partner"}</div>
                                  <div className="text-xs text-ink-soft">{d.purpose || "General NGO Support"}</div>
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {d.campaign_name ? (
                                <span className="inline-flex items-center text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                                  Campaign Aid
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-xs font-medium text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                  Direct to NGO
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-semibold text-emerald-700">
                              ₹{parseFloat(d.amount).toLocaleString("en-IN")}
                            </td>
                            <td className="px-6 py-4 text-xs uppercase text-ink-soft">{d.method || "UPI"}</td>
                            <td className="px-6 py-4 text-xs text-ink-soft">
                              {d.date ? new Date(d.date).toLocaleDateString() : "Recent"}
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                <Check size={12} /> Confirmed
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. MY IMPACT TAB */}
          {activeTab === "impact" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">My Impact</h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white border border-hairline rounded-xl shadow-xs">
                  <TrendingUp size={24} className="text-emerald-600 mb-2" />
                  <div className="font-display text-3xl font-bold text-ink">{stats.activities}</div>
                  <p className="text-xs text-ink-soft uppercase font-semibold mt-1">Campaigns Applied / Joined</p>
                  <p className="text-xs text-ink-soft mt-2">Active participation in emergency relief.</p>
                </div>

                <div className="p-6 bg-white border border-hairline rounded-xl shadow-xs">
                  <Award size={24} className="text-emerald-600 mb-2" />
                  <div className="font-display text-3xl font-bold text-ink">{stats.totalDonations}</div>
                  <p className="text-xs text-ink-soft uppercase font-semibold mt-1">Direct Contributions</p>
                  <p className="text-xs text-ink-soft mt-2">Donations made to relief initiatives.</p>
                </div>

                <div className="p-6 bg-white border border-hairline rounded-xl shadow-xs">
                  <IndianRupee size={24} className="text-emerald-600 mb-2" />
                  <div className="font-display text-3xl font-bold text-emerald-700">
                    ₹{stats.totalDonatedAmount ? stats.totalDonatedAmount.toLocaleString("en-IN") : "0"}
                  </div>
                  <p className="text-xs text-ink-soft uppercase font-semibold mt-1">Funds Contributed</p>
                  <p className="text-xs text-ink-soft mt-2">Verified transparent relief expenditures.</p>
                </div>
              </div>
            </div>
          )}

          {/* 7. FEEDBACK TAB (Strictly Scoped to Participated Activities) */}
          {activeTab === "feedback" && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">Feedback</h1>
              </div>

              {feedbackOptions.length === 0 ? (
                <div className="sup-bento p-8 text-center space-y-2">
                  <p className="text-ink font-semibold text-sm">No participated activities eligible for feedback yet</p>
                  <p className="text-xs text-ink-soft max-w-md mx-auto">
                    Feedback is verified per activity and unlocks once an NGO approves your volunteer participation in a campaign.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("applications")}
                      className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#F5F4EF] text-ink border border-hairline hover:bg-[#ECECE5] cursor-pointer"
                    >
                      View Applications
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("discover")}
                      className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#14532D] text-white hover:bg-[#0F3D21] cursor-pointer"
                    >
                      Discover Campaigns
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="sup-bento p-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Submit Participated Activity Feedback
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-ink-soft uppercase mb-1.5">
                      Participated Activity / Campaign
                    </label>
                    <select
                      required
                      value={feedbackTargetKey}
                      onChange={(e) => setFeedbackTargetKey(e.target.value)}
                      className="w-full p-2.5 text-sm border border-hairline rounded-xl bg-[#FAF9F5] text-ink font-medium focus:outline-emerald-700"
                    >
                      {feedbackOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Object.keys(feedbackDims).map((dim) => (
                      <div key={dim} className="p-3 rounded-xl bg-[#FAF9F5] border border-hairline">
                        <div className="text-xs font-semibold text-ink mb-2">{dim}</div>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() => setFeedbackDims((prev) => ({ ...prev, [dim]: score }))}
                              className={`flex-1 py-1 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                                feedbackDims[dim] === score
                                  ? "bg-[#14532D] text-white border-[#14532D]"
                                  : "bg-white text-ink-soft border-hairline hover:bg-[#ECECE5]"
                              }`}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-soft uppercase mb-1.5">
                      Field Observation &amp; Notes
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Share specific observations on coordination, safety, or resource readiness for this activity..."
                      className="w-full p-3 text-sm border border-hairline rounded-xl focus:outline-emerald-700 bg-[#FAF9F5]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingFeedback}
                    className="px-4 py-2 text-sm font-semibold rounded-xl bg-[#14532D] text-white hover:bg-[#0F3D21] disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmittingFeedback ? "Submitting..." : "Submit Activity Feedback"}
                  </button>
                </form>
              )}

              {submittedFeedback.length > 0 && (
                <div className="sup-bento p-5 space-y-3">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Your Submitted Feedback ({submittedFeedback.length})
                  </h3>
                  <div className="divide-y divide-hairline">
                    {submittedFeedback.map((fb) => (
                      <div key={fb.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="text-sm font-semibold text-ink">
                            {fb.campaign_name || "Campaign"}{" "}
                            <span className="text-xs font-normal text-ink-faint">· {fb.source}</span>
                          </div>
                          <span className="text-xs text-ink-faint">
                            {fb.date ? new Date(fb.date).toLocaleDateString() : "Recent"}
                          </span>
                        </div>
                        <p className="text-sm text-ink-soft">{fb.comment}</p>
                        {fb.dimensions && typeof fb.dimensions === "object" && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {Object.entries(fb.dimensions).map(([k, v]) => (
                              <span
                                key={k}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F5F4EF] border border-hairline text-ink-soft"
                              >
                                {k}: {v}/5
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 8. PROFILE & SETTINGS TAB (Includes Supporting Document / CV Upload) */}
          {(activeTab === "profile" || activeTab === "settings") && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">Supporter Profile</h1>
              </div>

              <div className="bg-white border border-hairline rounded-xl p-6 shadow-xs space-y-6">
                <div className="flex items-center gap-4 pb-6 border-b border-hairline">
                  <div className="w-16 h-16 rounded-full bg-verified text-white flex items-center justify-center text-2xl font-bold">
                    {supporter.name ? supporter.name.charAt(0).toUpperCase() : "S"}
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-ink">{supporter.name || "Supporter"}</h2>
                    <p className="text-sm text-ink-soft">{supporter.email}</p>
                    <span className="inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Supporter / Individual Role
                    </span>
                  </div>
                </div>

                {/* Supporting Document / CV Section */}
                <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-base font-semibold text-emerald-950 flex items-center gap-2">
                        <FileText size={18} className="text-emerald-700" />
                        Volunteer CV / Supporting Document
                      </h3>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Required for applying to volunteer. NGOs review this document when approving applications.
                      </p>
                    </div>
                    {supporter.resumePath && (
                      <a
                        href={`${SERVER_BASE}/${supporter.resumePath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5"
                      >
                        <FileText size={13} /> View Current Document
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <input
                      type="file"
                      ref={profileFileInputRef}
                      onChange={handleProfileDocUpload}
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingProfileDoc}
                      onClick={() => profileFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs md:text-sm font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition-colors disabled:opacity-50"
                    >
                      <Upload size={15} />
                      {supporter.resumePath ? "Replace CV / Document" : "Upload CV / Resume (PDF / Doc / Image)"}
                    </button>
                    {isUploadingProfileDoc && (
                      <span className="text-xs text-emerald-800 animate-pulse font-medium">
                        Uploading document...
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                  <div>
                    <label className="text-xs font-semibold text-ink-soft uppercase">Full Name</label>
                    <p className="font-medium text-ink mt-0.5">{supporter.name || "—"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-ink-soft uppercase">Email Address</label>
                    <p className="font-medium text-ink mt-0.5">{supporter.email || "—"}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-ink-soft uppercase">Location</label>
                    <p className="font-medium text-ink mt-0.5">
                      {[supporter.city, supporter.state].filter(Boolean).join(", ") || "—"}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-ink-soft uppercase">Identity Verification</label>
                    <p className="font-medium text-emerald-700 mt-0.5 flex items-center gap-1">
                      <ShieldCheck size={16} /> Aadhaar Verified
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-ink-soft uppercase">Preferred Ways to Help</label>
                    <div className="flex flex-wrap gap-2 mt-1.5">
                      {supporter.helpTypes && supporter.helpTypes.length > 0 ? (
                        supporter.helpTypes.map((ht) => (
                          <span
                            key={ht}
                            className="text-xs font-medium px-2.5 py-1 rounded-md bg-gray-100 text-gray-800 border border-gray-200 capitalize"
                          >
                            {ht.replace("_", " ")}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-ink-soft">Volunteering & Donations</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. NOTIFICATIONS & HISTORY TABS */}
          {(activeTab === "notifications" || activeTab === "history") && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">
                  {activeTab === "notifications" ? "Notifications" : "Activity History"}
                </h1>
              </div>

              <div className="bg-white border border-hairline rounded-xl p-6 shadow-xs divide-y divide-hairline">
                {recentActivity.length === 0 ? (
                  <div className="p-6 text-center text-sm text-ink-soft">
                    No notifications or activity history found yet.
                  </div>
                ) : (
                  recentActivity.map((act) => (
                    <div key={act.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                      <div className="p-2 rounded-full bg-emerald-50 text-emerald-700 mt-0.5">
                        <Bell size={16} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-ink">{act.text}</p>
                        <p className="text-xs text-ink-soft mt-0.5">{act.time}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  </div>

      {/* =========================================================
         MODALS (Volunteer Application, Donation, Log Hours)
         ========================================================= */}

      {/* 1. VOLUNTEER APPLICATION MODAL (With Mandatory Document Upload) */}
      {activeModal === "volunteer" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 supporter-modal-overlay animate-fade-in" data-lenis-prevent>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-hairline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-bold text-ink">Volunteer Application</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 text-ink-soft hover:text-ink rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs text-ink-soft mb-4">
              Applying for: <strong className="text-ink">{selectedCampaign?.name || "Emergency Relief Campaign"}</strong>
            </p>

            <form onSubmit={handleVolunteerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                  Preferred Volunteer Role
                </label>
                <input
                  type="text"
                  required
                  value={volunteerForm.role}
                  onChange={(e) => setVolunteerForm({ ...volunteerForm, role: e.target.value })}
                  placeholder="e.g. Relief Distribution, First Aid, Logistics"
                  className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                  Key Skills &amp; Availability
                </label>
                <input
                  type="text"
                  required
                  value={volunteerForm.skills}
                  onChange={(e) => setVolunteerForm({ ...volunteerForm, skills: e.target.value })}
                  placeholder="e.g. CPR Certified, Truck Driver, Weekend Available"
                  className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600"
                />
              </div>

              {/* MANDATORY CV / SUPPORTING DOCUMENT UPLOAD */}
              <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50/70 space-y-2">
                <label className="block text-xs font-semibold text-amber-900 uppercase">
                  Supporting Document / CV / Resume <span className="text-red-600 font-bold">*</span>
                </label>
                <p className="text-[11px] text-amber-800">
                  Upload a document (PDF, Word, or Image) highlighting your experience or willingness. The NGO will review this before accepting or declining your application.
                </p>

                {supporter.resumePath && !volunteerDocFile && (
                  <p className="text-xs text-emerald-800 font-medium">
                    ✓ Using document on file: <span className="underline">{supporter.resumePath.split('/').pop()}</span> (or upload a new file below)
                  </p>
                )}

                <input
                  type="file"
                  required={!supporter.resumePath}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setVolunteerDocFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-ink file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-700 file:text-white hover:file:bg-emerald-800 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 text-sm font-medium rounded-lg text-ink-soft hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. MAKE A DONATION MODAL */}
      {activeModal === "donate" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 supporter-modal-overlay animate-fade-in" data-lenis-prevent>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-hairline max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-xl font-bold text-ink">
                {selectedCampaign ? "Campaign Donation" : "Direct NGO Donation"}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 text-ink-soft hover:text-ink rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            {selectedCampaign ? (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-xs flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-emerald-900">Campaign: <strong className="font-bold">{selectedCampaign.name}</strong></div>
                  <div className="text-emerald-700 mt-0.5">Organized by {selectedCampaign.org_name || "Verified NGO Partner"} · {selectedCampaign.region}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCampaign(null)}
                  className="text-xs text-emerald-800 hover:text-emerald-950 font-semibold underline shrink-0"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-xs text-emerald-900">
                AidLink is an integrating platform and does not accept donations directly. Please select a <strong>registered NGO</strong> below to support their relief mission directly or link to an active campaign.
              </div>
            )}

            <form onSubmit={handleDonationSubmit} className="space-y-4">
              {!selectedCampaign && (
                <div>
                  <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                    Select Registered NGO <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={selectedNgo?.id || ""}
                    onChange={(e) => {
                      const ngoId = parseInt(e.target.value, 10);
                      const found = ngosList.find(n => n.id === ngoId);
                      setSelectedNgo(found || null);
                    }}
                    className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600 bg-white font-medium text-ink"
                  >
                    <option value="">-- Choose an NGO to support --</option>
                    {ngosList.map((ngo) => (
                      <option key={ngo.id} value={ngo.id}>
                        {ngo.org_name} {ngo.hq ? `(${ngo.hq})` : ""}
                      </option>
                    ))}
                  </select>

                  {selectedNgo && (
                    <>
                      <div className="mt-3">
                        <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                          Select Active Campaign (Optional)
                        </label>
                        <select
                          value={selectedCampaign?.rawId || selectedCampaign?.id || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) {
                              setSelectedCampaign(null);
                            } else {
                              const cId = parseInt(val, 10);
                              const found = campaigns.find(c => (c.rawId || c.id) === cId);
                              setSelectedCampaign(found || { id: cId, rawId: cId, name: campaigns.find(c => (c.rawId || c.id) === cId)?.name || "Emergency Campaign", ngo_id: selectedNgo.id });
                            }
                          }}
                          className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600 bg-white font-medium text-ink"
                        >
                          <option value="">General NGO Relief Fund (Direct Support)</option>
                          {campaigns
                            .filter(c => !selectedNgo || c.ngo_id === selectedNgo.id || c.ngoId === selectedNgo.id || c.org_name === selectedNgo.org_name || c.orgName === selectedNgo.org_name)
                            .map(c => (
                              <option key={c.id} value={c.rawId || c.id}>
                                Campaign: {c.name} ({c.region})
                              </option>
                            ))}
                        </select>
                      </div>

                      <div className="mt-2 p-2.5 rounded-lg bg-gray-50 border border-hairline text-xs text-ink-soft flex items-start gap-2">
                        <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-ink">{selectedNgo.org_name}</div>
                          <div>{selectedNgo.tagline || (selectedNgo.hq ? `Location: ${selectedNgo.hq}` : 'Verified Relief Organisation')}</div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                  Donation Amount (₹)
                </label>
                <div className="flex gap-2 mb-2">
                  {["500", "1000", "2500", "5000"].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDonationForm({ ...donationForm, amount: amt })}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border ${
                        donationForm.amount === amt
                          ? "bg-emerald-600 text-white border-emerald-600 font-bold"
                          : "border-hairline text-ink hover:bg-gray-50"
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  value={donationForm.amount}
                  onChange={(e) => setDonationForm({ ...donationForm, amount: e.target.value })}
                  placeholder="Custom amount in INR"
                  className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                  Purpose / Aid Allocation
                </label>
                <select
                  value={donationForm.purpose}
                  onChange={(e) => setDonationForm({ ...donationForm, purpose: e.target.value })}
                  className="w-full text-sm p-2.5 border border-hairline rounded-lg focus:outline-emerald-600 bg-white"
                >
                  <option value="Medical & Food Aid">Medical &amp; Emergency Food Aid</option>
                  <option value="Temporary Shelter">Temporary Shelter &amp; Tarpaulins</option>
                  <option value="Clean Drinking Water">Clean Drinking Water &amp; Sanitation</option>
                  <option value="General Relief Fund">General Emergency Response / NGO Fund</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-soft uppercase mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["UPI", "Debit Card", "Net Banking"].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setDonationForm({ ...donationForm, method })}
                      className={`py-2 text-xs font-semibold rounded-lg border text-center ${
                        donationForm.method === method
                          ? "bg-emerald-50 text-emerald-800 border-emerald-500 font-bold"
                          : "border-hairline text-ink-soft hover:bg-gray-50"
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 text-sm font-medium rounded-lg text-ink-soft hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                >
                  Donate ₹{donationForm.amount}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* 4. WORKSHOP INFO MODAL */}
      {activeModal === "workshop-info" && selectedWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 supporter-modal-overlay animate-fade-in" data-lenis-prevent>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#eaf6ee] text-[#0e632d] border border-[#b8e2c5]">
                Training Workshop
              </span>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <h3 className="font-display text-xl font-bold text-slate-900 mb-1">
              {selectedWorkshop.title}
            </h3>
            <p className="text-xs text-[#0e632d] font-semibold mb-4">
              Organized by {selectedWorkshop.orgName || selectedWorkshop.org_name || "Verified NGO Partner"}
            </p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Date & Time</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{selectedWorkshop.date || "Upcoming"}</p>
                <p className="text-xs text-slate-500">{selectedWorkshop.time || "Scheduled"}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-[11px] text-slate-500 font-medium uppercase tracking-wider">Location</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">{selectedWorkshop.city || "On-ground"}</p>
                <p className="text-xs text-slate-500 truncate" title={selectedWorkshop.location}>
                  {selectedWorkshop.location || "Venue details provided upon registration"}
                </p>
              </div>
            </div>

            <div className="mb-5">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">Workshop Details</p>
              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedWorkshop.description || "Hands-on emergency response, logistics coordination, and disaster relief field training."}
              </p>
            </div>

            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#eaf6ee]/60 border border-[#b8e2c5] text-xs text-[#0e632d] mb-5">
              <Info size={15} className="shrink-0 text-[#0e632d]" />
              <span className="font-medium">Participant registration and attendee rosters are coordinated directly by the host organization.</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 text-sm font-medium rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close
              </button>
              {selectedWorkshop.form_url && selectedWorkshop.form_url.trim().startsWith("http") ? (
                <button
                  type="button"
                  onClick={() => handleRegisterWorkshop(selectedWorkshop)}
                  disabled={registeringWorkshopId === selectedWorkshop.id}
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold rounded-lg bg-[#0e632d] hover:bg-[#0a4d23] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {registeredWorkshopIds.includes(selectedWorkshop.id)
                      ? "Registered ✓"
                      : "Register for Workshop"}
                  </span>
                  <ExternalLink size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    registeringWorkshopId === selectedWorkshop.id ||
                    registeredWorkshopIds.includes(selectedWorkshop.id) ||
                    (selectedWorkshop.registered_count || 0) >= (selectedWorkshop.target_capacity || 50)
                  }
                  onClick={() => handleRegisterWorkshop(selectedWorkshop)}
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#0e632d] hover:bg-[#0a4d23] text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {registeredWorkshopIds.includes(selectedWorkshop.id)
                    ? "Registered ✓"
                    : (selectedWorkshop.registered_count || 0) >= (selectedWorkshop.target_capacity || 50)
                      ? "Workshop Full"
                      : registeringWorkshopId === selectedWorkshop.id
                        ? "Registering..."
                        : "Register for Workshop"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. CAMPAIGN INFO MODAL */}
      {activeModal === "campaign-info" && selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 supporter-modal-overlay animate-fade-in" data-lenis-prevent>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-hairline max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {Boolean(selectedCampaign.isUrgent || selectedCampaign.is_urgent) && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-red-600 text-white animate-pulse">
                    ⚡ URGENT RELIEF
                  </span>
                )}
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                  {selectedCampaign.disaster || "Relief Mission"}
                </span>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 text-ink-soft hover:text-ink rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <h3 className="font-display text-xl font-bold text-ink mb-1">
              {selectedCampaign.name || selectedCampaign.title}
            </h3>
            <p className="text-xs text-emerald-800 font-semibold mb-4">
              Organized by {selectedCampaign.orgName || selectedCampaign.org_name || "Verified NGO Partner"}
            </p>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-hairline/80">
                <p className="text-[11px] text-ink-soft font-medium uppercase">Region / Location</p>
                <p className="text-sm font-semibold text-ink mt-0.5">{selectedCampaign.region || selectedCampaign.city || "On-ground"}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl border border-hairline/80">
                <p className="text-[11px] text-ink-soft font-medium uppercase">Target Households</p>
                <p className="text-sm font-semibold text-ink mt-0.5">{selectedCampaign.target_households || selectedCampaign.target || 100} Families</p>
              </div>
            </div>

            <div className="mb-5">
              <p className="text-xs font-semibold text-ink uppercase mb-1">Campaign Objective</p>
              <p className="text-sm text-ink-soft leading-relaxed">
                {selectedCampaign.objective || "Providing immediate emergency relief, rations, clean water, and shelter assistance to affected families."}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-hairline">
              {(() => {
                const modalAppStatus =
                  applicationStatusByCampaignId[Number(selectedCampaign.rawId || selectedCampaign.id)] || null;
                if (modalAppStatus === "pending") {
                  return (
                    <button
                      type="button"
                      disabled
                      className="flex-1 py-2 text-sm font-semibold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-center cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                    >
                      <Clock size={15} /> Awaiting Approval
                    </button>
                  );
                }
                if (modalAppStatus === "active") {
                  return (
                    <button
                      type="button"
                      disabled
                      className="flex-1 py-2 text-sm font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-center cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={15} /> Approved
                    </button>
                  );
                }
                if (modalAppStatus === "rejected") {
                  return (
                    <button
                      type="button"
                      disabled
                      className="flex-1 py-2 text-sm font-semibold rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-center cursor-not-allowed"
                    >
                      Declined
                    </button>
                  );
                }
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setVolunteerDocFile(null);
                      setActiveModal("volunteer");
                    }}
                    className="flex-1 py-2 text-sm font-semibold rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition-colors text-center cursor-pointer"
                  >
                    Apply to Volunteer
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => {
                  setSelectedNgo(null);
                  setActiveModal("donate");
                }}
                className="flex-1 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors text-center shadow-xs cursor-pointer"
              >
                Donate Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
