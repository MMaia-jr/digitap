/** One bounded, in-memory queue per tick. Retries send only telemetry. */
export function observationReporter(send, attempt, canSend) {
  const sources = new Map();
  return (phase, source) => {
    if (!canSend(source)) return;
    let state = sources.get(source);
    if (!state) {
      state = { sequence: 0, pending: [] };
      sources.set(source, state);
      if (phase !== 'RECEIVED')
        state.pending.push(Object.freeze({ attempt, sequence: ++state.sequence, phase: 'RECEIVED' }));
    }
    if (state.sequence < 64)
      state.pending.push(Object.freeze({ attempt, sequence: ++state.sequence, phase }));
    // Bound synchronous transport calls even when recovering a backlog.
    for (let tries = 0; tries < 2 && state.pending.length && canSend(source); tries++) {
      try {
        if (send(state.pending[0], source)?.status === 'REPORTED') state.pending.shift();
      } catch { /* Keep the exact unacknowledged event. */ }
    }
  };
}
