import 'server-only';
import { withTransaction, type Sql, type Transaction } from '../database.server';
import { queryPersonState, type PilotPersonScope } from '../auth/person-access.server';
import { decisionState, type Decision, type DecisionHistory, type DecisionRevision } from './decisions';
import { currentDecisions } from './decisions.server';
import type { ProposalInterpretation } from '../proposals/interpret.server';

export class IdeasError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export type Idea = {
  id: string;
  owner_id: string;
  title: string;
  original_text: string;
  revised_text: string | null;
  original_interpretation: ProposalInterpretation;
  revised_interpretation: ProposalInterpretation | null;
  version: number;
  created_at: string;
  updated_at: string;
  decisions?: DecisionRevision[];
};
export type IdeaView = Omit<Idea, 'owner_id'>;
export function ideaView(idea: Idea): IdeaView {
  const view = { ...idea } as Partial<Idea>;
  delete view.owner_id;
  return view as IdeaView;
}
export type ConnectIdeaContext = { id: string; version: number; title: string; text: string };
export type CreateIdea = {
  title: string;
  originalText: string;
  originalInterpretation: ProposalInterpretation;
  revisedInterpretation: ProposalInterpretation;
};
export type UpdateIdea = {
  expectedVersion: number;
  title: string;
  revisedText: string;
  revisedInterpretation: ProposalInterpretation | null;
};

export type ConfirmDecisions = { expectedVersion: unknown; decisions: unknown };

function checkDecisions(input: ConfirmDecisions): Decision[] {
  const invalid = () => new IdeasError(422, 'Confira os estados e as descrições das decisões.');
  if (typeof input.expectedVersion !== 'number' || !Number.isSafeInteger(input.expectedVersion)
      || input.expectedVersion < 1 || input.expectedVersion >= 2147483647
      || !Array.isArray(input.decisions) || input.decisions.length < 1 || input.decisions.length > 20) throw invalid();
  const keys = new Set<string>();
  return input.decisions.map(item => {
    if (!isRecord(item) || !exact(item, ['chave', 'estado', 'descricao'])
      || typeof item.chave !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(item.chave) || keys.has(item.chave)
      || !decisionState(item.estado) || !validText(item.descricao) || item.descricao.trim().length > 500) throw invalid();
    keys.add(item.chave);
    return { chave: item.chave, estado: item.estado, descricao: item.descricao.trim() };
  });
}

const select = 'id,owner_id,title,original_text,revised_text,original_interpretation,revised_interpretation,version,created_at,updated_at';
const categories = ['sujeitos', 'projetos', 'atividades', 'capacidades', 'relacoes', 'fontes', 'informacoes_nao_verificadas'] as const;
const subjectTypes = ['pessoa_fisica', 'coletivo_informal', 'organizacao', 'nao_informado'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function exact(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
function validText(value: unknown): value is string {
  return typeof value === 'string' && !!value.trim() && value.length <= 1000 && !/[<>\u0000-\u001f\u007f]/.test(value);
}
function validInterpretation(value: unknown, sourceText: string): value is ProposalInterpretation {
  if (!isRecord(value) || !exact(value, ['estado', 'verificacao', 'dados']) || value.estado !== 'revisao_humana_pendente' || value.verificacao !== 'nao_verificada' || !isRecord(value.dados) || !exact(value.dados, categories)) return false;
  for (const category of categories) {
    const entries = value.dados[category];
    if (!Array.isArray(entries) || entries.length > 20) return false;
    for (const item of entries) {
      if (!isRecord(item)) return false;
      const keys = category === 'relacoes' ? ['origem', 'destino', 'tipo', 'trecho'] : category === 'sujeitos' ? ['descricao', 'trecho', 'tipo'] : ['descricao', 'trecho'];
      if (!exact(item, keys) || !validText(item.trecho) || !sourceText.includes(item.trecho)) return false;
      if (category === 'relacoes') {
        if (!validText(item.origem) || !validText(item.destino) || !validText(item.tipo)) return false;
      } else {
        if (!validText(item.descricao)) return false;
        if (category === 'sujeitos' && (typeof item.tipo !== 'string' || !subjectTypes.includes(item.tipo as typeof subjectTypes[number]))) return false;
      }
    }
  }
  return true;
}
function checkOwner(id: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new IdeasError(401, 'Sessão necessária.');
}
function checkIdeaId(id: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new IdeasError(404, 'Rascunho não encontrado.');
}
function checkContent(title: string, originalText: string): void {
  if (typeof title !== 'string' || !title.trim() || title.length > 160 || typeof originalText !== 'string' || !originalText.trim() || originalText.length > 20000) throw new IdeasError(422, 'Dados da ideia inválidos.');
}
function checkCreate(input: CreateIdea): void {
  if (!input || typeof input !== 'object') throw new IdeasError(422, 'Dados da ideia inválidos.');
  checkContent(input.title, input.originalText);
  if (!validInterpretation(input.originalInterpretation, input.originalText) || !validInterpretation(input.revisedInterpretation, input.originalText)) throw new IdeasError(422, 'Dados da ideia inválidos.');
}
function checkUpdate(input: UpdateIdea): void {
  if (!input || typeof input !== 'object' || !Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 1) throw new IdeasError(422, 'Dados da ideia inválidos.');
  checkContent(input.title, input.revisedText);
  if (input.revisedInterpretation !== null && !validInterpretation(input.revisedInterpretation, input.revisedText)) throw new IdeasError(422, 'Dados da ideia inválidos.');
}
async function owned(db: Sql, owner: string, id: string): Promise<Idea> {
  const result = await db.query(`select ${select} from public.ideias_privadas where owner_id=$1 and id=$2`, [owner, id]);
  if (!result.rows[0]) throw new IdeasError(404, 'Rascunho não encontrado.');
  return result.rows[0] as Idea;
}

export function createIdeasService(transaction: Transaction = withTransaction) {
  function asOwner<T>(owner: string, scope: PilotPersonScope, operation: (db: Sql, pilot: boolean) => Promise<T>) {
    return transaction(async db => {
      const pilot = process.env.DIGITAP_BETA_PERIMETER === 'closed';
      if (pilot && (await queryPersonState(db, owner, scope)).kind !== 'ready') {
        throw new IdeasError(403, 'Acesso indisponível para esta conta.');
      }
      return operation(db, pilot);
    });
  }

  return {
    async create(owner: string, input: CreateIdea): Promise<Idea> {
      checkOwner(owner); checkCreate(input);
      return asOwner(owner, 'editar', async db => {
        const result = await db.query(`insert into public.ideias_privadas(owner_id,title,original_text,original_interpretation,revised_interpretation) values($1,$2,$3,$4::jsonb,$5::jsonb) returning ${select}`,
          [owner, input.title.trim(), input.originalText, JSON.stringify(input.originalInterpretation), JSON.stringify(input.revisedInterpretation)]);
        return result.rows[0] as Idea;
      });
    },
    async list(owner: string): Promise<Idea[]> {
      checkOwner(owner);
      return asOwner(owner, 'ler_privado', async db => (await db.query(`select ${select} from public.ideias_privadas where owner_id=$1 order by updated_at desc,id`, [owner])).rows as Idea[]);
    },
    async get(owner: string, id: string): Promise<Idea> {
      checkOwner(owner); checkIdeaId(id);
      return asOwner(owner, 'ler_privado', db => owned(db, owner, id));
    },
    async connectContext(owner: string, id: string, version: number): Promise<ConnectIdeaContext | null> {
      checkOwner(owner); checkIdeaId(id);
      if (!Number.isSafeInteger(version) || version < 1) throw new IdeasError(422, 'Versão inválida.');
      return asOwner(owner, 'ler_privado', async db => {
        const { rows } = await db.query<ConnectIdeaContext>(
          'select id, version, title, coalesce(revised_text, original_text) as text from public.ideias_privadas where owner_id=$1 and id=$2 and version::bigint=$3',
          [owner, id, version]);
        return rows[0] ?? null;
      });
    },
    async recover(owner: string, id: string): Promise<Idea> {
      checkOwner(owner); checkIdeaId(id);
      return asOwner(owner, 'ler_privado', async db => {
        const idea = await owned(db, owner, id);
        // Decisions are bounded by the retrieved version, even if another
        // session confirms a newer decision while this read is in progress.
        return { ...idea, decisions: await currentDecisions(db, id, idea.version) };
      });
    },
    async update(owner: string, id: string, input: UpdateIdea): Promise<Idea> {
      checkOwner(owner); checkIdeaId(id); checkUpdate(input);
      return asOwner(owner, 'editar', async db => {
        await owned(db, owner, id);
        const result = await db.query(`update public.ideias_privadas set title=$3,revised_text=$4,revised_interpretation=$5::jsonb,version=version+1,updated_at=now() where owner_id=$1 and id=$2 and version=$6 returning ${select}`,
          [owner, id, input.title.trim(), input.revisedText, input.revisedInterpretation === null ? null : JSON.stringify(input.revisedInterpretation), input.expectedVersion]);
        if (result.rows[0]) return result.rows[0] as Idea;
        // A stale version is 409 only while the record still belongs to this owner.
        await owned(db, owner, id);
        throw new IdeasError(409, 'Este rascunho mudou em outra sessão. Recarregue antes de salvar.');
      });
    },
    async confirmDecisions(owner: string, id: string, input: ConfirmDecisions): Promise<Idea> {
      checkOwner(owner); checkIdeaId(id);
      const decisions = checkDecisions(input);
      return asOwner(owner, 'editar', async (db, pilot) => {
        if (!pilot) {
          const account = (await db.query<{ situacao: string }>(
            'select situacao from public.contas_acesso where auth_user_id=$1 for share', [owner])).rows[0];
          if (account && account.situacao !== 'ativa') throw new IdeasError(403, 'Acesso indisponível para esta conta.');
        }
        await owned(db, owner, id);
        const updated = (await db.query<Idea>(`update public.ideias_privadas set version=version+1,updated_at=now()
          where owner_id=$1 and id=$2 and version=$3 returning ${select}`, [owner, id, input.expectedVersion])).rows[0];
        if (!updated) {
          await owned(db, owner, id);
          throw new IdeasError(409, 'Este rascunho mudou em outra sessão. Recarregue antes de confirmar.');
        }
        await db.query(`insert into public.ideia_decisoes_revisoes(ideia_id,versao_ideia,chave,estado,descricao,autor_id)
          select $1,$2,item.chave,item.estado,item.descricao,$3
          from jsonb_to_recordset($4::jsonb) as item(chave text,estado text,descricao text)`,
        [id, updated.version, owner, JSON.stringify(decisions)]);
        return { ...updated, decisions: await currentDecisions(db, id, updated.version) };
      });
    },
    async decisionHistory(owner: string, id: string): Promise<DecisionHistory> {
      checkOwner(owner); checkIdeaId(id);
      return asOwner(owner, 'ler_privado', async db => {
        const { version } = await owned(db, owner, id);
        const decisions = await currentDecisions(db, id, version);
        const { rows } = await db.query<DecisionRevision>(`select chave,estado,descricao,versao_ideia,confirmada_em
          from public.ideia_decisoes_revisoes where ideia_id=$1 and versao_ideia<=$2
          order by versao_ideia desc,chave limit 51`, [id, version]);
        return { decisions, history: rows.slice(0, 50), hasMore: rows.length > 50 };
      });
    },
    async delete(owner: string, id: string): Promise<true> {
      checkOwner(owner); checkIdeaId(id);
      return asOwner(owner, 'editar', async db => {
        const result = await db.query('delete from public.ideias_privadas where owner_id=$1 and id=$2 returning id', [owner, id]);
        if (!result.rows[0]) throw new IdeasError(404, 'Rascunho não encontrado.');
        // Keep audit/idempotency metadata, but do not retain the newly copied
        // idea text after its owner explicitly deletes the source idea.
        const events = await db.query<{id:string;justificativa_restrita:string}>(`select e.id,e.justificativa_restrita
          from public.eventos_editoriais e join public.contas_acesso c on c.id=e.executada_por_conta_id
          where c.auth_user_id=$1 and e.objeto_tipo='atividade' and e.acao='atividade_criada_de_ideia'
          for update of e`, [owner]);
        for (const event of events.rows) {
          // Legacy audit text need not be valid JSON. Never cast it in SQL.
          let metadata: unknown;
          try { metadata = JSON.parse(event.justificativa_restrita); } catch { continue; }
          if (!isRecord(metadata) || metadata.tipo !== 'conversao-ideia.v1'
            || typeof metadata.idea_id !== 'string' || metadata.idea_id.toLowerCase() !== id.toLowerCase()
            || !Object.hasOwn(metadata, 'origin_snapshot')) continue;
          delete metadata.origin_snapshot;
          await db.query(`update public.eventos_editoriais set justificativa_restrita=$2
            where id=$1 and objeto_tipo='atividade' and acao='atividade_criada_de_ideia'
              and executada_por_conta_id in (select id from public.contas_acesso where auth_user_id=$3)`,
          [event.id, JSON.stringify(metadata), owner]);
        }
        return true as const;
      });
    },
  };
}
