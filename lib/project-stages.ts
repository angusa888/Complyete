// ESE's work stages, from the Setup sheet in Thadd's project tracker.
// Listed in the order a job usually moves through them. Only the
// Complete project action can set Completed, because it checks the paperwork first.
export const projectStages = [
  'Estimating',
  'Proposal Sent',
  'Not Returned',
  'Waiting',
  'Field',
  'Computations',
  'Drafting',
  'Design',
  'Permitting',
  'Construction LO',
  'Inactive',
  'Completed',
] as const;

export type ProjectStage = (typeof projectStages)[number];
