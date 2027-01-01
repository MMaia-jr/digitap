import {z} from 'zod';

const sha=z.string().regex(/^[a-f0-9]{40}$/);
const digest=z.string().regex(/^[a-f0-9]{64}$/);
const branch=z.string().max(150).regex(/^[a-zA-Z0-9][a-zA-Z0-9_/-]*$/);
const description=z.string().trim().min(5).max(500);
export const proposal=z.strictObject({
 atividade_id:z.uuid(),repo:z.literal('digitap'),destino:branch,ref:branch,
 candidato:sha,base:sha,testes:digest,revisao:digest,
 efeitos:description,condicoes:description,validade:z.iso.datetime()
}).refine(p=>p.ref!==p.destino&&p.base!==p.candidato);
export type Scope=z.infer<typeof proposal>;
const target={pedido_id:z.uuid(),id:z.uuid(),motivo:description};
export const command=z.discriminatedUnion('acao',[
 z.strictObject({acao:z.literal('propor'),pedido_id:z.uuid(),escopo:proposal}),
 z.strictObject({...target,acao:z.enum(['aprovar','recusar','revogar','executar','concluir','falhar'])})
]);
const transitions:Record<string,Record<string,string>>={
 pendente:{aprovar:'aprovada',recusar:'recusada'},
 aprovada:{revogar:'revogada',executar:'incerta'},
 incerta:{concluir:'concluida',falhar:'falhou'}
};
export function advance(state:string,action:string){
 const next=transitions[state]?.[action];
 if(typeof next!=='string')throw new Error('Transição bloqueada');
 return next;
}
export function checkMerge(scope:Scope,live:Scope,valid:boolean){
 if(!valid||JSON.stringify(proposal.parse(scope))!==JSON.stringify(proposal.parse(live)))
  throw new Error('Escopo alterado ou autorização indisponível');
}
