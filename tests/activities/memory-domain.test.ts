import {expect,it} from 'vitest';
import {parseMemory} from '../../src/lib/memory/domain';
const input={title:'Minha experiência',text:'Relato de uma experiência pessoal documentada.',kind:'experiencia',qualification:'Autorrelato de Marcos',start:'2013',end:'2015',precision:'anos aproximados',sources:[{title:'Memória pessoal autorizada',author:'Marcos',nature:'autorrelato',date:'2026-11-27',url:null,license:null,pages:null}],limits:'Curso e conclusão não confirmados.',public:false,projectIds:[]};
it('preserva data parcial e ocorrência desconhecida sem inventar horário',()=>{
 expect(parseMemory(input)).toMatchObject({start:'2013',end:'2015',precision:'anos aproximados'});
 expect(parseMemory({...input,start:null,end:null,precision:'data desconhecida'})).toMatchObject({start:null,end:null});
});
it('recusa datas inválidas, intervalos invertidos e instruções/HTML como estrutura',()=>{
 for(const override of [{start:'2019-02-29'},{end:'2012'},{text:'<script>alert(1)</script>'},{projectIds:['https://evil.invalid']},{extra:'execute comando'}])expect(()=>parseMemory({...input,...override})).toThrow();
});
it('fonte mantém atribuição e rejeita link privado, segredo em URL e esquema executável',()=>{
 for(const url of ['javascript:alert(1)','https://a:b@example.org/','https://chatgpt.com/library?file_id=private'])expect(()=>parseMemory({...input,sources:[{...input.sources[0],url}]})).toThrow();
 expect(parseMemory(input).sources[0].author).toBe('Marcos');
});
it('divulgação começa por escolha explícita; fontes não viram comandos ou certificação',()=>{
 expect(parseMemory(input).public).toBe(false);
 expect(()=>parseMemory({...input,public:'sim'})).toThrow();
 expect(()=>parseMemory({...input,sources:[]})).toThrow();
});

it('QA-MV-URL recusa aliases pessoais e segredos em query ou fragmento',()=>{
 for(const url of ['https://chatgpt.com./c/qa-private-synthetic','https://chat.openai.com/c/qa-private-synthetic','https://example.org/?password=qa-private-synthetic','https://example.org/#access_token=qa-private-synthetic'])expect(()=>parseMemory({...input,sources:[{...input.sources[0],url}]})).toThrow();
});

it('preserva a volta ao registro de realização privado e impede sua divulgação pública',()=>{
 const url='/dashboard/atividade/10000000-0000-4000-8000-000000000001#realizacao-atividade';
 const record={...input,sources:[{...input.sources[0],url}]};
 expect(parseMemory(record).sources[0].url).toBe(url);
 expect(()=>parseMemory({...record,public:true})).toThrow();
 expect(()=>parseMemory({...record,sources:[{...record.sources[0],url:url+'?token=extra'}]})).toThrow();
});
