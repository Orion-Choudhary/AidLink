import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, ArrowLeft, ShieldCheck, HeartHandshake } from "lucide-react";
import usePageTitle from "../hooks/usePageTitle";
import { API_BASE } from "../config/api";

export default function LoginPage() {
  usePageTitle("Sign In · AidLink");
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ 
    email: "", 
    password: "",
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setFieldErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
    setApiError("");
  };

  const validate = () => {
    const errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Enter a valid email address.";
    }
    if (!formData.password) {
      errors.password = "Password is required.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setSuccessMessage("");

    if (!validate()) return;
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setApiError(data.message || "Invalid email or password credentials.");
        setIsLoading(false);
        return;
      }

      setSuccessMessage("Login authenticated! Redirecting to dashboard...");
      localStorage.setItem("token", data.token);
      localStorage.setItem("userRole", data.user.role);

      setTimeout(() => {
        if (data.user.role === "NGO") {
          navigate("/ngo-dashboard");
        } else {
          navigate("/dashboard");
        }
      }, 500);

    } catch (err) {
      setApiError("Unable to reach authentication server. Please check your connection.");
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
            src="/hero1.jpeg"
            alt="AidLink Humanitarian Crisis Response & Relief Coordination"
            className="w-full h-full object-cover opacity-70 scale-105 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/40" />
        </div>

        {/* Brand Overlay on Left Panel */}
        <div className="relative z-10 mt-auto pt-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold backdrop-blur-md mb-4">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>AidLink Crisis Coordination Network</span>
          </div>

          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Real-time Relief Coordination &amp; Auditable Accountability
          </h2>

          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-lg mb-6">
            Empowering certified NGOs, on-ground volunteers, and donors with evidence-linked disaster mobilization and transparent field deployments.
          </p>

          <div className="flex items-center gap-6 border-t border-white/10 pt-4 text-xs text-slate-400">
            <div>
              <span className="block font-bold text-white text-base">52+</span>
              <span>Active Field Responders</span>
            </div>
            <div className="border-l border-white/10 pl-6">
              <span className="block font-bold text-white text-base">4,200+</span>
              <span>Verified Relief Hours</span>
            </div>
            <div className="border-l border-white/10 pl-6">
              <span className="block font-bold text-white text-base">100%</span>
              <span>Auditable Ledger</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Form Section (50% on web view) */}
      <div className="md:w-1/2 flex items-center justify-center bg-white p-6 sm:p-10 lg:p-14 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Form Header */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-[#0e632d] flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
              <span className="font-bold text-gray-900 tracking-tight text-lg">AidLink</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Welcome Back
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Sign in to your NGO organization or volunteer supporter account.
            </p>
          </div>

          {/* Error / Success Notifications */}
          {apiError && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2.5 animate-shake">
              <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}
          {successMessage && (
            <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2.5 animate-fade-in">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@organization.org"
                className={`w-full px-4 py-2.5 text-sm border rounded-xl outline-none transition-all ${
                  fieldErrors.email 
                    ? 'border-red-400 focus:ring-2 focus:ring-red-400' 
                    : 'border-gray-300 focus:border-[#0e632d] focus:ring-2 focus:ring-[#0e632d]/20'
                }`}
                required
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <a
                  href="mailto:support@aidlink.org?subject=AidLink%20Password%20Reset%20Request"
                  className="text-xs font-semibold text-[#0e632d] hover:text-[#0a4d23] hover:underline"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={`w-full px-4 py-2.5 pr-11 text-sm border rounded-xl outline-none transition-all ${
                    fieldErrors.password 
                      ? 'border-red-400 focus:ring-2 focus:ring-red-400' 
                      : 'border-gray-300 focus:border-[#0e632d] focus:ring-2 focus:ring-[#0e632d]/20'
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-md cursor-pointer transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.password}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  className="w-4 h-4 rounded text-[#0e632d] border-gray-300 focus:ring-[#0e632d]"
                />
                <span>Remember me on this browser</span>
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-[#0e632d] hover:bg-[#0a4d23] text-white py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-150 cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading && (
                <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              )}
              {isLoading ? "Authenticating..." : "Sign In to Portal"}
            </button>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="px-3 bg-white text-gray-400 font-medium">New to AidLink?</span>
              </div>
            </div>

            {/* Registration Options Split */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate('/register/individual')}
                className="flex flex-col items-center justify-center p-3 border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/50 rounded-xl transition-all cursor-pointer group text-center"
              >
                <HeartHandshake className="w-5 h-5 text-emerald-700 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-gray-900">Volunteer Sign Up</span>
                <span className="text-[10px] text-gray-500">Individual responder</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/register/ngo')}
                className="flex flex-col items-center justify-center p-3 border border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/50 rounded-xl transition-all cursor-pointer group text-center"
              >
                <ShieldCheck className="w-5 h-5 text-emerald-700 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-gray-900">NGO Registration</span>
                <span className="text-[10px] text-gray-500">Verified Organization</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
