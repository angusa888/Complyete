// The letter before a project number is the town (from Thadd's tracker). Chatham is the default.
export const officePrefixes = [
  { value: 'C-', label: 'C- Chatham' },
  { value: 'B-', label: 'B- Brewster' },
  { value: 'D-', label: 'D- Dennis' },
  { value: 'E-', label: 'E- Eastham' },
  { value: 'H-', label: 'H- Harwich' },
  { value: 'N-', label: 'N- Natick' },
  { value: 'O-', label: 'O- Orleans' },
  { value: 'P-', label: 'P- Provincetown' },
  { value: 'T-', label: 'T- Truro' },
  { value: 'W-', label: 'W- Wellfleet' },
  { value: 'Y-', label: 'Y- Yarmouth' },
];

// The services checkboxes on ESE's New Project Form (ese-llc.com/newproject).
export const projectServices = [
  'Drone',
  'LiDAR',
  'Staking / Bounding',
  'Existing Conditions / Topography',
  'Site Plan - Addition',
  'Site Plan - Septic',
  'Site Plan - Sewer',
  'Site Plan - Other',
  'Permitting - Conservation',
  'Permitting - Zoning',
  'Permitting - Health',
  'Permitting - Planning',
  'Permitting - Historic / HBDC',
  'Original / Retracement Survey',
  'Division / Subdivision',
  'Chapter 91',
  'Construction Layout',
  'As-Built and Compliance Documentation',
  'Other',
] as const;
