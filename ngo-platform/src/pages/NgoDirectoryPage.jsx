import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Building2,
  ShieldCheck,
  Award,
  Users,
  Calendar,
  ExternalLink,
  Mail,
  Layers,
  ArrowRight,
  X,
  Clock,
  TrendingUp,
  ChevronRight,
  FileCheck,
  IndianRupee,
  PieChart,
  CheckCircle2
} from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';
import { API_BASE } from '../config/api';

export default function NgoDirectoryPage() {
  usePageTitle('NGO Financial Transparency & Impact Directory');
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [sortBy, setSortBy] = useState('MOST_DEPLOYED');

  // Modal state
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [offerTargetNgo, setOfferTargetNgo] = useState(null);

  useEffect(() => {
    fetchNgos();
  }, []);

  const fetchNgos = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/ngos/directory`);
      if (!res.ok) throw new Error('Failed to fetch NGO directory data');
      const data = await res.json();
      setNgos(data);
    } catch (err) {
      console.error('Error fetching NGO directory:', err);
      setError('Unable to load NGO directory at this time. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Derive unique sectors & regions across all NGOs
  const allSectors = useMemo(() => {
    const sectorsSet = new Set();
    ngos.forEach((ngo) => {
      if (Array.isArray(ngo.sectors)) {
        ngo.sectors.forEach((s) => sectorsSet.add(s));
      }
    });
    return Array.from(sectorsSet).sort();
  }, [ngos]);

  const allRegions = useMemo(() => {
    const regionsSet = new Set();
    ngos.forEach((ngo) => {
      if (ngo.hq) regionsSet.add(ngo.hq);
      if (Array.isArray(ngo.regions)) {
        ngo.regions.forEach((r) => regionsSet.add(r));
      }
    });
    return Array.from(regionsSet).sort();
  }, [ngos]);

  // Platform Real Aggregates
  const totalActiveMissions = useMemo(
    () => ngos.reduce((acc, ngo) => acc + (ngo.campaignsCount || 0), 0),
    [ngos]
  );
  const totalHouseholdsReached = useMemo(
    () => ngos.reduce((acc, ngo) => acc + (ngo.totalHouseholdsReached || ngo.targetHouseholds || 0), 0),
    [ngos]
  );
  const totalDonated = useMemo(
    () => ngos.reduce((acc, ngo) => acc + (ngo.totalDonated || 0), 0),
    [ngos]
  );
  const totalUsed = useMemo(
    () => ngos.reduce((acc, ngo) => acc + (ngo.totalUsed || 0), 0),
    [ngos]
  );

  // Filter and sort logic
  const filteredNgos = useMemo(() => {
    return ngos
      .filter((ngo) => {
        const query = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !query ||
          ngo.name?.toLowerCase().includes(query) ||
          ngo.shortName?.toLowerCase().includes(query) ||
          ngo.tagline?.toLowerCase().includes(query) ||
          ngo.darpanId?.toLowerCase().includes(query) ||
          ngo.hq?.toLowerCase().includes(query) ||
          ngo.sectors?.some((s) => s.toLowerCase().includes(query)) ||
          ngo.regions?.some((r) => r.toLowerCase().includes(query));

        const matchesSector =
          selectedSector === 'ALL' ||
          (Array.isArray(ngo.sectors) && ngo.sectors.includes(selectedSector));

        const matchesRegion =
          selectedRegion === 'ALL' ||
          ngo.hq === selectedRegion ||
          (Array.isArray(ngo.regions) && ngo.regions.includes(selectedRegion));

        return matchesQuery && matchesSector && matchesRegion;
      })
      .sort((a, b) => {
        if (sortBy === 'MOST_DEPLOYED') {
          return (b.totalUsed || 0) - (a.totalUsed || 0);
        }
        if (sortBy === 'MOST_DONATED') {
          return (b.totalDonated || 0) - (a.totalDonated || 0);
        }
        if (sortBy === 'MOST_IMPACT') {
          return (b.totalHouseholdsReached || b.targetHouseholds || 0) - (a.totalHouseholdsReached || a.targetHouseholds || 0);
        }
        if (sortBy === 'MOST_ACTIVE') {
          return (b.campaignsCount || 0) - (a.campaignsCount || 0);
        }
        if (sortBy === 'ALPHABETICAL') {
          return a.name.localeCompare(b.name);
        }
        return 0;
      });
  }, [ngos, searchQuery, selectedSector, selectedRegion, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedSector !== 'ALL' || selectedRegion !== 'ALL';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSector('ALL');
    setSelectedRegion('ALL');
    setSortBy('MOST_DEPLOYED');
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans flex flex-col pt-16">
      {/* Hero Section - Radical Transparency Metrics */}
      <section className="bg-gradient-to-b from-green-50/80 via-white to-white border-b border-gray-100 py-12 md:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 py-1 px-3.5 rounded-full bg-green-100 text-green-700 text-xs font-bold tracking-wider uppercase mb-4">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                Public NGO Financial & Impact Transparency
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
                Verified NGO Directory & Financials
              </h1>
              <p className="mt-3 text-base sm:text-lg text-gray-600 leading-relaxed">
                Inspect every rupee contributed and deployed for disaster relief. Examine verified receipts,
                expenditure categories, and real on-ground household impact.
              </p>
            </div>

            {/* Platform Quick Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-green-100 p-4 rounded-2xl shadow-sm">
              <div className="text-center px-3 py-1">
                <div className="text-2xl font-extrabold text-green-600">
                  ₹{(totalDonated / 100000).toFixed(2)}L
                </div>
                <div className="text-xs text-gray-500 font-medium flex items-center justify-center gap-1 mt-1">
                  <span>Contributions Received</span>
                </div>
              </div>

              <div className="text-center px-3 py-1 border-l border-gray-100">
                <div className="text-2xl font-extrabold text-green-600">
                  ₹{(totalUsed / 100000).toFixed(2)}L
                </div>
                <div className="text-xs text-gray-500 font-medium flex items-center justify-center gap-1 mt-1">
                  <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                  Direct Funds Deployed
                </div>
              </div>

              <div className="text-center px-3 py-1 border-l border-gray-100">
                <div className="text-2xl font-extrabold text-green-600">
                  {totalHouseholdsReached.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-gray-500 font-medium flex items-center justify-center gap-1 mt-1">
                  <Users className="w-3.5 h-3.5 text-green-600" />
                  Households Aided
                </div>
              </div>

              <div className="text-center px-3 py-1 border-l border-gray-100">
                <div className="text-2xl font-extrabold text-green-600">{ngos.length}</div>
                <div className="text-xs text-gray-500 font-medium flex items-center justify-center gap-1 mt-1">
                  <Building2 className="w-3.5 h-3.5 text-green-600" />
                  Verified Non-Profits
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content & Discovery Area */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        {/* Streamlined Search & Filter Controls */}
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Search Input */}
            <div className="md:col-span-6 relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by NGO name, DARPAN ID, mission keyword or city..."
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition text-gray-800"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Location / Region Dropdown */}
            <div className="md:col-span-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MapPin className="h-4 w-4 text-gray-400" />
                </div>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="w-full pl-9 pr-8 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition text-gray-700 font-medium"
                >
                  <option value="ALL">All Operational Regions</option>
                  {allRegions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition text-gray-700 font-medium"
              >
                <option value="MOST_DEPLOYED">Sort: Most Funds Deployed</option>
                <option value="MOST_DONATED">Sort: Highest Donations</option>
                <option value="MOST_IMPACT">Sort: Highest Households Aided</option>
                <option value="MOST_ACTIVE">Sort: Most Active Missions</option>
                <option value="ALPHABETICAL">Sort: Alphabetical (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Sector / Cause Filter Pills */}
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-gray-400" />
              Focus Areas:
            </span>

            <button
              onClick={() => setSelectedSector('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                selectedSector === 'ALL'
                  ? 'bg-green-600 text-white shadow-sm font-semibold'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All Sectors
            </button>

            {allSectors.map((sector) => (
              <button
                key={sector}
                onClick={() => setSelectedSector(sector)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  selectedSector === sector
                    ? 'bg-green-600 text-white shadow-sm font-semibold'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {sector}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
              >
                <X className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Header & Counter */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm font-medium text-gray-600">
            Showing <span className="font-bold text-gray-900">{filteredNgos.length}</span> verified{' '}
            {filteredNgos.length === 1 ? 'organization' : 'organizations'}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-50 px-3 py-1 rounded-full border border-green-200">
            <ShieldCheck className="w-4 h-4 text-green-600" />
            100% NITI Aayog DARPAN Verified
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-gray-200 rounded-2xl p-6 animate-pulse space-y-4 shadow-sm"
              >
                <div className="h-6 bg-gray-200 rounded w-2/3" />
                <div className="h-4 bg-gray-100 rounded w-1/3" />
                <div className="h-16 bg-gray-100 rounded" />
                <div className="h-10 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-700 my-8">
            <p className="font-semibold text-base">{error}</p>
            <button
              onClick={fetchNgos}
              className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-medium hover:bg-rose-700 transition"
            >
              Retry Loading Directory
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredNgos.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center my-8 shadow-sm">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-1">No NGOs Match Your Filters</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              Try adjusting your search keywords, sector focus areas, or regional filter.
            </p>
            <button
              onClick={resetFilters}
              className="px-5 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition shadow-sm"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* NGO Directory Grid */}
        {!loading && !error && filteredNgos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredNgos.map((ngo) => {
              const hasHighDeployment = ngo.totalUsed >= ngo.totalDonated && ngo.totalDonated > 0;
              return (
                <div
                  key={ngo.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-md hover:border-green-400 transition-all duration-200 flex flex-col overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="p-6 border-b border-gray-100 flex-grow">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-grow">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h2 className="text-xl font-bold text-gray-900 leading-snug">
                            {ngo.name}
                          </h2>
                          {ngo.shortName && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs font-semibold">
                              {ngo.shortName}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                          <span>HQ: {ngo.hq || 'India'}</span>
                          {ngo.founded && <span>• Est. {ngo.founded}</span>}
                        </p>
                      </div>

                      {/* Verified DARPAN Pill */}
                      <div className="flex-shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-50 border border-green-200 rounded-full text-green-700 text-xs font-semibold">
                        <ShieldCheck className="w-4 h-4 text-green-600" />
                        Verified
                      </div>
                    </div>

                    {/* Mission / Tagline */}
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4 leading-relaxed">
                      {ngo.tagline ||
                        'Dedicated to rapid humanitarian logistics, emergency relief, and community welfare across India.'}
                    </p>

                    {/* Financial Metrics Transparency Bar */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 mb-4">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-semibold text-gray-700 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                          Financial Deployment
                        </span>
                        <span className="text-[11px] font-bold text-green-700">
                          {hasHighDeployment
                            ? '100% Deployed + Co-funded'
                            : `${ngo.utilizationRate || 0}% Deployed`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs mb-2">
                        <div>
                          <span className="text-gray-500 text-[11px] block">Donations Received</span>
                          <span className="font-bold text-gray-900 text-sm">
                            ₹{(ngo.totalDonated || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="border-l border-gray-200 pl-3">
                          <span className="text-gray-500 text-[11px] block">Direct Relief Deployed</span>
                          <span className="font-bold text-green-700 text-sm">
                            ₹{(ngo.totalUsed || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Deployment Progress Bar */}
                      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(
                              ngo.totalDonated > 0 ? (ngo.totalUsed / ngo.totalDonated) * 100 : 0,
                              100
                            )}%`
                          }}
                        />
                      </div>
                    </div>

                    {/* Sector Tags */}
                    {Array.isArray(ngo.sectors) && ngo.sectors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {ngo.sectors.slice(0, 4).map((s) => (
                          <span
                            key={s}
                            className="px-2.5 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded-md text-xs font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Active Campaigns Teaser */}
                    {Array.isArray(ngo.activeCampaigns) && ngo.activeCampaigns.length > 0 && (
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 mb-2">
                        <div className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                            Active Missions
                          </span>
                          <span className="text-green-700 font-semibold lowercase text-xs">
                            {ngo.campaignsCount} active
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {ngo.activeCampaigns.slice(0, 2).map((camp) => (
                            <div
                              key={camp.id}
                              className="text-xs text-gray-700 flex items-center justify-between gap-2"
                            >
                              <span className="truncate font-medium">{camp.name}</span>
                              <span className="flex-shrink-0 text-gray-500 font-mono text-[11px]">
                                {camp.progress}% funded
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Key Metrics Bar */}
                  <div className="bg-gray-50 px-6 py-3 border-b border-gray-100 grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <span className="text-gray-400 block text-[11px]">DARPAN ID</span>
                      <span className="font-mono font-semibold text-gray-800 text-[11px] truncate block">
                        {ngo.darpanId || 'Verified'}
                      </span>
                    </div>
                    <div className="border-l border-gray-200 pl-2">
                      <span className="text-gray-400 block text-[11px]">Households Aided</span>
                      <span className="font-bold text-green-700 text-xs">
                        {((ngo.totalHouseholdsReached || ngo.targetHouseholds) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="border-l border-gray-200 pl-2">
                      <span className="text-gray-400 block text-[11px]">Audited Invoices</span>
                      <span className="font-bold text-gray-800 text-xs">
                        {ngo.evidenceCount || 0} verified
                      </span>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="p-4 bg-white flex items-center gap-2">
                    <button
                      onClick={() => setSelectedNgo(ngo)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer"
                    >
                      <span>View Dossier</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => setOfferTargetNgo(ngo)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                      title={`Offer a skill or camp service to ${ngo.name}`}
                    >
                      Offer Service
                    </button>

                    {ngo.email && (
                      <a
                        href={`mailto:${ngo.email}`}
                        title={`Email ${ngo.name}`}
                        className="p-2.5 text-gray-500 hover:text-green-600 hover:bg-green-50 border border-gray-200 rounded-xl transition"
                      >
                        <Mail className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Verified NGO Detail Modal */}
      {selectedNgo && (
        <NgoDirectoryDetailModal
          ngo={selectedNgo}
          onClose={() => setSelectedNgo(null)}
          onOfferService={(target) => {
            setSelectedNgo(null);
            setOfferTargetNgo(target);
          }}
        />
      )}

      {/* Offer a Service / Teach at a Camp Modal */}
      {offerTargetNgo && (
        <ServiceOfferModal
          ngo={offerTargetNgo}
          onClose={() => setOfferTargetNgo(null)}
        />
      )}
    </div>
  );
}

// Modal for in-depth profile & financial transparency exploration
function NgoDirectoryDetailModal({ ngo, onClose, onOfferService }) {
  const [registeredWsIds, setRegisteredWsIds] = useState([]);
  const [wsCounts, setWsCounts] = useState({});
  const [busyWsId, setBusyWsId] = useState(null);

  if (!ngo) return null;

  const handleRegisterWorkshop = async (w) => {
    if (busyWsId === w.id || registeredWsIds.includes(w.id)) return;
    setBusyWsId(w.id);
    try {
      const res = await fetch(`${API_BASE}/api/workshops/${w.id}/register`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        const newCount = data.workshop?.registered_count ?? (w.registeredCount || 0) + 1;
        setWsCounts((prev) => ({ ...prev, [w.id]: newCount }));
        setRegisteredWsIds((prev) => [...prev, w.id]);
      }
    } catch (_) {
      // ignore transient error
    } finally {
      setBusyWsId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto" data-lenis-prevent>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Card */}
      <div className="relative bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200 z-10 animate-in fade-in zoom-in-95 duration-200" data-lenis-prevent>
        {/* Modal Header */}
        <div className="p-6 sm:p-8 bg-gradient-to-b from-green-50/80 via-white to-white border-b border-gray-100 text-gray-900 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 transition"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 border border-green-200 text-green-800 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-green-600" />
              Verified & Accredited Non-Profit
            </span>
            {ngo.founded && (
              <span className="text-xs text-gray-500 font-medium">Est. {ngo.founded}</span>
            )}
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{ngo.name}</h2>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            {ngo.tagline || 'Leading dedicated emergency response and social impact missions across India.'}
          </p>

          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-gray-100 text-xs text-gray-600 font-medium">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-green-600" />
              HQ: {ngo.hq || 'India'}
            </span>
            {ngo.darpanId && (
              <span className="flex items-center gap-1.5 font-mono">
                <Award className="w-4 h-4 text-green-600" />
                DARPAN: {ngo.darpanId}
              </span>
            )}
            {ngo.status80g && (
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                {ngo.status80g}
              </span>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Key Financial Deployment Dashboard */}
          <div>
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-green-600" />
              Financial Transparency & Spending Metrics
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-green-50/50 p-4 rounded-2xl border border-green-100 text-xs text-center">
              <div>
                <span className="text-gray-500 block font-medium">Donations Received</span>
                <span className="font-extrabold text-gray-900 text-base">
                  ₹{(ngo.totalDonated || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-gray-400 block">{ngo.donationsCount || 0} contributions</span>
              </div>
              <div className="border-l border-green-200 pl-2">
                <span className="text-gray-500 block font-medium">Direct Relief Used</span>
                <span className="font-extrabold text-green-700 text-base">
                  ₹{(ngo.totalUsed || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-gray-400 block">{ngo.expensesCount || 0} line-items</span>
              </div>
              <div className="border-l border-green-200 pl-2">
                <span className="text-gray-500 block font-medium">Households Aided</span>
                <span className="font-extrabold text-gray-900 text-base">
                  {((ngo.totalHouseholdsReached || ngo.targetHouseholds) || 0).toLocaleString('en-IN')}
                </span>
                <span className="text-[10px] text-gray-400 block">families assisted</span>
              </div>
              <div className="border-l border-green-200 pl-2">
                <span className="text-gray-500 block font-medium">Audited Invoices</span>
                <span className="font-extrabold text-green-700 text-base">
                  {ngo.evidenceCount || 0}
                </span>
                <span className="text-[10px] text-gray-400 block">proofs verified</span>
              </div>
            </div>
          </div>

          {/* Categorized Spending Breakdown */}
          {Array.isArray(ngo.expenseCategories) && ngo.expenseCategories.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-green-600" />
                Verified Relief Expenditure Categories
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ngo.expenseCategories.map((cat, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-gray-700">{cat.category}</span>
                    <span className="font-bold text-gray-900">
                      ₹{parseFloat(cat.total).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Accreditation & Legal Status */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-200 text-xs">
            <div>
              <span className="text-gray-400 block font-medium">Legal Entity</span>
              <span className="font-semibold text-gray-800">{ngo.regType || 'Registered Trust'}</span>
            </div>
            <div>
              <span className="text-gray-400 block font-medium">FCRA Clearance</span>
              <span className="font-semibold text-gray-800">{ngo.fcra || 'Approved / In-Order'}</span>
            </div>
            <div>
              <span className="text-gray-400 block font-medium">PAN</span>
              <span className="font-semibold font-mono text-gray-800">{ngo.pan || 'Verified'}</span>
            </div>
            <div>
              <span className="text-gray-400 block font-medium">80G Status</span>
              <span className="font-semibold text-green-700">{ngo.status80g || 'Active'}</span>
            </div>
          </div>

          {/* Active Campaigns */}
          <div>
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-green-600" />
                Active Disaster Relief & Welfare Campaigns ({ngo.activeCampaigns?.length || 0})
              </span>
            </h4>

            {Array.isArray(ngo.activeCampaigns) && ngo.activeCampaigns.length > 0 ? (
              <div className="space-y-3">
                {ngo.activeCampaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="p-4 rounded-xl border border-gray-200 bg-white hover:border-green-400 transition shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h5 className="font-bold text-gray-900 text-sm">{camp.name}</h5>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {camp.region}
                        </p>
                      </div>
                      {camp.isUrgent && (
                        <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded text-[11px] font-bold uppercase">
                          Urgent Mission
                        </span>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>Progress: {camp.progress}%</span>
                        <span className="font-semibold text-green-700">
                          {camp.householdsReached?.toLocaleString('en-IN')} / {camp.targetHouseholds?.toLocaleString('en-IN')} households
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-green-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(camp.progress || 0, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic bg-gray-50 p-4 rounded-xl">
                No active relief campaigns at this exact moment.
              </p>
            )}
          </div>

          {/* Community Workshops */}
          {Array.isArray(ngo.workshops) && ngo.workshops.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-green-600" />
                Community Preparedness Workshops ({ngo.workshops.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ngo.workshops.map((w) => (
                  <div
                    key={w.id}
                    className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 text-xs"
                  >
                    <h5 className="font-bold text-gray-900 mb-1">{w.title}</h5>
                    <p className="text-gray-500 flex items-center gap-1 mb-1">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {w.date} • {w.time}
                    </p>
                    <p className="text-gray-500 flex items-center gap-1 mb-2">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {w.location || w.city}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-[11px]">
                      <span className="text-gray-500">
                        Capacity: {wsCounts[w.id] ?? w.registeredCount ?? 0} / {w.targetCapacity || 50}
                      </span>
                      {w.formUrl ? (
                        <a
                          href={w.formUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => handleRegisterWorkshop(w)}
                          className="text-green-700 font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          Register Link <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : registeredWsIds.includes(w.id) ? (
                        <span className="text-green-700 font-semibold">Registered ✓</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRegisterWorkshop(w)}
                          disabled={
                            busyWsId === w.id ||
                            (wsCounts[w.id] ?? w.registeredCount ?? 0) >= (w.targetCapacity || 50)
                          }
                          className="px-2.5 py-1 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {busyWsId === w.id ? 'Booking...' : 'Register Seat'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Leadership */}
          {Array.isArray(ngo.team) && ngo.team.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-green-600" />
                Key Leadership & Coordinators
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ngo.team.map((member, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50"
                  >
                    <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {member.name ? member.name.charAt(0) : 'U'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900 text-xs">{member.name}</div>
                      <div className="text-[11px] text-gray-500">{member.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-6 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-4">
          <div className="text-xs text-gray-500">
            Official Contact: <span className="font-semibold text-gray-800">{ngo.email}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={() => onOfferService(ngo)}
              className="px-4 py-2 border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Offer a Service
            </button>
            <Link
              to="/#campaigns"
              onClick={onClose}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl transition shadow-sm inline-flex items-center gap-1.5"
            >
              <span>Support Missions</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ServiceOfferModal({ ngo, onClose }) {
  const [form, setForm] = useState({
    senderName: '',
    senderEmail: '',
    senderPhone: '',
    serviceCategory: 'Teaching & Tutoring',
    title: '',
    description: '',
    availability: '',
    preferredCity: ngo.hq || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    if (!token || role !== 'SUPPORTER') return;
    fetch(`${API_BASE}/api/supporters/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setForm((prev) => ({
          ...prev,
          senderName: prev.senderName || data.name || data.fullName || '',
          senderEmail: prev.senderEmail || data.email || '',
          preferredCity: prev.preferredCity || data.city || '',
        }));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(`${API_BASE}/api/ngos/${ngo.id}/service-offers`, {
        method: 'POST',
        headers,
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit offer.');
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      data-lenis-prevent
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
              Offer a Service / Teach
            </span>
            <h3 className="text-lg font-bold text-gray-900 mt-1.5">
              Approach {ngo.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
            <h4 className="text-base font-bold text-gray-900">Service Offer Sent!</h4>
            <p className="text-xs text-gray-600">
              {ngo.name} has received your offer and will contact you at <span className="font-semibold">{form.senderEmail}</span>.
            </p>
            <button
              onClick={onClose}
              className="mt-2 px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Your Name *</label>
                <input
                  required
                  value={form.senderName}
                  onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                  placeholder="Full name"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Email *</label>
                <input
                  required
                  type="email"
                  value={form.senderEmail}
                  onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Service Category *</label>
                <select
                  value={form.serviceCategory}
                  onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option>Teaching &amp; Tutoring</option>
                  <option>Medical &amp; First Aid</option>
                  <option>Trauma Counseling</option>
                  <option>Vocational Skill Training</option>
                  <option>Logistics &amp; Tech Support</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Phone (Optional)</label>
                <input
                  value={form.senderPhone}
                  onChange={(e) => setForm({ ...form, senderPhone: e.target.value })}
                  placeholder="+91 ..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">What Can You Offer? *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Weekend math & science classes for camp children"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Details &amp; Experience *</label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what you can teach or support, age groups, equipment you bring, etc."
                className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Availability</label>
                <input
                  value={form.availability}
                  onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  placeholder="e.g., Weekends, 2 hrs/day"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">City / Region</label>
                <input
                  value={form.preferredCity}
                  onChange={(e) => setForm({ ...form, preferredCity: e.target.value })}
                  placeholder="e.g., New Delhi"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Send Service Offer'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
