import {parseMemory, type MemoryContent} from '../memory/domain';
import catalog from './exploration-data.json';
export type SpaceId='marcos'|'mae'|'praca'|'digitap';
export type Space={id:SpaceId;name:string;subtitle:string;purpose:string;themes:string[];color:string};
export type Entry={id:string;spaces:SpaceId[];title:string;summary:string;body:string[];kind:string;qualification:string;origin:'public_source'|'project_document';placeId:string|null;source:{title:string;author:string;url:string;localUrl?:string|null;license:string;version:string};limits:string;tags:string[]};
export const spaces:Space[]=[
 {id:'marcos',name:'Marcos',subtitle:'Conhecimento em construção',purpose:'Uma coleção de conhecimentos, referências e caminhos de aprendizagem. Competências e realizações pessoais não foram carregadas.',themes:['Conhecimentos','Competências','Projetos','Experiências'],color:'#70533a'},
 {id:'mae',name:'MÃE',subtitle:'Memória, água e território',purpose:'Reunir fontes sobre enchentes, investigações e evidências, preservando a diferença entre referência histórica e alerta atual.',themes:['Enchentes','Investigações','Evidências','Memória'],color:'#286a78'},
 {id:'praca',name:'A Praça',subtitle:'Conhecimento que aproxima',purpose:'Conhecer o território, cultivar cultura e educação e conectar iniciativas comunitárias sem presumir representação institucional.',themes:['Território','Cultura','Educação','Iniciativas'],color:'#526338'},
 {id:'digitap',name:'DigItap',subtitle:'Tecnologia que cria raízes',purpose:'Recuperar patrimônio tecnológico, pesquisas, decisões e conhecimento para continuar desenvolvendo o produto.',themes:['Tecnologia','Pesquisas','Decisões','Desenvolvimento'],color:'#235e49'},
];
export const entries=catalog as Entry[];
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function selectEntries(space:string,query:string,savedOnly=false,saved:string[]=[]):Entry[]{
 const q=normalize(query.trim()).slice(0,160);
 return entries.filter(e=>(space==='all'||e.spaces.includes(space as SpaceId))&&(!savedOnly||saved.includes(e.id))&&(!q||normalize([e.title,e.summary,...e.tags,...e.body].join(' ')).includes(q)));
}
export function readSaved(raw:string|null):string[]{
 try{if(!raw||raw.length>10000)return [];const value=JSON.parse(raw);if(value?.version!==1||!Array.isArray(value.ids))return [];const known=new Set(entries.map(e=>e.id));return [...new Set<string>(value.ids.filter((id:unknown):id is string=>typeof id==='string'&&known.has(id)))].slice(0,entries.length);}catch{return [];}
}
export function asMemory(entry:Entry):MemoryContent{
 return parseMemory({title:entry.title,text:entry.body.join('\n\n'),kind:'conhecimento',qualification:entry.qualification,start:null,end:null,precision:'Referência documental; sem data de realização declarada',sources:[{title:entry.source.title,author:entry.source.author,nature:entry.origin==='public_source'?'Fonte pública atribuída; limites indicados':'Síntese documental do projeto',date:null,url:entry.source.url,license:entry.source.license,pages:null}],limits:entry.limits+' Versão da fonte: '+entry.source.version,public:false,projectIds:[]});
}
// The same memory parser used by authenticated ingestion validates this local, non-persisted catalog.
for(const entry of entries)asMemory(entry);

export function readingContext(params:Record<string,string|string[]|undefined>){
 const requested=params.espaco;const space=spaces.some(s=>s.id===requested)?requested as SpaceId:'digitap';
 const requestedEntry=params.leitura;const entry=entries.find(e=>e.id===requestedEntry&&e.spaces.includes(space))??selectEntries(space,'')[0];
 return {initialSpace:space,initialEntry:entry?.id??''};
}

export function makeImportBatch(space:SpaceId){
 return {agent:{id:'mapa01-curation',name:'DigItap · curadoria local'},operationId:'mapa01-20261207-'+space,purpose:'ativacao_documental_privada',records:selectEntries(space,'').map(entry=>({sourceKey:'mapa01.'+entry.id,classification:entry.origin==='project_document'?'inferida':'documentada',content:asMemory(entry)}))};
}
