import { useState } from 'react';
import { useApp } from '../store';
import StatusBadge from '../components/StatusBadge';
import { addIssue, addHistoryEntry, simulateAITriage, updateAsset } from '../data';
import type { TriageResult, IssuePriority, IssueCategory } from '../types';
import { MapPin, Calendar, Shield, AlertCircle, ChevronRight, Loader2, CheckCircle, Send, ArrowLeft } from 'lucide-react';

const CATEGORY_OPTIONS: IssueCategory[] = ['Electrical', 'Mechanical', 'Plumbing', 'HVAC', 'IT/Network', 'Furniture', 'Structural', 'Other'];
const PRIORITY_OPTIONS: IssuePriority[] = ['Low', 'Medium', 'High', 'Critical'];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export default function PublicAssetPage() {
  const { assets, refreshData } = useApp();
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [showReportForm, setShowReportForm] = useState(false);

  const [description, setDescription] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);

  const [suggestedTitle, setSuggestedTitle] = useState('');
  const [suggestedCategory, setSuggestedCategory] = useState<string>('Other');
  const [suggestedPriority, setSuggestedPriority] = useState<IssuePriority>('Medium');
  const [possibleCauses, setPossibleCauses] = useState('');
  const [initialChecks, setInitialChecks] = useState('');
  const [reporterName, setReporterName] = useState('');

  const [submitError, setSubmitError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const selectedAsset = assets.find(a => a.id === selectedAssetId) || null;

  function openReportForm() {
    setShowReportForm(true);
    setDescription('');
    setTriageResult(null);
    setSuggestedTitle('');
    setSuggestedCategory('Other');
    setSuggestedPriority('Medium');
    setPossibleCauses('');
    setInitialChecks('');
    setReporterName('');
    setSubmitError('');
    setShowSuccess(false);
  }

  async function handleAnalyze() {
    if (!description.trim()) return;
    setIsAnalyzing(true);
    setTriageResult(null);
    const result = await simulateAITriage(description);
    setTriageResult(result);
    setSuggestedTitle(result.suggestedTitle);
    setSuggestedCategory(result.suggestedCategory);
    setSuggestedPriority(result.suggestedPriority);
    setPossibleCauses(result.possibleCauses);
    setInitialChecks(result.initialChecks);
    setIsAnalyzing(false);
  }

  function handleSubmit() {
    setSubmitError('');
    if (!triageResult) {
      setSubmitError('Please run AI analysis first');
      return;
    }
    if (!reporterName.trim()) {
      setSubmitError('Please enter your name');
      return;
    }
    if (!selectedAsset) return;

    const newIssue = addIssue({
      assetId: selectedAsset.id,
      title: suggestedTitle,
      description,
      category: suggestedCategory as IssueCategory,
      priority: suggestedPriority,
      status: 'Reported',
      reportedBy: reporterName.trim(),
      assignedTechnician: '',
      inspectionFindings: '',
      workPerformed: '',
      partsReplaced: '',
      cost: 0,
      nextServiceDate: null,
      maintenanceNote: '',
      resolvedDate: null,
    });

    updateAsset(selectedAsset.id, { status: 'Issue Reported' });

    addHistoryEntry(selectedAsset.id, `Issue submitted via public portal`, reporterName.trim(), `Issue #${newIssue.id}`);

    refreshData();
    setShowSuccess(true);
    setTimeout(() => {
      setShowReportForm(false);
      setShowSuccess(false);
    }, 2500);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Top Bar */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-brand-600 dark:text-brand-400" />
            <span className="text-lg font-bold text-slate-900 dark:text-white">MaintainIQ</span>
          </div>
          {showReportForm && (
            <button
              onClick={() => { setShowReportForm(false); setTriageResult(null); }}
              className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          )}
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6">
        {!showReportForm ? (
          <>
            {/* Asset Selector */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">Select an Asset (QR Scan Simulation)</label>
              <select
                value={selectedAssetId}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="w-full px-4 py-3 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent appearance-none"
              >
                <option value="">-- Choose an asset --</option>
                {assets.map(a => (
                  <option key={a.id} value={a.id}>{a.name} ({a.code})</option>
                ))}
              </select>
            </div>

            {/* Asset Card */}
            {selectedAsset && (
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden mb-6">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">{selectedAsset.name}</h1>
                    <span className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-700 px-2.5 py-1 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0 ml-3">
                      {selectedAsset.code}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <MapPin className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
                      {selectedAsset.location}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                      <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
                      {selectedAsset.lastServiceDate
                        ? `Last serviced ${formatDate(selectedAsset.lastServiceDate)}`
                        : 'Never serviced'}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                      selectedAsset.condition === 'Excellent' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' :
                      selectedAsset.condition === 'Good' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                      selectedAsset.condition === 'Fair' ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
                      'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                    }`}>
                      {selectedAsset.condition}
                    </span>
                    <StatusBadge status={selectedAsset.status} />
                  </div>
                </div>

                {/* Report Button */}
                <button
                  onClick={openReportForm}
                  className="w-full flex items-center justify-center gap-2 bg-brand-600 text-white py-3.5 text-sm font-semibold hover:bg-brand-700 transition-colors"
                >
                  <AlertCircle className="h-4.5 w-4.5" />
                  Report an Issue
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {!selectedAsset && (
              <div className="text-center py-12">
                <Shield className="h-12 w-12 text-slate-200 dark:text-slate-700 mx-auto mb-3" />
                <p className="text-sm text-slate-400 dark:text-slate-500">Select an asset above to view details and report issues</p>
              </div>
            )}
          </>
        ) : (
          /* Issue Reporting Form */
          <div className="space-y-5">
            {showSuccess ? (
              <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-8 text-center">
                <div className="w-14 h-14 bg-success-50 dark:bg-emerald-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="h-7 w-7 text-success-600" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Issue Submitted!</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Thank you. A technician will review your report shortly.</p>
              </div>
            ) : (
              <>
                {/* Asset Context */}
                {selectedAsset && (
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-brand-50 dark:bg-brand-900/30 rounded-lg flex items-center justify-center shrink-0">
                      <Shield className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{selectedAsset.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{selectedAsset.code} &middot; {selectedAsset.location}</p>
                    </div>
                  </div>
                )}

                {/* Step 1: Description */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">Describe the Issue</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">Tell us what's wrong in your own words</p>
                  <textarea
                    value={description}
                    onChange={(e) => { setDescription(e.target.value); setSubmitError(''); }}
                    rows={4}
                    placeholder="Describe the problem you're experiencing... e.g., The AC is leaking water, making unusual noise, and cooling is weak."
                    className="w-full px-4 py-3 text-sm border border-slate-200 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
                  />
                </div>

                {/* Step 2: AI Triage */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">AI-Assisted Analysis</h3>
                      <p className="text-xs text-slate-400 dark:text-slate-500">Let AI help categorize and prioritize your issue</p>
                    </div>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    disabled={!description.trim() || isAnalyzing}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-brand-600 to-brand-700 text-white py-3 text-sm font-semibold rounded-xl hover:from-brand-700 hover:to-brand-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                        </svg>
                        Analyze with AI
                      </>
                    )}
                  </button>

                  {/* Triage Results */}
                  {triageResult && (
                    <div className="mt-4 space-y-3 border-t border-slate-100 dark:border-slate-700 pt-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Suggested Title</label>
                        <input
                          type="text"
                          value={suggestedTitle}
                          onChange={(e) => setSuggestedTitle(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Category</label>
                          <select
                            value={suggestedCategory}
                            onChange={(e) => setSuggestedCategory(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                          >
                            {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Priority</label>
                          <select
                            value={suggestedPriority}
                            onChange={(e) => setSuggestedPriority(e.target.value as IssuePriority)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                          >
                            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Possible Causes</label>
                        <div className="w-full px-3 py-2 text-sm bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 border border-amber-100 dark:border-amber-800/50 rounded-lg">
                          {possibleCauses}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Initial Checks</label>
                        <div className="w-full px-3 py-2 text-sm bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 border border-blue-100 dark:border-blue-800/50 rounded-lg">
                          {initialChecks}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 3: Submit */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Your Information</h3>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Your Name <span className="text-red-500 dark:text-red-400">*</span></label>
                    <input
                      type="text"
                      value={reporterName}
                      onChange={(e) => { setReporterName(e.target.value); setSubmitError(''); }}
                      placeholder="Enter your name"
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {submitError && <p className="text-xs text-red-600 dark:text-red-400 mb-3">{submitError}</p>}
                  <button
                    onClick={handleSubmit}
                    disabled={!triageResult}
                    className="w-full flex items-center justify-center gap-2 bg-success-600 text-white py-3 text-sm font-semibold rounded-xl hover:bg-success-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    <Send className="h-4 w-4" />
                    Submit Issue
                  </button>
                  {!triageResult && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center mt-2">Please run AI analysis before submitting</p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
