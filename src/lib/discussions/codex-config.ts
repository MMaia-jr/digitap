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
