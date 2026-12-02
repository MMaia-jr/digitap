import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  profileUser: vi.fn(), ownedProfile: vi.fn(), withTransaction: vi.fn(),
  query: vi.fn(), revalidatePath: vi.fn(),
}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ profileUser: mocks.profileUser, ownedProfile: mocks.ownedProfile }));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: mocks.withTransaction }));
vi.mock('next/navigation', () => ({ redirect: (path: string) => { throw new Error('redirect:' + path); } }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidatePath }));

import { savePublicChannel } from '../../src/app/dashboard/actions';

const subjectId = 'd0200000-0000-4000-8000-000000000002';
const organizationId = 'd0500000-0000-4000-8000-000000000001';
const authUserId = 'a0200000-0000-4000-8000-000000000002';

function input(url: string) {
  const form = new FormData();
  form.set('sujeito_id', subjectId);
  form.set('canal_publico', url);
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.profileUser.mockResolvedValue({ id: authUserId, email_confirmed_at: '2026-11-26T12:00:00.000Z' });
  mocks.ownedProfile.mockResolvedValue({ id: subjectId, tipo: 'organizacao', organizacao_legada_id: organizationId, conta_id: 'account-id' });
  mocks.query.mockResolvedValue({ rows: [{ id: organizationId }] });
  mocks.withTransaction.mockImplementation((operation) => operation({ query: mocks.query }));
});
afterEach(() => vi.clearAllMocks());

it('grava somente após confirmar identidade e vínculo titular com escopo de edição', async () => {
  await expect(savePublicChannel(input('https://example.com/perfil'))).rejects.toThrow(`redirect:/dashboard?salvo=canal`);
  expect(mocks.ownedProfile).toHaveBeenCalledWith(expect.anything(), authUserId, subjectId, true);
  expect(mocks.query).toHaveBeenCalledWith(expect.stringContaining('update public.organizacoes set canal_publico=$2'), [organizationId, 'https://example.com/perfil']);
  expect(mocks.revalidatePath).toHaveBeenCalledWith('/perfil/' + subjectId);
});

it('remove o canal ao salvar o campo vazio', async () => {
  await expect(savePublicChannel(input('   '))).rejects.toThrow('redirect:/dashboard?salvo=canal');
  expect(mocks.query).toHaveBeenCalledWith(expect.stringContaining('update public.organizacoes set canal_publico=$2'), [organizationId, null]);
});

it('recusa protocolo ativo ou destino com credenciais antes de acessar o banco', async () => {
  await expect(savePublicChannel(input('javascript:alert(1)'))).rejects.toThrow('redirect:/dashboard?erro=canal-invalido');
  await expect(savePublicChannel(input('https://name:secret@example.com'))).rejects.toThrow('redirect:/dashboard?erro=canal-invalido');
  expect(mocks.withTransaction).not.toHaveBeenCalled();
});

it('recusa identidade sem sessão confirmada e nunca grava', async () => {
  mocks.profileUser.mockResolvedValue(null);
  await expect(savePublicChannel(input('https://example.com'))).rejects.toThrow('redirect:/dashboard?erro=canal');
  expect(mocks.query).not.toHaveBeenCalled();
});

it('não permite a um vínculo inexistente ou coletivo escrever no campo institucional', async () => {
  mocks.ownedProfile.mockResolvedValue(null);
  await expect(savePublicChannel(input('https://example.com'))).rejects.toThrow('redirect:/dashboard?erro=canal');
  expect(mocks.query).not.toHaveBeenCalled();
  mocks.ownedProfile.mockResolvedValue({ id: subjectId, tipo: 'coletivo_informal', organizacao_legada_id: null, conta_id: 'account-id' });
  await expect(savePublicChannel(input('https://example.com'))).rejects.toThrow('redirect:/dashboard?erro=canal');
  expect(mocks.query).not.toHaveBeenCalled();
});

it('retoma a presença escolhida depois de salvar um canal em conta com vários vínculos', async () => {
  const form = input('https://example.com/atelier');
  form.set('contexto', 'presenca');
  await expect(savePublicChannel(form)).rejects.toThrow('redirect:/meu-espaco/presencas/' + subjectId + '?salvo=canal');
});
