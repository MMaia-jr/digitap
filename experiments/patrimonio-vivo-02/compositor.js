/* Compositor restrito ao Experimento 02. Sem dependências; Node e navegador. */
(function(root){
'use strict';
const ascii=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'');
const BLOCKED=new Set(['F0018','F0025','F0026','F0027','E014','E015']);
const DEFAULT_CANDIDATES=['F0001','F0003','F0004','F0010','F0015','F0016','F0021','F0022','F0078','F0100','F0101','F0104','F0105','B002','B006','B010','B014','E017','E027'];
const REGIONS={F0015:'gruta',F0100:'mosaico',F0101:'mosaico',B006:'mosaico',B010:'mosaico',B014:'mosaico',E017:'escada',E027:'torre-direita'};
function validateMatrix(text,{width,photoWidth,photoHeight}){
 if(![200,260,320].includes(width))throw Error('Largura deve ser 200, 260 ou 320.');
 if(!(photoWidth>0&&photoHeight>0&&Number.isFinite(photoWidth)&&Number.isFinite(photoHeight)))throw Error('Dimensões da fotografia obrigatórias.');
 if(/[^\x20-\x7e\n]/.test(text))throw Error('Matriz contém caracteres fora de ASCII imprimível e LF.');
 const lines=(text.endsWith('\n')?text.slice(0,-1):text).split('\n');
 if(lines.some(l=>l.length!==width))throw Error('Linhas com largura inconsistente. Preserve espaços finais no TXT.');
 const expected=Math.round(width*photoHeight/photoWidth*0.55);
 if(Math.abs(lines.length-expected)>1)throw Error(`Proporção incompatível: esperado ${expected} linhas para aspecto 0,55.`);
 return {lines,width,height:lines.length};
}
function explorerData(a){return Object.fromEntries(['metadata','facts','sources','events','scriptural_references','conflicts','regions','pending_verification'].map(k=>[k,a[k]]));}
function compose(input){
 const {pure,acervo:a,features,atlas,regions,candidates=DEFAULT_CANDIDATES}=input;
 const {lines,width,height}=validateMatrix(pure,input),size=width*height;
 if(!features||['edge','ink'].some(k=>!features[k]||features[k].length!==size||Array.from(features[k]).some(v=>!Number.isFinite(v)||v<0||v>1)))throw Error('Mapa de luminosidade/bordas inválido.');
 if(!atlas||Object.values(atlas).some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('Atlas de glifos inválido.');
 const knownRegions=new Set(a.regions.map(r=>r.id));
 for(const b of regions)if(!knownRegions.has(b.id)||![b.x,b.y,b.width,b.height].every(Number.isInteger)||b.x<0||b.y<0||b.width<1||b.height<1||b.x+b.width>width||b.y+b.height>height)throw Error('Região inválida ou fora da matriz.');
 const records=new Map([...a.facts,...a.events,...a.scriptural_references].map(r=>[r.id,r]));
 const sources=new Set(a.sources.map(s=>s.id));
 const cells=lines.map(l=>l.split('')),occupied=new Set(),runs=[],skipped=[];
 let budget=Math.floor(size*.01),used=0;
 for(const id of [...new Set(candidates)]){
  const r=records.get(id);if(!r)throw Error(`Registro inexistente: ${id}`);
  if(!r.source_ids?.length||r.source_ids.some(s=>!sources.has(s)))throw Error(`Fonte ausente: ${id}`);
  const isBible=/^B\d{3}$/.test(id),isEvent=/^E\d{3}$/.test(id);
  if(BLOCKED.has(id)||(!isBible&&!['confirmed_by_source','documented','derived'].includes(r.status))){skipped.push({id,reason:'divergência ou verificação insuficiente'});continue;}
  const text=ascii(isBible?r.reference:isEvent?r.date:r.visual_token||'');
  if(!text.trim()){skipped.push({id,reason:'sem token'});continue;}
  const region=REGIONS[id]||r.region||(isEvent?'torre-direita':null);
  let best=null;
  for(const b of regions.filter(b=>b.id===region))for(let y=b.y;y<b.y+b.height;y++)for(let x=b.x;x+text.length<=b.x+b.width;x++){
   let cost=0,changed=0,valid=true;
   for(let j=0;j<text.length;j++){
    const i=y*width+x+j,ch=text[j],before=cells[y][x+j];
    if(occupied.has(i)||features.edge[i]>=.22||(before===' ')!==(ch===' ')||!Number.isFinite(atlas[ch])){valid=false;break;}
    cost+=Math.abs(atlas[ch]-features.ink[i]);if(before!==ch)changed++;
   }
   cost/=text.length;
   if(valid&&cost<=.12&&changed<=budget-used&&(!best||cost<best.cost))best={x,y,cost,changed};
  }
  if(!best){skipped.push({id,reason:'sem espaço seguro na região; conteúdo mantido no explorador'});continue;}
  for(let j=0;j<text.length;j++){cells[best.y][best.x+j]=text[j];occupied.add(best.y*width+best.x+j);}
  used+=best.changed;
  runs.push({x:best.x,y:best.y,text,region,record_id:id,source_ids:[...r.source_ids],status:r.status||(isBible?'referencia_do_acervo':null),density_error:best.cost,original:lines[best.y].slice(best.x,best.x+text.length)});
 }
 return {schema:'digitap.patrimonio-vivo-02.glyph-map.v1',width,height,aspect:.55,lines:cells.map(l=>l.join('')),runs,skipped,metrics:{changed:used,budget,protected_edge_threshold:.22,max_density_error:.12,occupancy_preserved:true}};
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toSVG(r){
 const w=r.width*8,h=r.height*8/.55;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title" style="background:#050a15"><title id="title">São José do Avahy — composição ASCII</title><g font-family="monospace" font-size="13.333333" fill="#74c9ff" xml:space="preserve">`+r.lines.map((l,y)=>`<text x="0" y="${(y+1)*8/.55-3}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${escape(l)}</text>`).join('')+'</g></svg>';
}
const api={ascii,validateMatrix,compose,explorerData,toSVG,escape,DEFAULT_CANDIDATES};
if(typeof module!=='undefined')module.exports=api;root.PatrimonioComposer=api;
})(globalThis);
