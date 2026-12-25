import 'server-only';

export function privateCommunityEnabled() {
 return process.env.DIGITAP_PRIVATE_COMMUNITY==='enabled'
  &&process.env.DIGITAP_BETA_PERIMETER==='closed'
  &&process.env.DIGITAP_ACCESS_MODE==='invite-only';
}
