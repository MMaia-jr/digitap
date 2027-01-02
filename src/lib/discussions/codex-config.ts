import { betaPreviewOriginMode } from '../supabase/config.server';

export const codexPilotPath = '/api/beta/codex';

export function codexPilotEnabled() {
  return process.env.APP_ORIGIN === betaPreviewOriginMode &&
    process.env.VERCEL_ENV === 'preview' &&
    process.env.DIGITAP_CODEX_GROUP_PILOT === 'enabled' &&
    process.env.DIGITAP_PRIVATE_COMMUNITY === 'enabled' &&
    process.env.DIGITAP_BETA_PROJECT_DISCUSSION === 'enabled' &&
    process.env.DIGITAP_BETA_PERIMETER === 'closed' &&
    process.env.DIGITAP_ACCESS_MODE === 'invite-only';
}

export function cooperationMcpEnabled() {
  return process.env.DIGITAP_AGENT_COOP_PILOT === 'enabled' && (codexPilotEnabled() ||
    (process.env.NODE_ENV === 'development' &&
      process.env.DIGITAP_CODEX_GROUP_PILOT === 'enabled' &&
      process.env.DIGITAP_PRIVATE_COMMUNITY === 'enabled' &&
      process.env.DIGITAP_BETA_PROJECT_DISCUSSION === 'enabled' &&
      process.env.DIGITAP_BETA_PERIMETER === 'closed' &&
      process.env.DIGITAP_ACCESS_MODE === 'invite-only') || closedBetaProductionEnabled());
}

/** The cooperative route may run in Production only on the closed Beta project and its canonical host. */
function closedBetaProductionEnabled() {
  const ownerId = process.env.DIGITAP_BETA_OWNER_ID ?? '';
  return process.env.NODE_ENV === 'production' && process.env.VERCEL === '1' &&
    process.env.VERCEL_ENV === 'production' &&
    process.env.VERCEL_PROJECT_ID === 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma' &&
    process.env.APP_ORIGIN === 'https://beta-homolog.digitap.com.br' &&
    process.env.DIGITAP_BETA_PERIMETER === 'closed' &&
    process.env.DIGITAP_ACCESS_MODE === 'invite-only' &&
    process.env.DIGITAP_BETA_ADMISSIONS === 'database' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ownerId) &&
    process.env.DIGITAP_PRIVATE_COMMUNITY === 'enabled' &&
    process.env.DIGITAP_BETA_PROJECT_DISCUSSION === 'enabled' &&
    process.env.DIGITAP_CODEX_GROUP_PILOT === 'enabled';
}


export const gptDailyMcpPath = '/api/beta/codex/gpt-daily';
export const gptDailyConsentPath = gptDailyMcpPath + '/consent';
export const gptDailyMetadataPath = '/.well-known/oauth-protected-resource' + gptDailyMcpPath;

export function gptDailyMcpEnabled() {
  const isolated = (process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'preview') ||
    (!process.env.VERCEL && process.env.NODE_ENV === 'development');
  return isolated && process.env.DIGITAP_GPT_DAILY_MCP === 'enabled' && cooperationMcpEnabled();
}
