import { expect, it, vi } from 'vitest';
import type { Sql } from '../../src/lib/database.server';
import { createCodexGroupOperation } from '../../src/lib/discussions/codex.server';

vi.mock('server-only', () => ({}));
vi.mock('../../src/lib/database.server', () => ({ withTransaction: vi.fn() }));

const id = '11111111-1111-4111-8111-111111111111';
const token = 'a'.repeat(64);
const request = { id, text: 'Melhorar o fluxo.', version: 1, activityId: null };

function fixture(...rows: object[][]) {
  const query = vi.fn();
  for (const result of rows) query.mockResolvedValueOnce({ rows: result });
  const operation = createCodexGroupOperation(run => run({ query } as Sql));
  return { operation, query };
}
const mandate = { id, group_id: id, project_id: id, request_id: id, activity_id: null,
  read: true, expires: new Date(Date.now() + 60_000) };

it('nega credencial ausente e operação reservada antes do banco', async () => {
  const { operation, query } = fixture();
  await expect(operation(null, { action: 'read' })).rejects.toMatchObject({ status: 401 });
  await expect(operation('Bearer ' + token, { action: 'admit' })).rejects.toMatchObject({ status: 422 });
  expect(query).not.toHaveBeenCalled();
});

it('nega identidade inválida ou revogada sem consultar o conteúdo', async () => {
  const { operation, query } = fixture([]);
  await expect(operation('Bearer ' + token, { action: 'read' })).rejects.toMatchObject({ status: 404 });
  expect(query).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('for update of m'), [expect.stringMatching(/^[a-f0-9]{64}$/)]);
  expect(query.mock.calls[0][1][0]).not.toBe(token);
});

it('devolve apenas a mensagem selecionada e registra a leitura no mandato', async () => {
  const { operation, query } = fixture([mandate], [request], []);
  expect(await operation('Bearer ' + token, { action: 'read' })).toEqual({
    request, mandateId: id, projectId: id, groupId: id, activityId: null,
  });
  expect(query.mock.calls[1][1]).toEqual([id, id]);
  expect(query.mock.calls[2][0]).toContain('lido_em');
});

const publish = { action: 'contribute', request: { id, version: 1 }, text: 'Alteração verificada.', commit: 'c'.repeat(40) };
const confirm = { ...publish, action: 'confirm' };

it('confirma o efeito exato por leitura, sem inserir, marcar leitura ou emitir recibo novo', async () => {
  const prior = { id, text: publish.text, commit: publish.commit };
  const { operation, query } = fixture([mandate], [prior], [mandate], [prior]);
  expect(await operation('Bearer ' + token, confirm)).toEqual({ status: 'CONFIRMADA', entryId: id });
  expect(await operation('Bearer ' + token, confirm)).toEqual({ status: 'CONFIRMADA', entryId: id });
  expect(query.mock.calls.map(([sql]) => sql)).toEqual([
    expect.stringContaining('for update of m'), expect.stringContaining('where mandato_codex_id=$1'),
    expect.stringContaining('for update of m'), expect.stringContaining('where mandato_codex_id=$1'),
  ]);
});

it('classifica ausência e divergência apenas dentro do mandato autorizado', async () => {
  const { operation, query } = fixture([mandate], [], [mandate], [{ id, text: 'Outro texto', commit: publish.commit }]);
  expect(await operation('Bearer ' + token, confirm)).toEqual({ status: 'AUSENTE' });
  expect(await operation('Bearer ' + token, confirm)).toEqual({ status: 'DIVERGENTE' });
  expect(query.mock.calls.some(([sql]) => /^\s*(insert|update|delete)\b/i.test(sql))).toBe(false);
});

it('nega escopo alheio, revogação e expiração antes da consulta de confirmação', async () => {
  const outside = fixture([mandate]);
  await expect(outside.operation('Bearer ' + token, { ...confirm, request: {id:'22222222-2222-4222-8222-222222222222',version:1} })).rejects.toMatchObject({status:404});
  expect(outside.query).toHaveBeenCalledTimes(1);
  const revoked = fixture([]);
  await expect(revoked.operation('Bearer ' + token, confirm)).rejects.toMatchObject({status:404});
  expect(revoked.query).toHaveBeenCalledTimes(1);
  const expired = fixture([{...mandate,expires:new Date(0)}]);
  await expect(expired.operation('Bearer ' + token, confirm)).rejects.toMatchObject({status:404});
  expect(expired.query).toHaveBeenCalledTimes(1);
});

it('classifica falha de leitura autorizada como indeterminada sem reenvio', async () => {
  const query = vi.fn().mockResolvedValueOnce({rows:[mandate]}).mockRejectedValueOnce(new Error('read failed'));
  const operation = createCodexGroupOperation(run => run({query} as Sql));
  expect(await operation('Bearer ' + token, confirm)).toEqual({status:'INDETERMINADA'});
  expect(query).toHaveBeenCalledTimes(2);
});

it('recusa contribuição sem leitura registrada ou com versão divergente', async () => {
  const { operation, query } = fixture([{ ...mandate, read: false }], [mandate]);
  await expect(operation('Bearer ' + token, publish)).rejects.toMatchObject({ status: 409 });
  await expect(operation('Bearer ' + token, { ...publish, request: { id, version: 2 } })).rejects.toMatchObject({ status: 422 });
  expect(query).toHaveBeenCalledTimes(1);
});

it('recupera uma contribuição já gravada sem duplicar e recusa trocar seu conteúdo', async () => {
  const prior = { id, text: publish.text, commit: publish.commit };
  const { operation, query } = fixture([mandate], [prior], [mandate], [prior]);
  expect(await operation('Bearer ' + token, publish)).toEqual({ entryId: id, repeated: true });
  await expect(operation('Bearer ' + token, { ...publish, text: 'Mudança' })).rejects.toMatchObject({ status: 409 });
  expect(query.mock.calls.some(([sql]) => sql.includes('insert into'))).toBe(false);
});

it('grava a contribuição na conversa nativa com mandato e evidência', async () => {
  const { operation, query } = fixture([mandate], [], [{ id }]);
  expect(await operation('Bearer ' + token, publish)).toEqual({ entryId: id, repeated: false });
  expect(query.mock.calls[2][0]).toContain('insert into public.comentarios_grupo_privado');
  expect(query.mock.calls[2][1]).toEqual([id, id, publish.text, publish.commit, null]);
});

it('preserva a atividade da solicitação na contribuição do agente', async () => {
  const activityId='22222222-2222-4222-8222-222222222222';
  const { operation, query } = fixture([{...mandate,activity_id:activityId}], [], [{id}]);
  expect(await operation('Bearer ' + token, publish)).toEqual({entryId:id,repeated:false});
  expect(query.mock.calls[2][0]).toContain('atividade_id');
  expect(query.mock.calls[2][1]).toEqual([id,id,publish.text,publish.commit,activityId]);
});

it('nega mandato vencido antes de ler conteúdo ou recuperar recibo', async () => {
  const { operation, query } = fixture([{ ...mandate, expires: new Date(0) }]);
  await expect(operation('Bearer ' + token, publish)).rejects.toMatchObject({ status: 404 });
  expect(query).toHaveBeenCalledTimes(1);
});

it('vincula a reemissão Muse à mesma solicitação da concessão revogada', async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{
      ...mandate, agent_name: 'Muse/TxAI', issuer: 'issuer', subject: 'subject', memory_only: false,
    }] })
    .mockResolvedValueOnce({ rows: [request] })
    .mockResolvedValueOnce({ rows: [] });
  const transaction = <T>(work: (db: Sql) => Promise<T>): Promise<T> => work({ query } as unknown as Sql);
  const operation = createCodexGroupOperation(transaction, {
    cooperation: true, requireClientBinding: true, allowMuseRegrant: true,
  });
  await operation('Bearer ' + token, { action: 'read' });
  expect(query.mock.calls[0][0]).toContain("set_config('digitap.coop.digest'");
  expect(query.mock.calls[1][0]).toContain('prior.solicitacao_id=m.solicitacao_id');
});

it('não aceita uma solicitação de outro mandato', async () => {
  const { operation, query } = fixture([mandate]);
  const outOfScope = { ...publish, request: { id: '22222222-2222-4222-8222-222222222222', version: 1 } };
  await expect(operation('Bearer ' + token, outOfScope)).rejects.toMatchObject({ status: 409 });
  expect(query).toHaveBeenCalledTimes(1);
});

it('DD01 Beta classifica recusas sem revelar dados de transação', async () => {
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const other = '22222222-2222-4222-8222-222222222222';
  const task = { id, group_id: id, activity_id: id, purpose: 'cooperar', agent: 'Hermes' };
  const scope = { sourceId: id, groupId: id, activityId: id, expectedMandate: id };
  for (const action of ['confirm', 'contribute']) {
    for (const reason of ['scope','group','activity','mandate','invisible-source','multiple',
      'request','target','own','parent','read','insert','success']) {
      if (action === 'confirm' && reason === 'insert') continue;
      log.mockClear();
      const selected = { ...task, group_id: reason === 'group' ? other : id,
        activity_id: reason === 'activity' ? other : id, id: reason === 'mandate' ? other : id };
      const target = { owner: reason === 'own' ? id : other, parent: reason === 'parent' ? other : null };
      const query = vi.fn();
      for (const rows of [[], reason === 'scope' ? [] : [selected],
        reason === 'invisible-source' ? [] : reason === 'multiple' ? [{ id }, { id }] : [{ id }],
        reason === 'target' ? [] : [target], reason === 'read' ? [] : [{}], [], [],
        reason === 'insert' ? [] : [{ id: other }]]) {
        query.mockResolvedValueOnce({ rows, rowCount: rows.length });
      }
      const run = createCodexGroupOperation(fn => fn({ query } as Sql),
        { cooperation: true, requireClientBinding: true, dailyActivity: true });
      const pending = run('Bearer ' + token, { action, id: reason === 'request' ? other : id,
        text: 'privado', commit: 'b'.repeat(40) }, 'operation', scope);
      if (reason === 'success') {
        await expect(pending).resolves.toMatchObject(action === 'confirm' ? { status: 'AUSENTE' } : { entryId: other });
      } else {
        await expect(pending).rejects.toMatchObject(reason === 'read' ? { status: 409 } :
          { status: 404, message: 'Solicitação indisponível.' });
      }
      expect(log.mock.calls).toEqual(['read','success'].includes(reason) ? [] : [['DD01_DAILY_DENIED', reason]]);
    }
  }
});

it('DD01 responder confirma sem inserir e recusa ID divergente antes da escrita', async () => {
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const other = '22222222-2222-4222-8222-222222222222';
  const scope = { sourceId: id, groupId: id, activityId: id, expectedMandate: id };
  for (const action of ['confirm', 'contribute']) {
    for (const requestId of [id, other]) {
      const query = vi.fn();
      for (const rows of [[], [{ id, group_id:id, activity_id:id, purpose:'responder' }],
        [{ id }], [{}], [], [], [{ id:other }]]) query.mockResolvedValueOnce({ rows, rowCount:rows.length });
      const run = createCodexGroupOperation(fn => fn({ query } as Sql),
        { cooperation:true, requireClientBinding:true, dailyActivity:true });
      warning.mockClear();
      const result = run('Bearer '+token,{ action, id:requestId, text:'sintético', commit:'b'.repeat(40) },'operation',scope);
      if (requestId !== id) {
        await expect(result).rejects.toMatchObject({ status:404 });
        expect(warning.mock.calls).toEqual([['DD01_DAILY_DENIED','request']]);
      } else if (action === 'confirm') {
        await expect(result).resolves.toMatchObject({ status:'AUSENTE' });
      } else {
        await expect(result).resolves.toMatchObject({ entryId:other });
      }
      expect(query.mock.calls.some(([sql]) => sql.includes('insert into public.comentarios_grupo_privado')))
        .toBe(action === 'contribute' && requestId === id);
    }
  }
});
