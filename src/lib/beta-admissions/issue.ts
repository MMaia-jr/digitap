export type AdmissionStatus = 'reserved' | 'sending' | 'provider_accepted' | 'uncertain' | 'active' | 'revoked';
export type Invitation = { id: string; email: string; userId: string | null; status: AdmissionStatus };
type Issue = { id: string; email: string; actor: string };

export class BetaAdmissionError extends Error {
  constructor(readonly status: 400 | 403 | 404 | 409 | 422 | 503, message: string) {
    super(message);
  }
}

type DispatchResult = 'provider_accepted' | 'uncertain';

export interface AdmissionStore {
  reserve(id: string, email: string, actor: string): Promise<{ entry: Invitation; created: boolean }>;
  dispatch(id: string, userId: string, send: () => Promise<DispatchResult>): Promise<Invitation | null>;
  current(id: string): Promise<Invitation>;
  advance(id: string, expected: AdmissionStatus, state: AdmissionStatus, userId?: string): Promise<Invitation | null>;
}
export interface InvitationProvider {
  register(email: string, generation: string): Promise<{userId: string}>;
  verify(email: string, expectedUserId: string, generation: string): Promise<void>;
  send(email: string, expectedUserId: string, generation: string): Promise<{userId: string}>;
}
export const betaUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function issueBetaInvitation(input: Issue, store: AdmissionStore, provider: InvitationProvider) {
  const email = input.email.trim().toLowerCase();
  if (!betaUuid.test(input.id) || !betaUuid.test(input.actor) ||
      email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BetaAdmissionError(422, 'E-mail ou identificação da operação inválidos.');
  }
  const { entry, created } = await store.reserve(input.id, email, input.actor);
  if (entry.email !== email) {
    throw new BetaAdmissionError(409, 'Esta operação já pertence a outro destinatário.');
  }
  if (!created) return entry;

  let userId: string;
  try {
    ({userId} = await provider.register(email, entry.id));
    if (!betaUuid.test(userId)) throw Error('Identidade do provedor indisponível');
  } catch {
    return await store.advance(entry.id, 'reserved', 'uncertain') ?? store.current(entry.id);
  }
  if (!await store.advance(entry.id, 'reserved', 'sending', userId)) return store.current(entry.id);
  try {
    await provider.verify(email, userId, entry.id);
  } catch {
    return await store.advance(entry.id, 'sending', 'uncertain') ?? store.current(entry.id);
  }
  return await store.dispatch(entry.id, userId, async () => {
    try {
      const result = await provider.send(email, userId, entry.id);
      return result.userId === userId ? 'provider_accepted' : 'uncertain';
    } catch {
      // SMTP may have accepted the invitation before a timeout or lost response.
      return 'uncertain';
    }
  }) ?? store.current(entry.id);
}
