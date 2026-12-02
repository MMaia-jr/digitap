// SPDX-License-Identifier: AGPL-3.0-only
// Explicit, sanitized observations. No authority is granted by this ledger.
const categories = ['strategic_decision', 'security_authorization', 'tool_authentication', 'technical_manual', 'agent_error_correction', 'operational_unblock', 'insufficient_information', 'inadequate_procedure'];
const outcomes = ['requested', 'granted', 'denied', 'cancelled'];
const label = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const counts = () => Object.fromEntries(outcomes.map(key => [key, 0]));
export function summarizeHumanEvents(ledger, mission) {
  if (ledger == null) return null;
  if (ledger.version !== 1 || ledger.mission !== mission || !Array.isArray(ledger.events) || Object.keys(ledger).some(k => !['version', 'mission', 'events'].includes(k))) throw new Error('invalid human ledger scope/schema');
  const rows = new Map(), identities = new Map(), byCategory = {};
  let duplicates = 0;
  for (const e of ledger.events) {
    if (!e || Object.keys(e).some(k => !['id', 'category', 'outcome', 'at', 'evidence'].includes(k)) || !label(e.id) || !categories.includes(e.category) || !outcomes.includes(e.outcome) || typeof e.at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(e.at) || !Number.isFinite(Date.parse(e.at)) || typeof e.evidence !== 'string' || !/^(?:operations|sitrep)\/[a-zA-Z0-9_./-]+$/.test(e.evidence) || e.evidence.split('/').some(p => p === '..' || p === '.' || !p)) throw new Error('invalid sanitized human event');
    if (identities.has(e.id) && identities.get(e.id) !== e.category) throw new Error('human event identity conflict');
    identities.set(e.id, e.category);
    const key = `${e.id}:${e.outcome}`;
    const record = JSON.stringify([e.id, e.category, e.outcome, e.at, e.evidence]);
    if (rows.has(key)) {
      if (rows.get(key) !== record) throw new Error('human event replay conflict');
      duplicates++;
      continue;
    }
    rows.set(key, record);
    byCategory[e.category] ??= counts();
    byCategory[e.category][e.outcome]++;
  }
  const total = rows.size ? counts() : null;
  for (const c of Object.values(byCategory)) for (const outcome of outcomes) total[outcome] += c[outcome];
  return {version: 1, mission, coverage: 'recorded_events_only', origin: 'explicit_agent_observation_not_automatic_audit', unit: 'observed_interaction_states', uniqueInteractions: rows.size ? identities.size : null, counts: total, categories: byCategory, duplicates, seconds: null, limitations: 'Unknown omissions and human duration. Requests never imply grants. Zero means no such outcome among recorded events only; categories may overlap causally and must not be added as unique people.'};
}
