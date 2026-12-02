import 'server-only';
import {FlowError} from '../auth/flow.server';

// Translate only after run has attempted to record an uncertain admission.
// Preserve domain errors (including identity/fields) before provider codes.
export function interpretationFailure(error: unknown): FlowError {
  if (error instanceof FlowError) return error;
  if (error && typeof error === 'object' && 'code' in error && error.code === 'BUDGET') {
    return new FlowError(402, 'Orçamento indisponível. Continue manualmente.');
  }
  return new FlowError(503, 'Interpretação indisponível; a autorização não será reutilizada. Continue manualmente.');
}
