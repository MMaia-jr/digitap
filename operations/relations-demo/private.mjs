import {readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import assert from 'node:assert/strict';

export const simulated = 'SIMULAÇÃO DIGITAP — SEM VALIDADE COMPROBATÓRIA — NENHUM PAGAMENTO REALIZADO';
export const money = amount => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(amount);

const amounts=cell=>Array.from(cell.matchAll(/R\$\s*([\d.]+)(?:,(\d{2}))?/g),([,whole,cents])=>
 Number(whole.replaceAll('.',''))+Number(cents??0)/100);

export function parseExercise(markdown){
 const rows=new Map();
 for(const line of markdown.split('\n')){
  const [,code,,relation,resource,state]=line.split('|').map(cell=>cell.trim());
  if(/^E\d{2}$/.test(code)&&relation&&resource&&state)rows.set(Number(code.slice(1)),{resource:amounts(resource),state:amounts(state)});
 }
 function required(episode,scope,count){
  const values=rows.get(episode)?.[scope]??[];
  assert.equal(values.length,count,'Valores de exercício divergentes em E'+episode);
  return values;
 }
 const [material]=required(1,'resource',1),[pieces]=required(3,'resource',1);
 const [communication,av]=required(4,'resource',2),[avPaid,communicationPaid,communicationPending]=required(4,'state',3);
 const [supplies,suppliesPaid,suppliesPending]=required(6,'resource',3),[transport]=required(7,'resource',1);
 const [planned,food,foodPaid]=required(8,'resource',3),[cancelled]=required(8,'state',1);
 const monetaryCases=[
  {episode:1,label:'Compra de material',considered:material,paid:material,pending:0},
  {episode:3,label:'Peças artesanais',considered:pieces,paid:pieces,pending:0},
  {episode:4,label:'Divulgação',considered:communication,paid:communicationPaid,pending:communicationPending},
  {episode:4,label:'Audiovisual',considered:av,paid:avPaid,pending:0},
  {episode:6,label:'Reposição de estoque',considered:supplies,paid:suppliesPaid,pending:suppliesPending},
  {episode:7,label:'Transporte',considered:transport,paid:transport,pending:0},
  {episode:8,label:'Alimentos',considered:food,paid:foodPaid,pending:0,planned,cancelled},
 ];
 for(const row of monetaryCases)assert.equal(row.considered,row.paid+row.pending);
 assert.equal(planned,food+cancelled);
 const proposals=Object.fromEntries([10,11,12].map(episode=>[episode,required(episode,'resource',1)[0]]));
 return {monetaryCases,proposals};
}

export function loadExercise(){
 const source=process.env.DIGITAP_RELATIONS_SPEC??homedir()+'/Downloads/DIGITAP-CASO-REFERENCIA-RELACOES-E-EVIDENCIAS.md';
 return parseExercise(readFileSync(source,'utf8'));
}

export function privateStatement(episode,monetaryCases){
 const values=monetaryCases.filter(item=>item.episode===episode);
 if(!values.length)return '';
 const lines=values.map(row=>
  `${row.label}. Valor considerado ${money(row.considered)}. Pagamento declarado ${money(row.paid)}. Diferença pendente ${money(row.pending)}.`+
  (row.cancelled?` Previsão de ${money(row.planned)}. Cancelado ${money(row.cancelled)}, fora da dívida do exercício.`:''));
 if(episode===6)lines.push('Prazo da diferença no exercício: 30/11/2026.');
 return [simulated,...lines,'Declarações do exercício, sem verificação financeira.'].join('\n');
}
