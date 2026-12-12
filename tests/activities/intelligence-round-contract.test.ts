import {expect,it} from 'vitest';
import {parseMemory} from '../../src/lib/memory/domain';
import {preparePrivateMemoryFile} from '../../src/lib/memory/import-file';
import {contributionFixture,questionSource,questionId,roundQuestion,roundSubject} from '../fixtures/intelligence-round.synthetic';
it('questão e duas propostas usam o contrato existente com fontes e divergências, sem decisão automática',()=>{
 expect(parseMemory(roundQuestion).kind).toBe('conhecimento');
 const [a,b]=(['chatgpt','codex'] as const).map(agent=>preparePrivateMemoryFile(JSON.stringify(contributionFixture(agent)),roundSubject).preview);
 expect(a.agent.id).not.toBe(b.agent.id);
 for(const batch of [a,b]){const content=batch.records[0].content;expect(content.public).toBe(false);expect(content.kind).toBe('conhecimento');expect(content.sources[0]).toEqual(questionSource);expect(content.sources.at(-1)?.nature).toContain('declarada: inferida');expect(content.text).toContain(questionId);}
 expect(b.records[0].content.text).toContain('independente');expect(b.records[0].content.text).toContain('divergência');
});
it('revisão humana documental é registro separado que cita questão e contribuições, não campo de aprovação da IA',()=>{
 const records=['chatgpt','codex'].map(agent=>({title:`Contribuição sintética ${agent} · versão 1`,author:`${agent} (identidade declarada)`,nature:'Proposta documental privada',date:null,url:null,license:null,pages:null}));
 const decision=parseMemory({...roundQuestion,title:'Decisão humana (fixture não homologada)',kind:'decisao_historica',qualification:'Decisão declarada pela pessoa sintética, não aceite real',text:'Revisão humana simulada pelo teste: preservar ambas as propostas e exigir testes de isolamento. A divergência permanece documentada.',sources:[questionSource,...records]});
 expect(decision.sources).toHaveLength(3);expect(decision.public).toBe(false);
 const injected=contributionFixture('codex');Object.assign(injected.records[0],{humanApproved:true});expect(()=>preparePrivateMemoryFile(JSON.stringify(injected),roundSubject)).toThrow();
});
it('Kimi pode preparar o mesmo contrato sem subjectId, API ou alegação de execução real',()=>{
 const input=contributionFixture('kimi');expect(input).not.toHaveProperty('subjectId');const ready=preparePrivateMemoryFile(JSON.stringify(input),roundSubject);expect(ready.request.subjectId).toBe(roundSubject);expect(ready.preview.agent.name).toBe('Kimi');expect(ready.preview.records[0].content.text).toContain('Nenhuma execução real');
});
it('origem A Praça não escolhe presença, publica ou amplia o contrato',()=>{
 const input=contributionFixture('chatgpt');expect(input.records[0].content.sources[0].nature).toContain('A Praça');
 expect(()=>preparePrivateMemoryFile(JSON.stringify({...input,subjectId:'33333333-3333-4333-8333-333333333333'}),roundSubject)).toThrow();
 input.records[0].content.public=true;expect(()=>preparePrivateMemoryFile(JSON.stringify(input),roundSubject)).toThrow();
});
