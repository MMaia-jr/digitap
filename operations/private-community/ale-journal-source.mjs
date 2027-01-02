export function journalResultSource(result, journal, _observationSource = null) {
  if (result.status !== 'RESULT_RECORDED') return result;
  if (!result.source) return result;
  const completed = journal?.dailyDispatch?.completed?.[result.source];
  if (completed && result.contribution && completed !== result.contribution) {
    throw Error('SOURCE_DIVERGENCE');
  }
  return result;
}
