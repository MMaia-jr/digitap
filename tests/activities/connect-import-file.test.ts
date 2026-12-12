import {expect,it} from 'vitest';
import {parsePrivateMemoryImport} from '../../src/lib/memory/import-contract';
import {preparePrivateMemoryFile} from '../../src/lib/memory/import-file';

const subject='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const content=()=>({title:'Direção documentada',text:'A memória contextual preserva fontes e decisões humanas.',kind:'conhecimento',qualification:'Documento canônico, sem verificação externa.',start:null,end:null,precision:'Data não determinada',sources:[{title:'Norte do produto',author:'Autoria individual não indicada',nature:'Documento do projeto',date:null,url:null,license:null,pages:null}],limits:'Não demonstra resultados realizados.',public:false,projectIds:[]});
const batch=()=>({agent:{id:'connect-fixture',name:'Agente declarado'},operationId:'connect-file-01',purpose:'ativacao_documental_privada',records:[{sourceKey:'norte-v1',classification:'documentada',content:content()}]});
const legacy=()=>({...batch(),subjectId:subject});

it('caracteriza o parser canônico: normalização, ordenação e proveniência sem mutar input',()=>{
 const input=legacy();input.subjectId=subject.toUpperCase();input.agent.name=' Agente declarado ';
 input.records.push({...input.records[0],sourceKey:'antes-v1'});
 const before=JSON.stringify(input),parsed=parsePrivateMemoryImport(input);
 expect(JSON.stringify(input)).toBe(before);
 expect(parsed.subjectId).toBe(subject);
 expect(parsed.records.map(r=>r.sourceKey)).toEqual(['antes-v1','norte-v1']);
 expect(parsed.records[0].content.sources[1]).toEqual({title:'Importação privada connect-file-01 / antes-v1',author:'Agente declarado (connect-fixture)',nature:'Agente informado; classificação declarada: documentada',date:null,url:null,license:null,pages:null});
});
it('aceita JSON plain e injeta somente a presença selecionada pela pessoa',()=>{
 const input=batch(),prepared=preparePrivateMemoryFile(JSON.stringify(input),subject);
 expect(prepared.request).toEqual({...input,subjectId:subject});
 expect(prepared.preview).toEqual(parsePrivateMemoryImport({...input,subjectId:subject}));
});
it('aceita um único bloco fenced json, com whitespace externo',()=>{
 expect(preparePrivateMemoryFile(' \n```json\n'+JSON.stringify(batch())+'\n```\n ',subject).preview.subjectId).toBe(subject);
});
it('preserva input validado no request e acrescenta proveniência somente ao preview',()=>{
 const input=legacy(),prepared=preparePrivateMemoryFile(JSON.stringify(input),subject);
 expect(prepared.request).toEqual(input);
 expect((prepared.request.records as ReturnType<typeof batch>['records'])[0].content.sources).toHaveLength(1);
 expect(prepared.preview.records[0].content.sources).toHaveLength(2);
 expect(parsePrivateMemoryImport(prepared.request).records[0].content.sources).toHaveLength(2);
});
it('mantém compatibilidade com subjectId presente em caixa diferente',()=>{
 const input=legacy();input.subjectId=subject.toUpperCase();
 expect(preparePrivateMemoryFile(JSON.stringify(input),subject).request).toEqual(input);
});
it.each(['10000000-0000-4000-8000-000000000001',null,{},42,''])('rejeita destino presente divergente ou manipulado: %j',destination=>{
 expect(()=>preparePrivateMemoryFile(JSON.stringify({...batch(),subjectId:destination}),subject)).toThrow();
});
it.each(['', 'not-a-uuid'])('rejeita destino humano inválido: %j',destination=>{
 expect(()=>preparePrivateMemoryFile(JSON.stringify(legacy()),destination)).toThrow();
});
it.each(['null','[]','42','{}','```json\n{}\n```\n```json\n{}\n```','antes\n```json\n{}\n```','```javascript\n{}\n```','{broken'])('rejeita arquivo inválido ou ambíguo: %s',text=>{
 expect(()=>preparePrivateMemoryFile(text,subject)).toThrow();
});
it.each(['public','unknown','purpose'])('preserva validação estrita do contrato: %s',key=>{
 const input=legacy();if(key==='public')input.records[0].content.public=true;
 else if(key==='purpose')input.purpose='publicacao';else Object.assign(input,{unexpected:true});
 expect(()=>preparePrivateMemoryFile(JSON.stringify(input),subject)).toThrow();
});
it('limita bytes UTF-8 do request serializado, incluindo destino injetado',()=>{
 const input=legacy();input.records=Array.from({length:10},(_,i)=>({...input.records[0],sourceKey:'norte-'+i,content:{...content(),text:'界'.repeat(10000)}}));
 const text=JSON.stringify(input);
 expect(text.length).toBeLessThan(262144);
 expect(new TextEncoder().encode(text).byteLength).toBeGreaterThan(262144);
 expect(()=>preparePrivateMemoryFile(text,subject)).toThrow();
});
it('aceita 262144 bytes exatos e rejeita um byte a mais após injetar destino',()=>{
 const input=legacy();input.records=Array.from({length:10},(_,i)=>({...input.records[0],sourceKey:'norte-'+i,content:{...content(),text:'x'.repeat(10000)}}));
 let missing=262144-new TextEncoder().encode(JSON.stringify(input)).byteLength;
 for(const record of input.records){
  const wide=Math.min(10000,Math.floor(missing/2));
  record.content.text='界'.repeat(wide)+'x'.repeat(10000-wide);missing-=wide*2;
 }
 if(missing===1)input.records[9].content.text='é'+input.records[9].content.text.slice(1);
 expect(new TextEncoder().encode(JSON.stringify(input)).byteLength).toBe(262144);
 const {subjectId:destination,...withoutDestination}=input;
 const prepared=preparePrivateMemoryFile(' '.repeat(1000)+JSON.stringify(withoutDestination),destination);
 expect(new TextEncoder().encode(JSON.stringify(prepared.request)).byteLength).toBe(262144);
 input.records[9].content.text+='x';
 expect(()=>preparePrivateMemoryFile(JSON.stringify(input),destination)).toThrow();
});
