import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ user: vi.fn(), scope: vi.fn(), activity: vi.fn(), read: vi.fn(), decision: vi.fn(), enabled: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/queries/profiles.server', () => ({ profileUser: mocks.user }));
vi.mock('../../src/lib/discussions/coop-browser-admission.server', () => ({ activityResumeScope: mocks.scope }));
vi.mock('../../src/lib/discussions/service.server', () => ({
  discussionEnabled: mocks.enabled, createProjectDiscussion: () => ({ read: mocks.read,
    latestOwnActivityDecision: mocks.decision }),
}));
vi.mock('../../src/lib/activities/service.server', () => ({ activities: { get: mocks.activity } }));
import { GET } from '../../src/app/api/cuidar-de-nos/fio/route';

const scope = { ownerId: 'a1100000-0000-4000-8000-000000000001',
  projectId: 'a1100000-0000-4000-8000-000000000002',
  groupId: 'a1100000-0000-4000-8000-000000000003',
  activityId: 'a1100000-0000-4000-8000-000000000004' };

beforeEach(() => {
  vi.stubEnv('VERCEL_PROJECT_ID', 'prj_4VYoWBzr1DrF52gD67qTxzL1Lcma');
  vi.stubEnv('APP_ORIGIN', 'https://beta-homolog.digitap.com.br');
  vi.stubEnv('DIGITAP_BETA_PERIMETER', 'closed');
  vi.clearAllMocks(); mocks.user.mockResolvedValue({ id: scope.ownerId, email_confirmed_at: '2026-12-29T00:00:00Z' });
  mocks.scope.mockReturnValue(scope); mocks.enabled.mockReturnValue(true);
  mocks.activity.mockResolvedValue({ id: scope.activityId, projeto_id: scope.projectId,
    titulo: 'Desenvolvimento', estado_editorial: 'publicada', versao_submetida: 2 });
  mocks.read.mockResolvedValue({ entries: [{ id: 'a1100000-0000-4000-8000-000000000005', ordem: '10',
    tipo: 'comentario', texto: 'Trabalho confirmado.', autor: 'Participante', criado_em: '2026-12-29T12:00:00Z',
    atividade_id: scope.activityId }], older: null });
  mocks.decision.mockResolvedValue(null);
});
afterEach(() => vi.unstubAllEnvs());

it('lê apenas o fio estruturado autorizado e preserva origem individual', async () => {
  const response = await GET();
  expect(response.status).toBe(200);
  expect(mocks.activity).toHaveBeenCalledExactlyOnceWith(scope.activityId);
  expect(mocks.read).toHaveBeenCalledExactlyOnceWith(scope.projectId, undefined, undefined, scope.activityId);
  expect(mocks.decision).toHaveBeenCalledExactlyOnceWith(scope.projectId, scope.activityId);
  expect(await response.json()).toMatchObject({ activity: { id: scope.activityId },
    entries: [{ id: 'a1100000-0000-4000-8000-000000000005', author: 'Participante' }] });
  expect(response.headers.get('cache-control')).toContain('no-store');
});

it('expõe somente a última decisão própria vinculada por identificador à atividade', async () => {
  mocks.decision.mockResolvedValueOnce({ id: 'a1100000-0000-4000-8000-000000000006', ordem: '9',
    tipo: 'decisao', texto: 'Continuar o trabalho.', autor: 'Titular',
    criado_em: '2026-12-29T11:00:00Z', atividade_id: scope.activityId });
  const response = await GET();
  expect(response.status).toBe(200);
  expect((await response.json()).decision).toMatchObject({ id: 'a1100000-0000-4000-8000-000000000006',
    order: '9', activityId: scope.activityId, author: 'Titular' });
});

it('recusa identidade, vínculo ou projeto divergente antes de mostrar conversa', async () => {
  mocks.user.mockResolvedValueOnce(null);
  expect((await GET()).status).toBe(401);
  mocks.user.mockResolvedValueOnce({ id: 'a1100000-0000-4000-8000-000000000009', email_confirmed_at: 'confirmed' });
  expect((await GET()).status).toBe(404);
  mocks.activity.mockResolvedValueOnce({ id: scope.activityId, projeto_id: 'a1100000-0000-4000-8000-000000000009' });
  expect((await GET()).status).toBe(404);
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.decision).not.toHaveBeenCalled();
});

it('não disponibiliza o fio privado fora do projeto Beta autorizado', async () => {
  vi.stubEnv('VERCEL_PROJECT_ID', 'prj_outro');
  expect((await GET()).status).toBe(404);
  expect(mocks.activity).not.toHaveBeenCalled();
  expect(mocks.read).not.toHaveBeenCalled();
});
