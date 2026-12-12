import type {MemoryContent,MemorySource} from '../../src/lib/memory/domain';
// Contract fixtures only: neither ChatGPT/Kimi execution nor a human acceptance.
export const roundSubject='22222222-2222-4222-8222-222222222222';
export const questionId='11111111-1111-4111-8111-111111111111';
export const questionSource:MemorySource={title:`Questão sintética ${questionId} · versão 1`,author:'Pessoa sintética A',nature:'Questão de engenharia; origem declarada A Praça',date:'2026-12-09',url:null,license:null,pages:'Página 2 do documento sintético'};
export const roundQuestion:MemoryContent={title:'Como recuperar uma decisão sem reconstruir a conversa?',text:'Questão sintética: conservar fontes, contribuições divergentes e a decisão humana com suas versões.',kind:'conhecimento',qualification:'Questão aberta, sem decisão aprovada',start:null,end:null,precision:'Data documentada da questão',sources:[questionSource],limits:'A Praça é origem declarada, não mandato nem autorização institucional.',public:false,projectIds:[]};
export function contributionFixture(agent:'chatgpt'|'codex'|'kimi'){
 const names={chatgpt:'ChatGPT',codex:'Codex',kimi:'Kimi'};
 return {agent:{id:`${agent}-synthetic`,name:names[agent]},operationId:`round-${agent}-v1`,purpose:'ativacao_documental_privada',records:[{sourceKey:`question-01-${agent}`,classification:'inferida',content:{...structuredClone(roundQuestion),title:`Proposta ${names[agent]} (fixture)`,text:`Questão ${questionId}, versão 1. ${agent==='codex'?'Análise independente da questão: exigir revalidação de titularidade, mantendo a divergência sobre o critério de revisão.':'Hipótese de teste: preservar o registro e conferir fontes antes da decisão.'} Nenhuma execução real desta IA é alegada pela fixture.`,qualification:'Proposta não aprovada, identidade da IA declarada',sources:[structuredClone(questionSource)],limits:'Contribuição sintética não é decisão, verificação de fatos ou autorização. Sem avaliação humana real.'}}]};
}
