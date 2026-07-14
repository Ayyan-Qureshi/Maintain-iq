export type AssetCondition = 'Excellent' | 'Good' | 'Fair' | 'Poor';
export type AssetStatus = 'Operational' | 'Issue Reported' | 'Under Maintenance' | 'Out of Service';
export type IssueStatus = 'Reported' | 'Under Inspection' | 'Under Maintenance' | 'Operational' | 'Out of Service';
export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type IssueCategory = 'Electrical' | 'Mechanical' | 'Plumbing' | 'HVAC' | 'IT/Network' | 'Furniture' | 'Structural' | 'Other';
export type Role = 'admin' | 'technician' | 'public';

export interface Asset {
  id: string;
  code: string;
  name: string;
  category: IssueCategory;
  location: string;
  condition: AssetCondition;
  status: AssetStatus;
  registeredDate: string;
  lastServiceDate: string | null;
  history: HistoryEntry[];
}

export interface CreateAssetInput {
  name: string;
  code?: string;
  category: IssueCategory;
  location: string;
  condition: AssetCondition;
  status: AssetStatus;
  lastServiceDate: string | null;
}

export interface MaintenanceIssue {
  id: string;
  assetId: string;
  title: string;
  description: string;
  category: IssueCategory;
  priority: IssuePriority;
  status: IssueStatus;
  reportedDate: string;
  reportedBy: string;
  assignedTechnician: string;
  inspectionFindings: string;
  workPerformed: string;
  partsReplaced: string;
  cost: number;
  nextServiceDate: string | null;
  maintenanceNote: string;
  resolvedDate: string | null;
}

export interface HistoryEntry {
  id: string;
  date: string;
  action: string;
  performedBy: string;
  details?: string;
}

export interface TriageResult {
  suggestedTitle: string;
  suggestedCategory: string;
  suggestedPriority: IssuePriority;
  possibleCauses: string;
  initialChecks: string;
}
