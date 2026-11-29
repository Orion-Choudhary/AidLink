import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, ShieldCheck, Building2 } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { API_BASE } from "../config/api";

const INITIAL_FORM = {
  orgName: "",
  contactName: "",
  email: "",
  password: "",
  darpanId: "",
  registrationCertificate: null,
  supportingDocument: null,
  confirmation: false,
};

export default function NgoForm() {
  usePageTitle("Register Your NGO");
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

 const handleChange = (e) => {
  const { name, value, type, checked } = e.target;

  setFormData((prev) => ({
    ...prev,
    [name]: type === "checkbox" ? checked : value,
  }));
};
  const handleFileChange = (e) => {
  const { name, files } = e.target;
  const file = files[0];

  if (!file) return;

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
  ];

  const maxSize = 5 * 1024 * 1024; // 5 MB

  if (!allowedTypes.includes(file.type)) {
    setFieldErrors((prev) => ({
      ...prev,
      [name]: "Only PDF, JPG, and PNG files are allowed.",
    }));
    return;
  }

  if (file.size > maxSize) {
    setFieldErrors((prev) => ({
      ...prev,
      [name]: "File size must be less than 5 MB.",
    }));
    return;
  }

  setFieldErrors((prev) => {
    const updated = { ...prev };
    delete updated[name];
    return updated;
  });

  setFormData((prev) => ({
    ...prev,
    [name]: file,
  }));
};

  const validate = () => {
  const errors = {};

  if (!formData.orgName.trim()) {
    errors.orgName = "Organization name is required.";
  }

  if (!formData.contactName.trim()) {
    errors.contactName = "Point of contact name is required.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (formData.password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  } else if (
    !/[A-Z]/.test(formData.password) ||
    !/[a-z]/.test(formData.password) ||
    !/[0-9]/.test(formData.password)
  ) {
    errors.password =
      "Password must contain uppercase, lowercase, and a number.";
  }

  if (!formData.darpanId.trim()) {
    errors.darpanId = "Government Darpan ID is required.";
  }

  if (!formData.registrationCertificate) {
    errors.registrationCertificate =
      "NGO registration certificate is required.";
  }

  if (!formData.supportingDocument) {
    errors.supportingDocument = "Supporting document is required.";
  }

  if (!formData.confirmation) {
    errors.confirmation =
      "Please confirm that the information provided is accurate.";
  }

  setFieldErrors(errors);
  return Object.keys(errors).length === 0;
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!validate()) return;
    setIsLoading(true);

    // Create FormData object to handle text + file uploads
    const submitData = new FormData();
    submitData.append("orgName", formData.orgName);
    submitData.append("contactName", formData.contactName);
    submitData.append("email", formData.email.toLowerCase().trim());
    submitData.append("password", formData.password);
    submitData.append("darpanId", formData.darpanId);
    submitData.append("registrationCertificate", formData.registrationCertificate);
    submitData.append("supportingDocument", formData.supportingDocument);
    // Note: 'confirmation' is usually just frontend validation, but you can send it if needed

    try {
      const res = await fetch(`${API_BASE}/api/auth/register-ngo`, {
        method: "POST",
        // Do NOT set "Content-Type" here; the browser automatically sets it 
        // to "multipart/form-data" with the correct boundary when using FormData.
        body: submitData,
      });

      const data = await res.json();

      if (!res.ok) {
        setApiError(data.message || "Failed to register NGO. Please try again.");
        setIsLoading(false);
        return;
      }

      // Route to pending verification on success
      navigate("/ngo-pending-verification");
      
    } catch (err) {
      setApiError("Unable to reach the server. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-50">
      {/* Left Panel - Image Section (50% on web view) */}
      <div className="md:w-1/2 relative bg-slate-900 min-h-[300px] md:min-h-screen overflow-hidden flex flex-col justify-between p-8 md:p-12 text-white">
        {/* Floating Back Button */}
        <div className="relative z-10">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full flex items-center justify-center transition-all cursor-pointer border border-white/10"
            title="Return to Home"
            aria-label="Return to Home"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Background Image with Gradient Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=1600&auto=format&fit=crop"
            alt="NGO Disaster Relief Coordination"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30" />
        </div>

        {/* Brand Overlay on Left Panel */}
        <div className="relative z-10 mt-auto pt-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold backdrop-blur-md mb-4">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span>Verified NGO Network</span>
          </div>

          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Scale Verified Humanitarian Impact
          </h2>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-lg mb-6">
            Register your certified NGO to access disaster campaign management, verifiable beneficiary logging, live resource deployment, and emergency volunteer mobilization.
          </p>

          <div className="flex items-center gap-6 border-t border-white/10 pt-4 text-xs text-slate-400">
            <div>
              <span className="block font-bold text-white text-base">FCRA &amp; 80G</span>
              <span>Verified Status</span>
            </div>
            <div className="border-l border-white/10 pl-6">
              <span className="block font-bold text-white text-base">Darpan ID</span>
              <span>Govt. Validated</span>
            </div>
            <div className="border-l border-white/10 pl-6">
              <span className="block font-bold text-white text-base">Instant</span>
              <span>Volunteer Roster</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form Section (50% on web view) */}
      <div className="md:w-1/2 flex items-center justify-center bg-white p-6 sm:p-10 lg:p-14 overflow-y-auto">
        <div className="w-full max-w-md py-6">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-[#0e632d] flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
              <span className="font-bold text-gray-900 tracking-tight text-lg">AidLink</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Register Your NGO
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Certified organizations receive access to campaign tools upon verification.
            </p>
          </div>

        {apiError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 flex items-start gap-2 animate-shake">
            <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="orgName"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Organization name
            </label>
            <input
              id="orgName"
              name="orgName"
              type="text"
              value={formData.orgName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {fieldErrors.orgName && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.orgName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contactName"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Point of contact name
            </label>
            <input
              id="contactName"
              name="contactName"
              type="text"
              value={formData.contactName}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {fieldErrors.contactName && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.contactName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div>
  <label
    htmlFor="darpanId"
    className="block text-sm font-medium text-slate-700 mb-1"
  >
    Government Darpan ID
  </label>

  <input
    id="darpanId"
    name="darpanId"
    type="text"
    value={formData.darpanId}
    onChange={handleChange}
    placeholder="Enter your NGO Darpan ID"
    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
  />

  <p className="mt-1 text-xs text-slate-400">
    Your Darpan ID will be used during NGO verification.
  </p>

  {fieldErrors.darpanId && (
    <p className="mt-1 text-xs text-red-600">
      {fieldErrors.darpanId}
    </p>
  )}
</div>
<div>
  <label
    htmlFor="registrationCertificate"
    className="block text-sm font-medium text-slate-700 mb-1"
  >
    NGO Registration Certificate
  </label>

  <input
    id="registrationCertificate"
    name="registrationCertificate"
    type="file"
    accept=".pdf,.jpg,.jpeg,.png"
    onChange={handleFileChange}
    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
  />

  <p className="mt-1 text-xs text-slate-400">
    Upload PDF, JPG, or PNG. Maximum size: 5 MB.
  </p>

  {fieldErrors.registrationCertificate && (
    <p className="mt-1 text-xs text-red-600">
      {fieldErrors.registrationCertificate}
    </p>
  )}
</div>

<div>
  <label
    htmlFor="supportingDocument"
    className="block text-sm font-medium text-slate-700 mb-1"
  >
    Supporting Document
  </label>

  <input
    id="supportingDocument"
    name="supportingDocument"
    type="file"
    accept=".pdf,.jpg,.jpeg,.png"
    onChange={handleFileChange}
    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
  />

  <p className="mt-1 text-xs text-slate-400">
    Upload PDF, JPG, or PNG. Maximum size: 5 MB.
  </p>

  {fieldErrors.supportingDocument && (
    <p className="mt-1 text-xs text-red-600">
      {fieldErrors.supportingDocument}
    </p>
  )}
</div>
<div className="flex items-start gap-2">
  <input
    id="confirmation"
    name="confirmation"
    type="checkbox"
    checked={formData.confirmation}
    onChange={handleChange}
    className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
  />

  <label
    htmlFor="confirmation"
    className="text-sm text-slate-600"
  >
    I confirm that the information and documents provided are
    accurate and belong to the registered organization.
  </label>
</div>

{fieldErrors.confirmation && (
  <p className="text-xs text-red-600">
    {fieldErrors.confirmation}
  </p>
)}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0e632d] hover:bg-[#0a4d23] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-sm mt-4"
          >
            {isLoading && (
              <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {isLoading ? "Submitting..." : "Submit NGO for Verification"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="text-[#0e632d] font-semibold hover:underline">
            Sign in to Portal
          </Link>
        </p>
        </div>
      </div>
    </div>
  );
}
