import { useState, useMemo } from 'react';
import { useApp } from '../store';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import Timeline from '../components/Timeline';
import { updateIssue, updateAsset, addHistoryEntry } from '../data';
import type { MaintenanceIssue, IssueStatus } from '../types';
import { Wrench, CheckCircle2, AlertTriangle, Search, ChevronRight, Calendar, DollarSign, FileText } from 'lucide-react';

const TECHNICIAN_NAME = 'Ahmed Khan';

const STATUS_WORKFLOW: IssueStatus[] = ['Reported', 'Under Inspection', 'Under Maintenance', 'Operational'];

const WORKFLOW_STEPS: { status: IssueStatus; label: string }[] = [
  { status: 'Reported', label: 'Reported' },
  { status: 'Under Inspection', label: 'Inspection' },
  { status: 'Under Maintenance', label: 'Maintenance' },
  { status: 'Operational', label: 'Resolved' },
];

function getWorkflowIndex(status: IssueStatus): number {
  if (status === 'Out of Service') return 3;
  const idx = WORKFLOW_STEPS.findIndex(s => s.status === status);
  return idx >= 0 ? idx : 0;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function TechnicianWorkspace() {
  const { issues, assets, refreshData } = useApp();
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [editStatus, setEditStatus] = useState<IssueStatus>('Reported');
  const [inspectionFindings, setInspectionFindings] = useState('');
  const [workPerformed, setWorkPerformed] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [cost, setCost] = useState<number>(0);
  const [nextServiceDate, setNextServiceDate] = useState('');
  const [maintenanceNote, setMaintenanceNote] = useState('');

  const [costError, setCostError] = useState('');
  const [nextDateError, setNextDateError] = useState('');
  const [noteError, setNoteError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [showTimeline, setShowTimeline] = useState(false);

  const myIssues = useMemo(() => {
    return issues.filter(i => i.assignedTechnician === TECHNICIAN_NAME);
  }, [issues]);

  const filteredIssues = useMemo(() => {
    let list = myIssues;
    if (statusFilter !== 'All') {
      list = list.filter(i => i.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(i => i.title.toLowerCase().includes(q));
    }
    return list;
  }, [myIssues, statusFilter, searchQuery]);

  const selectedIssue = useMemo(() => {
    if (!selectedIssueId) return null;
    return issues.find(i => i.id === selectedIssueId) || null;
  }, [issues, selectedIssueId]);

  const selectedAsset = useMemo(() => {
    if (!selectedIssue) return null;
    return assets.find(a => a.id === selectedIssue.assetId) || null;
  }, [assets, selectedIssue]);

  function loadIssue(issue: MaintenanceIssue) {
    setSelectedIssueId(issue.id);
    setEditStatus(issue.status);
    setInspectionFindings(issue.inspectionFindings);
    setWorkPerformed(issue.workPerformed);
    setPartsReplaced(issue.partsReplaced);
    setCost(issue.cost);
    setNextServiceDate(issue.nextServiceDate || '');
    setMaintenanceNote(issue.maintenanceNote);
    setCostError('');
    setNextDateError('');
    setNoteError('');
    setSaveSuccess(false);
    setShowTimeline(false);
  }

  function validate(): boolean {
    let ok = true;
    setCostError('');
    setNextDateError('');
    setNoteError('');

    if (cost < 0) {
      setCostError('Cost cannot be negative');
      ok = false;
    }

    if (nextServiceDate) {
      const today = todayStr();
      if (nextServiceDate <= today) {
        setNextDateError('Next service date must be after today');
        ok = false;
      }
    }

    const isResolution = editStatus === 'Operational' || editStatus === 'Out of Service';
    if (isResolution && !maintenanceNote.trim()) {
      setNoteError('Maintenance note is required before resolving');
      ok = false;
    }

    return ok;
  }

  async function handleSave() {
    if (!selectedIssue) return;
    if (!validate()) return;

    const prevStatus = selectedIssue.status;
    const newStatus = editStatus;

    const updates: Partial<MaintenanceIssue> = {
      status: newStatus,
      inspectionFindings,
      workPerformed,
      partsReplaced,
      cost,
      nextServiceDate: nextServiceDate || null,
      maintenanceNote,
    };

    if (newStatus === 'Operational' || newStatus === 'Out of Service') {
      updates.resolvedDate = new Date().toISOString();
    }

    updateIssue(selectedIssue.id, updates);

    if (prevStatus !== newStatus) {
      if (newStatus === 'Under Inspection') {
        addHistoryEntry(selectedIssue.assetId, 'Technician started inspection', TECHNICIAN_NAME);
      } else if (newStatus === 'Under Maintenance') {
        addHistoryEntry(selectedIssue.assetId, 'Maintenance work begun', TECHNICIAN_NAME);
      } else if (newStatus === 'Operational') {
        addHistoryEntry(selectedIssue.assetId, 'Issue resolved', TECHNICIAN_NAME, maintenanceNote);
        updateAsset(selectedIssue.assetId, { status: 'Operational', lastServiceDate: new Date().toISOString() });
      } else if (newStatus === 'Out of Service') {
        addHistoryEntry(selectedIssue.assetId, 'Asset marked out of Service', TECHNICIAN_NAME, maintenanceNote);
        updateAsset(selectedIssue.assetId, { status: 'Out of Service' });
      }
    }

    refreshData();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  }

  function canEditField(field: 'inspection' | 'work'): boolean {
    if (field === 'inspection') {
      const idx = getWorkflowIndex(editStatus);
      return idx >= 1;
    }
    if (field === 'work') {
      const idx = getWorkflowIndex(editStatus);
      return idx >= 2;
    }
    return false;
  }

  const workflowIdx = selectedIssue ? getWorkflowIndex(editStatus) : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 md:p-6">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <Wrench className="h-6 w-6 text-brand-600" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Technician Workspace</h1>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 ml-9">Logged in as <span className="font-medium text-slate-700 dark:text-slate-200">{TECHNICIAN_NAME}</span></p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Issue List Panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Search issues..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Reported', 'Under Inspection', 'Under Maintenance', 'Operational', 'Out of Service'].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                    statusFilter === s
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Issue Cards */}
          <div className="space-y-2">
            {filteredIssues.length === 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 text-center">
                <AlertTriangle className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">No issues found</p>
              </div>
            )}
            {filteredIssues.map(issue => {
              const asset = assets.find(a => a.id === issue.assetId);
              const isSelected = issue.id === selectedIssueId;
              return (
                <button
                  key={issue.id}
                  onClick={() => loadIssue(issue)}
                  className={`w-full text-left bg-white dark:bg-slate-800 rounded-xl shadow-sm border p-4 transition-all hover:shadow-md ${
                    isSelected
                      ? 'border-brand-500 ring-2 ring-brand-200 dark:ring-brand-800'
                      : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{issue.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{asset?.name || 'Unknown Asset'}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                  </div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <StatusBadge status={issue.priority} variant="priority" />
                    <StatusBadge status={issue.status} />
                    <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1 ml-auto">
                      <Calendar className="h-3 w-3" />
                      {formatDate(issue.reportedDate)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Resolution Form */}
        <div className="lg:col-span-3">
          {!selectedIssue ? (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
              <Wrench className="h-12 w-12 text-slate-200 dark:text-slate-700 mx-auto mb-3" />
              <p className="text-slate-500 dark:text-slate-400 text-sm">Select an issue from the list to begin resolution</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Issue Info Card */}
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{selectedIssue.title}</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{selectedAsset?.name || 'Unknown Asset'} &middot; {selectedAsset?.location || ''}</p>
                  </div>
                  <StatusBadge status={selectedIssue.status} />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">{selectedIssue.description}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Reported {formatDate(selectedIssue.reportedDate)}</span>
                  <span>By {selectedIssue.reportedBy}</span>
                  <StatusBadge status={selectedIssue.priority} variant="priority" />
                </div>
              </div>

              {/* Workflow Step Indicator */}
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Status Workflow</h3>
                <div className="flex items-center justify-between">
                  {WORKFLOW_STEPS.map((step, idx) => {
                    const isComplete = idx < workflowIdx;
                    const isCurrent = idx === workflowIdx;
                    const isOut = editStatus === 'Out of Service' && idx === 3;
                    return (
                      <div key={step.status} className="flex-1 flex flex-col items-center relative">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                          isComplete || isOut
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : isCurrent
                            ? 'border-brand-600 text-brand-600 bg-brand-50'
                            : 'border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-800'
                        }`}>
                          {isComplete || isOut ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                        </div>
                        <span className={`text-[10px] mt-1.5 text-center font-medium ${
                          isCurrent ? 'text-brand-700' : isComplete || isOut ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-500'
                        }`}>{step.label}</span>
                        {idx < WORKFLOW_STEPS.length - 1 && (
                          <div className={`absolute top-4 left-[calc(50%+16px)] right-[calc(-50%+16px)] h-0.5 ${
                            idx < workflowIdx || isOut ? 'bg-brand-600' : 'bg-slate-200 dark:bg-slate-600'
                          }`} />
                        )}
                      </div>
                    );
                  })}
                </div>
                {editStatus === 'Out of Service' && (
                  <div className="mt-3 flex items-center gap-2 text-red-600 text-xs font-medium">
                    <AlertTriangle className="h-3.5 w-3.5" /> Asset is Out of Service
                  </div>
                )}
              </div>

              {/* Editable Fields */}
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Resolution Details</h3>

                {/* Status Selector */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as IssueStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {STATUS_WORKFLOW.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    <option value="Out of Service">Out of Service</option>
                  </select>
                </div>

                {/* Inspection Findings */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Inspection Findings</label>
                  <textarea
                    value={inspectionFindings}
                    onChange={(e) => setInspectionFindings(e.target.value)}
                    disabled={!canEditField('inspection')}
                    rows={3}
                    placeholder={canEditField('inspection') ? 'Enter inspection findings...' : 'Available after inspection starts'}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50 dark:disabled:bg-slate-700/50 disabled:text-slate-400 resize-none"
                  />
                </div>

                {/* Work Performed */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Work Performed</label>
                  <textarea
                    value={workPerformed}
                    onChange={(e) => setWorkPerformed(e.target.value)}
                    disabled={!canEditField('work')}
                    rows={3}
                    placeholder={canEditField('work') ? 'Describe the work performed...' : 'Available after maintenance begins'}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50 dark:disabled:bg-slate-700/50 disabled:text-slate-400 resize-none"
                  />
                </div>

                {/* Parts Replaced */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Parts Replaced</label>
                  <input
                    type="text"
                    value={partsReplaced}
                    onChange={(e) => setPartsReplaced(e.target.value)}
                    placeholder="e.g., Filter, Compressor, Gasket"
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Cost */}
                <div>
                  <label className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    <DollarSign className="h-3.5 w-3.5" /> Cost
                  </label>
                  <input
                    type="number"
                    value={cost || ''}
                    onChange={(e) => { setCost(parseFloat(e.target.value) || 0); setCostError(''); }}
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {costError && <p className="text-xs text-red-600 mt-1">{costError}</p>}
                </div>

                {/* Next Service Date */}
                <div>
                  <label className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    <Calendar className="h-3.5 w-3.5" /> Next Service Date
                  </label>
                  <input
                    type="date"
                    value={nextServiceDate}
                    onChange={(e) => { setNextServiceDate(e.target.value); setNextDateError(''); }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  {nextDateError && <p className="text-xs text-red-600 mt-1">{nextDateError}</p>}
                </div>

                {/* Maintenance Note */}
                <div>
                  <label className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    <FileText className="h-3.5 w-3.5" /> Maintenance Note
                    {(editStatus === 'Operational' || editStatus === 'Out of Service') && (
                      <span className="text-red-500">*</span>
                    )}
                  </label>
                  <textarea
                    value={maintenanceNote}
                    onChange={(e) => { setMaintenanceNote(e.target.value); setNoteError(''); }}
                    rows={3}
                    placeholder={
                      editStatus === 'Operational' || editStatus === 'Out of Service'
                        ? 'Required: Enter a note before resolving...'
                        : 'Add maintenance notes...'
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                  />
                  {noteError && <p className="text-xs text-red-600 mt-1">{noteError}</p>}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSave}
                  className="px-6 py-2.5 bg-brand-600 text-white text-sm font-semibold rounded-lg hover:bg-brand-700 transition-colors shadow-sm"
                >
                  Save Changes
                </button>
                {selectedAsset && (
                  <button
                    onClick={() => setShowTimeline(true)}
                    className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    View Asset Timeline
                  </button>
                )}
                {saveSuccess && (
                  <span className="text-sm text-success-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> Saved successfully
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Modal */}
      <Modal isOpen={showTimeline} onClose={() => setShowTimeline(false)} title="Asset Timeline" size="lg">
        {selectedAsset && (
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{selectedAsset.name} &middot; {selectedAsset.code}</p>
            <Timeline entries={selectedAsset.history} />
          </div>
        )}
      </Modal>
    </div>
  );
}
