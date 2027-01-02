export function journalResultSource(result, journal, observationSource = null) {
  if (result.status !== 'RESULT_RECORDED') return result;
  const journalValidated = journal?.dailyDispatch?.active?.source ??
    Object.keys(journal?.nativeCooperation ?? {}).find(source =>
      journal.nativeCooperation[source]?.claims?.contributor) ??
    null;
  if (result.source && journalValidated && result.source !== journalValidated) {
    throw Error('SOURCE_DIVERGENCE');
  }
  const journalSource = result.source ?? journalValidated ?? observationSource;
  return { ...result, source: journalSource };
}