/** Deployment configuration only; the application gate complements native Auth signup policy. */
export function controlledAccess() {
  return process.env.DIGITAP_ACCESS_MODE === 'invite-only'
    || process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') === 'https://looaneeqzxikneophzlv.supabase.co'
    || process.env.VERCEL_PROJECT_ID === 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma';
}
