import 'server-only';
import { createHash } from 'node:crypto';
import { withTransaction, type Transaction } from '../database.server';
import { queryPersonState } from '../auth/person-access.server';

const key = 'cuidar-de-nos';
const choices = {
  aceitar: { state: 'DEFINIDO', text: 'Conferi e aceito esta entrega local.' },
  revisar: { state: 'PROVISÓRIO', text: 'Peço revisão desta entrega local.' },
  depois: { state: 'PENDENTE', text: 'Deixo esta decisão para depois.' },
  encerrar: { state: 'EXCLUÍDO', text: 'Não aceito esta entrega local.' },
} as const;
export type CaringChoice = keyof typeof choices;
export type CaringDecision = {
  version: number;
  choice: CaringChoice | null;
  description: string | null;
  confirmedAt: string | null;
};

function ideaId(owner: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(owner)) throw Error('IDENTITY_REQUIRED');
  const bytes = createHash('sha256').update('digitap:cuidar-de-nos:local:v1:').update(owner.toLowerCase()).digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function fromRow(version: number, row?: { estado: string; descricao: string; confirmada_em: string }): CaringDecision {
  const choice = (Object.keys(choices) as CaringChoice[]).find(item => choices[item].state === row?.estado) ?? null;
  return { version, choice, description: row?.descricao ?? null, confirmedAt: row?.confirmada_em ?? null };
}

export function caringDecisionService(transaction: Transaction = withTransaction) {
  return {
    async read(owner: string): Promise<CaringDecision> {
      const id = ideaId(owner);
      return transaction(async db => {
        if (process.env.DIGITAP_BETA_PERIMETER === 'closed' && (await queryPersonState(db, owner, 'ler_privado')).kind !== 'ready') throw Error('SCOPE_DENIED');
        const idea = (await db.query<{ version: number }>('select version from public.ideias_privadas where id=$1 and owner_id=$2', [id, owner])).rows[0];
        if (!idea) return fromRow(0);
        const revision = (await db.query<{ estado: string; descricao: string; confirmada_em: string }>(
          'select estado,descricao,confirmada_em from public.ideia_decisoes_revisoes where ideia_id=$1 and chave=$2 and versao_ideia<=$3 order by versao_ideia desc limit 1',
          [id, key, idea.version])).rows[0];
        return fromRow(idea.version, revision);
      });
    },
    async confirm(owner: string, choice: CaringChoice, note: string, expectedVersion: number): Promise<CaringDecision> {
      const id = ideaId(owner);
      if (!Object.hasOwn(choices, choice) || typeof note !== 'string' || note.length > 350 || /[<>\u0000-\u001f\u007f]/.test(note)
        || !Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw Error('INVALID_DECISION');
      const selected = choices[choice];
      const description = selected.text + (note.trim() ? ' ' + note.trim() : '');
      return transaction(async db => {
        if (process.env.DIGITAP_BETA_PERIMETER === 'closed' && (await queryPersonState(db, owner, 'editar')).kind !== 'ready') throw Error('SCOPE_DENIED');
        const originalInterpretation = { estado: 'revisao_humana_pendente', verificacao: 'nao_verificada', dados: {
          sujeitos: [], projetos: [], atividades: [], capacidades: [], relacoes: [], fontes: [], informacoes_nao_verificadas: [],
        } };
        await db.query(`insert into public.ideias_privadas(id,owner_id,title,original_text,original_interpretation)
          values($1,$2,$3,$4,$5::jsonb) on conflict (id) do nothing`,
        [id, owner, 'Cuidar de Nós — decisão local', 'Avaliação privada da realização local Cuidar de Nós.', JSON.stringify(originalInterpretation)]);
        const idea = (await db.query<{ version: number }>('select version from public.ideias_privadas where id=$1 and owner_id=$2 for update', [id, owner])).rows[0];
        if (!idea) throw Error('OWNER_MISMATCH');
        const prior = (await db.query<{ estado: string; descricao: string; confirmada_em: string }>(
          'select estado,descricao,confirmada_em from public.ideia_decisoes_revisoes where ideia_id=$1 and chave=$2 and versao_ideia<=$3 order by versao_ideia desc limit 1',
          [id, key, idea.version])).rows[0];
        if (prior?.estado === selected.state && prior.descricao === description) return fromRow(idea.version, prior);
        if (expectedVersion !== (prior ? idea.version : 0)) throw Error('VERSION_CONFLICT');
        const version = (await db.query<{ version: number }>(
          'update public.ideias_privadas set version=version+1,updated_at=now() where id=$1 and owner_id=$2 returning version', [id, owner])).rows[0]?.version;
        if (!version) throw Error('VERSION_CONFLICT');
        const revision = (await db.query<{ estado: string; descricao: string; confirmada_em: string }>(
          `insert into public.ideia_decisoes_revisoes(ideia_id,versao_ideia,chave,estado,descricao,autor_id)
          values($1,$2,$3,$4,$5,$6) returning estado,descricao,confirmada_em`,
          [id, version, key, selected.state, description, owner])).rows[0];
        return fromRow(version, revision);
      });
    },
  };
}
