// Narrow discovery before persisting a selection. The tick still verifies
// receipt, version, content hash, economic authority and isolation separately.
export function authorizedSource(config, daily, auth, now = Date.now()) {
  if (config.executorKind !== 'Hermes') return config.allowedSourceId;
  const id = auth?.requestId;
  if (auth?.kind !== 'hermes-executor' || auth.version !== 1 ||
      typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ||
      !Number.isSafeInteger(auth.requestVersion) || auth.requestVersion < 1 ||
      !/^[0-9a-f]{64}$/.test(auth.requestTextSha256 ?? '') ||
      ['mandateId','participantId','activityId','groupId','projectId','agent','purpose','commit']
        .some(k => !daily[k] || daily[k] !== auth[k]) ||
      !(now < Date.parse(auth.expiresAt) && Date.parse(auth.expiresAt) <= Date.parse(daily.expiresAt)) ||
      [daily.expectedSourceId, config.allowedSourceId].some(x => x !== undefined && x !== id))
    throw Error('HERMES_DISCOVERY_SCOPE');
  return id;
}
