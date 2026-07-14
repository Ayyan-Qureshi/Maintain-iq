import type { Asset, MaintenanceIssue, TriageResult, CreateAssetInput } from './types';

const ASSETS_KEY = 'maintainiq_assets';
const ISSUES_KEY = 'maintainiq_issues';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function generateAssetCode(name: string): string {
  const prefix = name.replace(/[^A-Z]/gi, '').substring(0, 3).toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

export function getAssets(): Asset[] {
  const data = localStorage.getItem(ASSETS_KEY);
  return data ? JSON.parse(data) : [];
}

export function getIssues(): MaintenanceIssue[] {
  const data = localStorage.getItem(ISSUES_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveAssets(assets: Asset[]) {
  localStorage.setItem(ASSETS_KEY, JSON.stringify(assets));
}

export function saveIssues(issues: MaintenanceIssue[]) {
  localStorage.setItem(ISSUES_KEY, JSON.stringify(issues));
}

export function addAsset(input: CreateAssetInput): Asset {
  const assets = getAssets();
  const code = input.code || generateAssetCode(input.name);
  const duplicate = assets.find(a => a.code === code);
  if (duplicate) {
    throw new Error('Duplicate asset code');
  }
  const newAsset: Asset = {
    ...input,
    code,
    id: generateId(),
    registeredDate: new Date().toISOString(),
    history: [
      {
        id: generateId(),
        date: new Date().toISOString(),
        action: 'Asset registered by Admin',
        performedBy: 'Admin',
        details: `Asset "${input.name}" was added to the system.`
      }
    ]
  };
  assets.push(newAsset);
  saveAssets(assets);
  return newAsset;
}

export function updateAsset(id: string, updates: Partial<Asset>): Asset | null {
  const assets = getAssets();
  const idx = assets.findIndex(a => a.id === id);
  if (idx === -1) return null;
  assets[idx] = { ...assets[idx], ...updates };
  saveAssets(assets);
  return assets[idx];
}

export function addHistoryEntry(assetId: string, action: string, performedBy: string, details?: string) {
  const assets = getAssets();
  const asset = assets.find(a => a.id === assetId);
  if (!asset) return;
  asset.history.push({
    id: generateId(),
    date: new Date().toISOString(),
    action,
    performedBy,
    details
  });
  saveAssets(assets);
}

export function addIssue(issue: Omit<MaintenanceIssue, 'id' | 'reportedDate'>): MaintenanceIssue {
  const issues = getIssues();
  const newIssue: MaintenanceIssue = {
    ...issue,
    id: generateId(),
    reportedDate: new Date().toISOString()
  };
  issues.push(newIssue);
  saveIssues(issues);
  return newIssue;
}

export function updateIssue(id: string, updates: Partial<MaintenanceIssue>): MaintenanceIssue | null {
  const issues = getIssues();
  const idx = issues.findIndex(i => i.id === id);
  if (idx === -1) return null;
  issues[idx] = { ...issues[idx], ...updates };
  saveIssues(issues);
  return issues[idx];
}

export function getIssuesForAsset(assetId: string): MaintenanceIssue[] {
  return getIssues().filter(i => i.assetId === assetId);
}

export function getIssuesForTechnician(technician: string): MaintenanceIssue[] {
  return getIssues().filter(i => i.assignedTechnician === technician);
}

export function simulateAITriage(description: string): Promise<TriageResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const desc = description.toLowerCase();
      let title = 'Maintenance Issue Reported';
      let category: string = 'Other';
      let priority: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      let causes = 'Various factors may contribute to this issue';
      let checks = 'Assess the situation and proceed with standard inspection protocols';

      if (desc.includes('leak') || desc.includes('water')) {
        title = 'Water Leakage Detected';
        category = 'Plumbing';
        priority = 'High';
        causes = 'Blocked drain pipe, worn seal, cracked pipe, or frozen coil';
        checks = 'Turn off unit if water is near electrical wiring; inspect drainage system immediately';
      } else if (desc.includes('noise') || desc.includes('loud') || desc.includes('unusual sound')) {
        title = 'Unusual Noise Reported';
        category = 'Mechanical';
        priority = 'Medium';
        causes = 'Loose component, worn bearing, fan imbalance, or motor failure';
        checks = 'Identify the source of the noise; check for loose parts or debris';
      } else if (desc.includes('cool') || desc.includes('heat') || desc.includes('temperature') || desc.includes('ac') || desc.includes('hvac')) {
        title = 'Temperature Control Issue';
        category = 'HVAC';
        priority = 'High';
        causes = 'Dirty filter, low refrigerant, thermostat malfunction, or blocked vents';
        checks = 'Check thermostat settings; inspect air filters and vents for blockage';
      } else if (desc.includes('screen') || desc.includes('display') || desc.includes('flicker') || desc.includes('pixel')) {
        title = 'Display Malfunction';
        category = 'IT/Network';
        priority = 'Medium';
        causes = 'Loose cable, driver issue, panel degradation, or power supply fault';
        checks = 'Check all cable connections; test with different input source';
      } else if (desc.includes('flicker') || desc.includes('light') || desc.includes('power') || desc.includes('electric')) {
        title = 'Electrical Issue Detected';
        category = 'Electrical';
        priority = 'Critical';
        causes = 'Wiring fault, overloaded circuit, failing ballast, or loose connection';
        checks = 'CAUTION: Avoid contact with exposed wiring; isolate power if safe to do so';
      } else if (desc.includes('broken') || desc.includes('crack') || desc.includes('damage')) {
        title = 'Physical Damage Reported';
        category = 'Structural';
        priority = 'High';
        causes = 'Impact damage, wear and tear, material fatigue, or manufacturing defect';
        checks = 'Assess structural integrity; cordon off area if safety risk exists';
      }

      if (desc.includes('fire') || desc.includes('smoke') || desc.includes('burning') || desc.includes('spark')) {
        priority = 'Critical';
        title = 'URGENT: Potential Fire Hazard';
        causes = 'Electrical short circuit, overheating component, or combustible material contact';
        checks = 'EVACUATE area immediately. Call emergency services. Do not attempt to handle alone.';
      }

      resolve({
        suggestedTitle: title,
        suggestedCategory: category,
        suggestedPriority: priority,
        possibleCauses: causes,
        initialChecks: checks
      });
    }, 1500);
  });
}

export function seedDemoData() {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();

  const assets: Asset[] = [
    {
      id: 'asset-001',
      code: 'PRJ-1001',
      name: 'Classroom Projector 01',
      category: 'IT/Network',
      location: 'Block A - Room 101',
      condition: 'Good',
      status: 'Issue Reported',
      registeredDate: daysAgo(90),
      lastServiceDate: daysAgo(30),
      history: [
        { id: 'h1', date: daysAgo(90), action: 'Asset registered by Admin', performedBy: 'Admin', details: 'Classroom Projector 01 added to inventory' },
        { id: 'h2', date: daysAgo(30), action: 'Scheduled maintenance completed', performedBy: 'Ahmed Khan', details: 'Routine filter cleaning and lamp check performed' },
        { id: 'h3', date: daysAgo(2), action: 'Issue reported via public portal', performedBy: 'Public User', details: 'Issue #1001: Projector flickering' }
      ]
    },
    {
      id: 'asset-002',
      code: 'HVC-2002',
      name: 'Central AC Unit Block B',
      category: 'HVAC',
      location: 'Block B - Main Hall',
      condition: 'Fair',
      status: 'Under Maintenance',
      registeredDate: daysAgo(120),
      lastServiceDate: daysAgo(15),
      history: [
        { id: 'h4', date: daysAgo(120), action: 'Asset registered by Admin', performedBy: 'Admin', details: 'Central AC Unit added to inventory' },
        { id: 'h5', date: daysAgo(15), action: 'Issue reported via public portal', performedBy: 'Public User', details: 'Issue #1002: AC leaking water' },
        { id: 'h6', date: daysAgo(14), action: 'Technician started inspection', performedBy: 'Ahmed Khan', details: 'Inspection findings: Drain pipe blocked' }
      ]
    },
    {
      id: 'asset-003',
      code: 'SRV-3003',
      name: 'Server Rack 04',
      category: 'IT/Network',
      location: 'IT Department - Server Room',
      condition: 'Excellent',
      status: 'Operational',
      registeredDate: daysAgo(200),
      lastServiceDate: daysAgo(7),
      history: [
        { id: 'h7', date: daysAgo(200), action: 'Asset registered by Admin', performedBy: 'Admin', details: 'Server Rack 04 installed and commissioned' },
        { id: 'h8', date: daysAgo(7), action: 'Routine check completed', performedBy: 'Ali Raza', details: 'All systems nominal, firmware updated' }
      ]
    },
    {
      id: 'asset-004',
      code: 'FRN-4004',
      name: 'Office Conference Table',
      category: 'Furniture',
      location: 'Block C - Meeting Room 3',
      condition: 'Poor',
      status: 'Out of Service',
      registeredDate: daysAgo(365),
      lastServiceDate: null,
      history: [
        { id: 'h9', date: daysAgo(365), action: 'Asset registered by Admin', performedBy: 'Admin', details: 'Conference table added to inventory' },
        { id: 'h10', date: daysAgo(5), action: 'Issue reported via public portal', performedBy: 'Public User', details: 'Issue #1003: Table leg broken, unstable surface' },
        { id: 'h11', date: daysAgo(3), action: 'Issue marked Out of Service', performedBy: 'Admin', details: 'Asset deemed unsafe for use, replacement pending' }
      ]
    },
    {
      id: 'asset-005',
      code: 'ELC-5005',
      name: 'Emergency Lighting System',
      category: 'Electrical',
      location: 'Block A - Corridor',
      condition: 'Good',
      status: 'Operational',
      registeredDate: daysAgo(180),
      lastServiceDate: daysAgo(20),
      history: [
        { id: 'h12', date: daysAgo(180), action: 'Asset registered by Admin', performedBy: 'Admin', details: 'Emergency lighting system installed' },
        { id: 'h13', date: daysAgo(20), action: 'Battery test completed', performedBy: 'Ahmed Khan', details: 'All backup batteries functioning, 95% capacity' }
      ]
    }
  ];

  const issues: MaintenanceIssue[] = [
    {
      id: 'issue-001',
      assetId: 'asset-001',
      title: 'Projector Display Flickering',
      description: 'The projector in Room 101 has been flickering during presentations. The image cuts out intermittently for 2-3 seconds.',
      category: 'IT/Network',
      priority: 'Medium',
      status: 'Reported',
      reportedDate: daysAgo(2),
      reportedBy: 'Dr. Sarah (Faculty)',
      assignedTechnician: 'Ali Raza',
      inspectionFindings: '',
      workPerformed: '',
      partsReplaced: '',
      cost: 0,
      nextServiceDate: null,
      maintenanceNote: '',
      resolvedDate: null
    },
    {
      id: 'issue-002',
      assetId: 'asset-002',
      title: 'AC Water Leakage and Reduced Cooling',
      description: 'Central AC unit is leaking water onto the floor and cooling is significantly reduced. Making unusual grinding noise.',
      category: 'HVAC',
      priority: 'High',
      status: 'Under Inspection',
      reportedDate: daysAgo(15),
      reportedBy: 'Facilities Team',
      assignedTechnician: 'Ahmed Khan',
      inspectionFindings: 'Drain pipe is completely blocked with debris. Refrigerant levels low. Compressor showing signs of wear.',
      workPerformed: '',
      partsReplaced: '',
      cost: 0,
      nextServiceDate: null,
      maintenanceNote: '',
      resolvedDate: null
    }
  ];

  saveAssets(assets);
  saveIssues(issues);
}

export function resetDemoData() {
  localStorage.removeItem(ASSETS_KEY);
  localStorage.removeItem(ISSUES_KEY);
  seedDemoData();
}
