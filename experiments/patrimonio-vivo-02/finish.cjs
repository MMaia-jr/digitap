'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const C=require('./compositor.js'),D=require('./vendor/asciify/dither.js'),R=__dirname;
const read=p=>fs.readFileSync(path.join(R,p));const json=p=>JSON.parse(read(p));const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const m=json('evidence/raster-320.json'),a=json('inputs/acervo_sao_jose_avahy.json'),pureRaw=read('variants/320-ascii-tonal.txt').toString();
const f=json('evidence/features-320.json');
const atlas=Object.fromEntries(m.glyphs.map(g=>[g.char,D.meanInk(g.inkDensity)]));

const normalized=[
 ['torre-esquerda',.328,.21,.078,.25],['torre-direita',.575,.21,.085,.25],
 ['cruz',.48,.287,.02,.035],['mosaico',.46,.34,.065,.09],
 ['fachada',.328,.46,.34,.195],['porta',.476,.59,.06,.076],
 ['gruta',.408,.69,.185,.21],['escada',.018,.69,.36,.16],['escada',.675,.675,.30,.19],
 ['base',.01,.76,.97,.145]
];
const regions=normalized.map(([id,x,y,w,h])=>({id,x:Math.floor(x*m.width),y:Math.floor(y*m.height),width:Math.floor(w*m.width),height:Math.floor(h*m.height)}));

// Cor por célula: luminosidade e cromaticidade da fotografia, nunca imagem sob o texto.
const rgba=read('evidence/raster-320.rgba'),colors=[],skyCells=[];const encode=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');
for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){
 let r=0,g=0,b=0,minLum=255,maxLum=0;for(let py=0;py<m.cellHeight;py++)for(let px=0;px<m.cellWidth;px++){const i=((y*m.cellHeight+py)*m.pixelWidth+x*m.cellWidth+px)*4;r+=rgba[i];g+=rgba[i+1];b+=rgba[i+2];const l=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];minLum=Math.min(minLum,l);maxLum=Math.max(maxLum,l);}
 const n=m.cellWidth*m.cellHeight;r/=n;g/=n;b/=n;const lum=(.2126*r+.7152*g+.0722*b)/255;
 const mosaic=regions.some(q=>q.id==='mosaico'&&x>=q.x&&x<q.x+q.width&&y>=q.y&&y<q.y+q.height);
 const facade=regions.some(q=>q.id==='fachada'&&x>=q.x&&x<q.x+q.width&&y>=q.y&&y<q.y+q.height);
 const sky=b>r*1.14&&b>g*1.04&&maxLum-minLum<30&&!mosaic&&!facade;
 skyCells.push(sky);
 const t=sky?.01:.10+.90*Math.pow(lum,.7);
 colors.push(mosaic?'#'+encode(65+120*t)+encode(40+115*t)+encode(85+170*t):'#'+encode(10+110*t)+encode(20+225*t)+encode(35+215*t));
}
const pure=pureRaw.split('\n').map((line,y)=>line.split('').map((c,x)=>skyCells[y*m.width+x]?' ':c).join('')).join('\n');
 f.features.ink=pure.replace(/\n/g,'').split('').map(c=>atlas[c]);
 for(let i=0;i<skyCells.length;i++)if(skyCells[i])f.features.edge[i]=1;
 const input={pure,width:m.width,photoWidth:m.photoWidth,photoHeight:m.photoHeight,features:f.features,atlas,regions,acervo:a};
 const result=C.compose(input);result.regions=regions;result.photo=json('references/fotografia.json');result.input_hashes={photo:hash(read('inputs/referencia_frontal.png')),acervo:hash(read('inputs/acervo_sao_jose_avahy.json')),asciify:hash(read('vendor/asciify/dither.js')),pure:hash(Buffer.from(pure))};
 result.preprocessing={sky:'Células azuis e homogêneas (B>1,14R, B>1,04G e amplitude de luminância <30), preservando cruzes e contornos contrastantes, exceto painel e fachada anotados, viram espaços ASCII. Nenhuma máscara raster ou IA. Bordas reais, construções e fiação não são redesenhadas.',excluded_sky_cells:skyCells.filter(Boolean).length};
 result.colors=colors;
const runMap=new Map();for(const run of result.runs)for(let i=0;i<run.text.length;i++)runMap.set(run.y*m.width+run.x+i,run);
result.cells=[];
for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){
 const i=y*m.width+x,run=runMap.get(i),region=regions.find(b=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height);
 result.cells.push({x,y,char:result.lines[y][x],pure_char:pure.split('\n')[y][x],color:colors[i],region:run?.region||region?.id||null,record_id:run?.record_id||null,source_ids:run?.source_ids||[],edge:f.features.edge[i],ink:f.features.ink[i]});
}
fs.writeFileSync(path.join(R,'igreja_ascii_puro.txt'),pure);fs.writeFileSync(path.join(R,'igreja_ascii_semantica.txt'),result.lines.join('\n')+'\n');fs.writeFileSync(path.join(R,'mapa_glifos.json'),JSON.stringify(result));
const svgLines=result.lines.map((line,y)=>{let spans='',start=0;while(start<line.length){let end=start+1;while(end<line.length&&colors[y*m.width+end]===colors[y*m.width+start])end++;spans+=`<tspan fill="${colors[y*m.width+start]}">${C.escape(line.slice(start,end))}</tspan>`;start=end;}return `<text x="0" y="${(y+1)*18-3}" textLength="3200" lengthAdjust="spacingAndGlyphs">${spans}</text>`;});
fs.writeFileSync(path.join(R,'igreja_ascii_semantica.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="3200" height="${m.height*18}" viewBox="0 0 3200 ${m.height*18}" role="img" aria-labelledby="title desc" style="background:#050a15"><title id="title">Igreja Matriz São José do Avahy — ASCII semântico</title><desc id="desc">Arte composta exclusivamente de caracteres ASCII. Fonte visual: Diocese de Campos; uso autorizado pelo autor conforme declaração do solicitante em 10/12/2026. Núcleo Asciify MIT. Acentos somente nos metadados.</desc><g font-family="Menlo,monospace" font-size="16" xml:space="preserve">${svgLines.join('')}</g></svg>`);
console.log(JSON.stringify({width:result.width,height:result.height,runs:result.runs.map(r=>({id:r.record_id,text:r.text,region:r.region})),metrics:result.metrics,skipped:result.skipped},null,2));
