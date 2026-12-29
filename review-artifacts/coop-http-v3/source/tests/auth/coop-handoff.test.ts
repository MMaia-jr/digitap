import { expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { bindMuseReview, isAuthorizedLocalMuseRegrant, type AuthorizedReview } from '../../src/lib/discussions/coop-handoff.server';
import { admitCooperation } from '../../src/lib/discussions/coop-admission.server';

vi.mock('server-only', () => ({}));

const ids = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  '66666666-6666-4666-8666-666666666666',
  '77777777-7777-4777-8777-777777777777',
  '88888888-8888-4888-8888-888888888888',
  '99999999-9999-4999-8999-999999999999',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
] as const;
const review: AuthorizedReview = {
  codexMandateId: ids[0],
  groupId: ids[1],
  requestId: ids[2],
  codexContributionId: ids[3],
  museBindingId: ids[4],
  museMandateId: ids[5],
  credentialDigest: 'a'.repeat(64),
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  museRegrant: false,
};
const regrantReview: AuthorizedReview = {
  ...review, requestId: undefined, requestOperationId: ids[2], museRegrant: true,
};

it('registra reemissão Muse explicitamente e mantém a guarda da revogação no banco', async () => {
  const query = vi.fn().mockResolvedValue({ rowCount: 1, rows: [] });
  await bindMuseReview({ query } as unknown as Sql, { ...review, museRegrant: true });
  expect(query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('reemissao_muse'), [
    ids[5], review.credentialDigest, review.expiresAt, ids[4], ids[3], ids[1], ids[0], ids[2], true,
  ]);
  expect(query.mock.calls[0][0]).toContain('v.revogado_em is not null');
});

it('preserva emissão normal sem depender do DDL de readmissão', async () => {
  const query = vi.fn().mockResolvedValue({ rowCount: 1, rows: [] });
    await bindMuseReview({ query } as unknown as Sql, review);
  expect(query.mock.calls[0][0]).not.toContain('reemissao_muse');
  expect(query.mock.calls[0][0]).toContain('v.revogado_em is null');
  expect(query.mock.calls[0][0]).toContain('for share of v,m');
  expect(query.mock.calls[0][1]).toEqual([
    ids[5], review.credentialDigest, review.expiresAt, ids[4], ids[3], ids[1], ids[0], ids[2],
  ]);
});

it('admite o Codex e deixa a readmissão Muse para a autorização de revisão explícita', async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rowCount: 1, rows: [] })
    .mockResolvedValueOnce({ rowCount: 0, rows: [] })
    .mockResolvedValueOnce({ rowCount: 1, rows: [] });
  await admitCooperation({ query } as unknown as Sql, {
    ownerId: ids[6], projectId: ids[7], groupId: ids[1], codexBindingId: ids[8], museBindingId: ids[4],
    startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString(),
    slots: [
      { requestOperationId: ids[2], codexMandateId: ids[0], codexDigest: 'a'.repeat(64), codexContributionId: ids[3],
        museMandateId: ids[5], museDigest: 'b'.repeat(64) },
      { requestOperationId: ids[6], codexMandateId: ids[9], codexDigest: 'c'.repeat(64), codexContributionId: ids[7],
        museMandateId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', museDigest: 'd'.repeat(64) },
    ],
  }, ids[2], ids[2]);
  expect(query).toHaveBeenCalledTimes(3);
  expect(query.mock.calls[2][0]).toContain("m.id=$5 and m.agente='Muse/TxAI'");
  expect(query.mock.calls[2][0]).toContain('c.pedido_id=$11');
  expect(query.mock.calls[2][0]).not.toContain('museRegrant');
  expect(query.mock.calls[2][1]).toEqual([
    ids[0], 'a'.repeat(64), expect.any(String), ids[8], ids[4], ids[2], ids[1], ids[7], ids[6], false, ids[2],
  ]);
  expect(query.mock.calls[2][0]).toContain('(m.revogado_em is null or $10::boolean)');
});

it('só permite admitir vínculo Muse revogado com a revisão local que corresponde ao slot', async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rowCount: 1, rows: [] })
    .mockResolvedValueOnce({ rowCount: 0, rows: [] })
    .mockResolvedValueOnce({ rowCount: 1, rows: [] });
  const window = {
    ownerId: ids[6], projectId: ids[7], groupId: ids[1], codexBindingId: ids[8], museBindingId: ids[4],
    startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString(),
    slots: [
      { requestOperationId: ids[2], codexMandateId: ids[0], codexDigest: 'a'.repeat(64), codexContributionId: ids[3],
        museMandateId: ids[5], museDigest: 'b'.repeat(64) },
      { requestOperationId: ids[7], codexMandateId: ids[9], codexDigest: 'c'.repeat(64), codexContributionId: ids[8],
        museMandateId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', museDigest: 'd'.repeat(64) },
    ],
  };
  await admitCooperation({ query } as unknown as Sql, window, ids[2], ids[2], [{ ...regrantReview, credentialDigest: 'b'.repeat(64) }]);
  expect(query.mock.calls[2][1]).toEqual([
    ids[0], 'a'.repeat(64), expect.any(String), ids[8], ids[4], ids[2], ids[1], ids[7], ids[6], true, ids[2],
  ]);
});

it('recusa repetir uma solicitação admitida com outra chave idempotente', async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ id: ids[0], solicitacao_id: ids[2], pedido_id: ids[3] }] });
  const window = {
    ownerId: ids[6], projectId: ids[7], groupId: ids[1], codexBindingId: ids[8], museBindingId: ids[4],
    startsAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString(),
    slots: [
      { requestOperationId: ids[3], codexMandateId: ids[0], codexDigest: 'a'.repeat(64), codexContributionId: ids[5],
        museMandateId: ids[9], museDigest: 'b'.repeat(64) },
      { requestOperationId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', codexMandateId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        codexDigest: 'c'.repeat(64), codexContributionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        museMandateId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', museDigest: 'd'.repeat(64) },
    ],
  };
  await expect(admitCooperation({ query } as unknown as Sql, window, ids[2], ids[4]))
    .rejects.toMatchObject({ status: 409 });
  expect(query).toHaveBeenCalledTimes(2);
});

it('seleciona a via de readmissão somente por mandato, contribuição-fonte e validade', () => {
  expect(isAuthorizedLocalMuseRegrant([regrantReview], ids[5], ids[3])).toBe(true);
  expect(isAuthorizedLocalMuseRegrant([regrantReview], ids[5], ids[2])).toBe(false);
  expect(isAuthorizedLocalMuseRegrant([regrantReview], ids[4], ids[3])).toBe(false);
  expect(isAuthorizedLocalMuseRegrant([{ ...regrantReview, expiresAt: new Date(Date.now() - 1).toISOString() }], ids[5], ids[3])).toBe(false);
});

it('interrompe o encadeamento quando o mandato Muse não é emitido', async () => {
  const query = vi.fn().mockResolvedValue({ rowCount: 0, rows: [] });
  await expect(bindMuseReview({ query } as unknown as Sql, { ...review, museRegrant: true }))
    .rejects.toThrow('MUSE_REVIEW_NOT_ADMITTED');
});
