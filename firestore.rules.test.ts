/**
 * Security Rule Verification Scenarios ("Dirty Dozen") for Citizen Services RBAC.
 * Run against Firebase Local Emulator if @firebase/rules-unit-testing is installed.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Identity spoofing applicantUid on create', expected: 'PERMISSION_DENIED' },
  { name: 'Pre-approved status injection on create', expected: 'PERMISSION_DENIED' },
  { name: 'Self-awarded contributionPointsAwarded on create', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow ghost field isVerified on create', expected: 'PERMISSION_DENIED' },
  { name: 'Citizen self-elevating to /wardOfficers/{uid}', expected: 'PERMISSION_DENIED' },
  { name: 'Citizen mutating contributionPoints directly', expected: 'PERMISSION_DENIED' },
  { name: 'State shortcutting submitted -> approved by citizen', expected: 'PERMISSION_DENIED' },
  { name: 'Terminal state mutation approved -> rejected by officer', expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed admin email with email_verified=false', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid / oversized document ID poisoning', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized notes (>1000 chars) or uploadedDocuments (>10)', expected: 'PERMISSION_DENIED' },
  { name: 'Unscoped blanket list query by non-officer citizen', expected: 'PERMISSION_DENIED' },
] as const;
