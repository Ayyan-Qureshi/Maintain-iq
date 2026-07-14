import { useState, useMemo } from 'react';
import { useApp } from '../store';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Timeline from '../components/Timeline';
import { addAsset, getIssuesForAsset } from '../data';
import type { IssueCategory, AssetCondition, AssetStatus } from '../types';
import { Plus, Search, Download, Eye, QrCode, ChevronDown, Building2, AlertTriangle, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const CATEGORIES: IssueCategory[] = ['Electrical', 'Mechanical', 'Plumbing', 'HVAC', 'IT/Network', 'Furniture', 'Structural', 'Other'];
const CONDITIONS: AssetCondition[] = ['Excellent', 'Good', 'Fair', 'Poor'];
const ASSET_STATUSES: AssetStatus[] = ['Operational', 'Issue Reported', 'Under Maintenance', 'Out of Service'];
const ISSUE_STATUSES = ['Reported', 'Under Inspection', 'Under Maintenance', 'Operational', 'Out of Service'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

function generateAssetCode(name: string): string {
  const consonants = name.replace(/[^bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]/g, '').substring(0, 3).toUpperCase();
  const prefix = consonants.length >= 3 ? consonants : name.replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

function classNames(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export default function AdminDashboard() {
  const { assets, issues, refreshData, setSelectedAssetId, selectedAssetId } = useApp();

  const [activeTab, setActiveTab] = useState<'assets' | 'issues'>('assets');
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [assetSearch, setAssetSearch] = useState('');
  const [assetStatusFilter, setAssetStatusFilter] = useState('');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('');
  const [issueSearch, setIssueSearch] = useState('');
  const [issueStatusFilter, setIssueStatusFilter] = useState('');
  const [issuePriorityFilter, setIssuePriorityFilter] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    category: 'Electrical' as IssueCategory,
    location: '',
    condition: 'Good' as AssetCondition,
    status: 'Operational' as AssetStatus,
  });
  const [formError, setFormError] = useState('');

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId]
  );

  const assetIssues = useMemo(
    () => (selectedAsset ? getIssuesForAsset(selectedAsset.id) : []),
    [selectedAsset]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const totalAssets = assets.length;
    const activeIssues = issues.filter(
      (i) => i.status === 'Reported' || i.status === 'Under Inspection' || i.status === 'Under Maintenance'
    ).length;
    const resolvedThisMonth = issues.filter((i) => {
      if (i.status !== 'Operational' || !i.resolvedDate) return false;
      const d = new Date(i.resolvedDate);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
    const outOfService = assets.filter((a) => a.status === 'Out of Service').length;

    return { totalAssets, activeIssues, resolvedThisMonth, outOfService };
  }, [assets, issues]);

  const filteredAssets = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        !assetSearch ||
        a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.code.toLowerCase().includes(assetSearch.toLowerCase()) ||
        a.location.toLowerCase().includes(assetSearch.toLowerCase());
      const matchStatus = !assetStatusFilter || a.status === assetStatusFilter;
      const matchCategory = !assetCategoryFilter || a.category === assetCategoryFilter;
      return matchSearch && matchStatus && matchCategory;
    });
  }, [assets, assetSearch, assetStatusFilter, assetCategoryFilter]);

  const filteredIssues = useMemo(() => {
    return issues.filter((i) => {
      const matchSearch =
        !issueSearch ||
        i.title.toLowerCase().includes(issueSearch.toLowerCase()) ||
        i.description.toLowerCase().includes(issueSearch.toLowerCase());
      const matchStatus = !issueStatusFilter || i.status === issueStatusFilter;
      const matchPriority = !issuePriorityFilter || i.priority === issuePriorityFilter;
      return matchSearch && matchStatus && matchPriority;
    });
  }, [issues, issueSearch, issueStatusFilter, issuePriorityFilter]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Asset name is required.');
      return;
    }

    const code = formData.code.trim() || generateAssetCode(formData.name);

    try {
      addAsset({
        name: formData.name.trim(),
        code: code,
        category: formData.category,
        location: formData.location.trim(),
        condition: formData.condition,
        status: formData.status,
        lastServiceDate: null,
      });
      refreshData();
      setFormData({ name: '', code: '', category: 'Electrical', location: '', condition: 'Good', status: 'Operational' });
      setShowRegistrationForm(false);
    } catch {
      setFormError('An asset with this code already exists. Please use a different code.');
    }
  }

  function openAssetDetail(assetId: string) {
    setSelectedAssetId(assetId);
    setShowDetailModal(true);
  }

  function handleDownloadLabel() {
    if (!selectedAsset) return;
    const printWindow = window.open('', '_blank', 'width=400,height=500');
    if (!printWindow) return;

    const qrSvg = document.querySelector('#modal-qr-code svg');
    const qrData = qrSvg ? qrSvg.outerHTML : '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Asset Label - ${selectedAsset.code}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; display: flex; justify-content: center; padding: 40px; margin: 0; }
          .label { border: 2px solid #333; padding: 24px; max-width: 340px; text-align: center; }
          .org { font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
          .name { font-size: 18px; font-weight: 700; margin: 8px 0 4px; }
          .code { font-size: 14px; color: #475569; }
          .location { font-size: 13px; color: #64748b; margin: 4px 0 16px; }
          .qr { margin: 16px auto; }
          .qr svg { width: 150px; height: 150px; }
          .instruction { font-size: 11px; color: #94a3b8; margin-top: 12px; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="label">
          <div class="org">MaintainIQ - Smart Facility Management</div>
          <div class="name">${selectedAsset.name}</div>
          <div class="code">${selectedAsset.code}</div>
          <div class="location">${selectedAsset.location}</div>
          <div class="qr">${qrData}</div>
          <div class="instruction">Scan to Report Issues</div>
        </div>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  }

  const inputClass = 'w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none';
  const selectClass = 'w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none';
  const btnPrimary = 'rounded-lg px-4 py-2 font-medium transition-colors bg-brand-600 hover:bg-brand-700 text-white text-sm';
  const btnSecondary = 'rounded-lg px-4 py-2 font-medium transition-colors bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Overview of assets and maintenance activity</p>
      </div>

      {/* SECTION 1: SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Assets</p>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{stats.totalAssets}</p>
            </div>
            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3">
              <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Active Issues</p>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{stats.activeIssues}</p>
            </div>
            <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3">
              <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Resolved This Month</p>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{stats.resolvedThisMonth}</p>
            </div>
            <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Out of Service</p>
              <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">{stats.outOfService}</p>
            </div>
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3">
              <XCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: ASSET REGISTRATION FORM */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="px-6 py-4">
          <button
            onClick={() => { setShowRegistrationForm(!showRegistrationForm); setFormError(''); }}
            className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white"
          >
            <Plus className="h-5 w-5" />
            Register New Asset
            <ChevronDown className={classNames('h-5 w-5 transition-transform', showRegistrationForm && 'rotate-180')} />
          </button>
        </div>
        {showRegistrationForm && (
          <form onSubmit={handleFormSubmit} className="border-t border-slate-200 dark:border-slate-700 px-6 py-5 space-y-4">
            {formError && (
              <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Central AC Unit"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  className={inputClass}
                  placeholder="Auto-generated if blank"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as IssueCategory })}
                  className={selectClass}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Block A - Room 101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Condition</label>
                <select
                  value={formData.condition}
                  onChange={(e) => setFormData({ ...formData, condition: e.target.value as AssetCondition })}
                  className={selectClass}
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as AssetStatus })}
                  className={selectClass}
                >
                  {ASSET_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowRegistrationForm(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="submit" className={btnPrimary}>
                Register Asset
              </button>
            </div>
          </form>
        )}
      </div>

      {/* SECTION 3: ASSET & ISSUE LISTS */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="border-b border-slate-200 dark:border-slate-700">
          <nav className="flex gap-6 px-6" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('assets')}
              className={classNames(
                'py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'assets'
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              )}
            >
              Assets ({filteredAssets.length})
            </button>
            <button
              onClick={() => setActiveTab('issues')}
              className={classNames(
                'py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'issues'
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              )}
            >
              Issues ({filteredIssues.length})
            </button>
          </nav>
        </div>

        <div className="px-6 py-4 space-y-4">
          {/* ASSETS TAB */}
          {activeTab === 'assets' && (
            <>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by name, code, or location..."
                    value={assetSearch}
                    onChange={(e) => setAssetSearch(e.target.value)}
                    className={classNames(inputClass, 'pl-10')}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={assetStatusFilter}
                    onChange={(e) => setAssetStatusFilter(e.target.value)}
                    className={classNames(selectClass, 'w-auto')}
                  >
                    <option value="">All Statuses</option>
                    {ASSET_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={assetCategoryFilter}
                    onChange={(e) => setAssetCategoryFilter(e.target.value)}
                    className={classNames(selectClass, 'w-auto')}
                  >
                    <option value="">All Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-sm font-medium">
                      <th className="text-left px-4 py-3 rounded-l-lg">Code</th>
                      <th className="text-left px-4 py-3">Name</th>
                      <th className="text-left px-4 py-3">Category</th>
                      <th className="text-left px-4 py-3">Location</th>
                      <th className="text-left px-4 py-3">Condition</th>
                      <th className="text-left px-4 py-3">Status</th>
                      <th className="text-right px-4 py-3 rounded-r-lg">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {filteredAssets.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                          No assets found.
                        </td>
                      </tr>
                    ) : (
                      filteredAssets.map((asset) => (
                        <tr key={asset.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                          <td className="px-4 py-3 text-sm font-mono text-slate-700 dark:text-slate-200">{asset.code}</td>
                          <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">{asset.name}</td>
                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{asset.category}</td>
                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{asset.location}</td>
                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{asset.condition}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={asset.status} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => openAssetDetail(asset.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-200 dark:hover:bg-slate-600"
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {filteredAssets.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">No assets found.</p>
                ) : (
                  filteredAssets.map((asset) => (
                    <div key={asset.id} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{asset.name}</p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{asset.code}</p>
                        </div>
                        <StatusBadge status={asset.status} />
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                        <p>Category: {asset.category}</p>
                        <p>Location: {asset.location}</p>
                        <p>Condition: {asset.condition}</p>
                      </div>
                      <button
                        onClick={() => openAssetDetail(asset.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-200 dark:hover:bg-slate-600"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* ISSUES TAB */}
          {activeTab === 'issues' && (
            <>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by title or description..."
                    value={issueSearch}
                    onChange={(e) => setIssueSearch(e.target.value)}
                    className={classNames(inputClass, 'pl-10')}
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={issueStatusFilter}
                    onChange={(e) => setIssueStatusFilter(e.target.value)}
                    className={classNames(selectClass, 'w-auto')}
                  >
                    <option value="">All Statuses</option>
                    {ISSUE_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={issuePriorityFilter}
                    onChange={(e) => setIssuePriorityFilter(e.target.value)}
                    className={classNames(selectClass, 'w-auto')}
                  >
                    <option value="">All Priorities</option>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-sm font-medium">
                      <th className="text-left px-4 py-3 rounded-l-lg">ID</th>
                      <th className="text-left px-4 py-3">Asset</th>
                      <th className="text-left px-4 py-3">Title</th>
                      <th className="text-left px-4 py-3">Priority</th>
                      <th className="text-left px-4 py-3">Status</th>
                      <th className="text-left px-4 py-3">Reported</th>
                      <th className="text-left px-4 py-3 rounded-r-lg">Assigned To</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                    {filteredIssues.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                          No issues found.
                        </td>
                      </tr>
                    ) : (
                      filteredIssues.map((issue) => {
                        const asset = assets.find((a) => a.id === issue.assetId);
                        return (
                          <tr key={issue.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                            <td className="px-4 py-3 text-sm font-mono text-slate-500 dark:text-slate-400">
                              {issue.id.substring(0, 8)}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-200">{asset?.name ?? 'Unknown'}</td>
                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">{issue.title}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={issue.priority} variant="priority" />
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={issue.status} />
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                              {new Date(issue.reportedDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{issue.assignedTechnician || '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {filteredIssues.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">No issues found.</p>
                ) : (
                  filteredIssues.map((issue) => {
                    const asset = assets.find((a) => a.id === issue.assetId);
                    return (
                      <div key={issue.id} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{issue.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{asset?.name ?? 'Unknown Asset'}</p>
                          </div>
                          <StatusBadge status={issue.status} />
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={issue.priority} variant="priority" />
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            {new Date(issue.reportedDate).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Assigned: {issue.assignedTechnician || '-'}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* SECTION 4: ASSET DETAIL MODAL */}
      <Modal
        isOpen={showDetailModal && !!selectedAsset}
        onClose={() => { setShowDetailModal(false); setSelectedAssetId(null); }}
        title="Asset Details"
        size="xl"
      >
        {selectedAsset && (
          <div className="space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{selectedAsset.name}</h3>
                <p className="text-sm font-mono text-slate-500 dark:text-slate-400">{selectedAsset.code}</p>
              </div>
              <StatusBadge status={selectedAsset.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-slate-500 dark:text-slate-400">Category</span>
                <p className="text-slate-900 dark:text-white">{selectedAsset.category}</p>
              </div>
              <div>
                <span className="font-medium text-slate-500 dark:text-slate-400">Location</span>
                <p className="text-slate-900 dark:text-white">{selectedAsset.location}</p>
              </div>
              <div>
                <span className="font-medium text-slate-500 dark:text-slate-400">Condition</span>
                <p className="text-slate-900 dark:text-white">{selectedAsset.condition}</p>
              </div>
              <div>
                <span className="font-medium text-slate-500 dark:text-slate-400">Registered</span>
                <p className="text-slate-900 dark:text-white">{new Date(selectedAsset.registeredDate).toLocaleDateString()}</p>
              </div>
              <div>
                <span className="font-medium text-slate-500 dark:text-slate-400">Last Service</span>
                <p className="text-slate-900 dark:text-white">
                  {selectedAsset.lastServiceDate
                    ? new Date(selectedAsset.lastServiceDate).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
            </div>

            {/* QR Code */}
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <QrCode className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Asset QR Code</h4>
              </div>
              <div className="flex flex-col sm:flex-row items-start gap-4">
                <div id="modal-qr-code" className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 bg-white">
                  <QRCodeSVG
                    value={`https://maintainiq.app/asset/${selectedAsset.code}`}
                    size={150}
                    level="M"
                  />
                </div>
                <div className="flex-1 space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Scan this QR code to quickly access the asset details page and report issues.
                  </p>
                  <button
                    onClick={handleDownloadLabel}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-100 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-200 dark:hover:bg-slate-600"
                  >
                    <Download className="h-4 w-4" />
                    Download Label
                  </button>
                </div>
              </div>
            </div>

            {/* Activity Timeline */}
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Wrench className="h-4 w-4" />
                Activity Timeline
              </h4>
              <Timeline entries={selectedAsset.history} />
            </div>

            {/* Related Issues */}
            {assetIssues.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Related Issues ({assetIssues.length})
                </h4>
                <div className="space-y-2">
                  {assetIssues.map((issue) => (
                    <div key={issue.id} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{issue.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Reported {new Date(issue.reportedDate).toLocaleDateString()}
                        </p>
                      </div>
                      <StatusBadge status={issue.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
