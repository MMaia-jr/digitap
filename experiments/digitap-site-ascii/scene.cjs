'use strict';
const W=192,H=82;
const palette={night:'#07101c',dim:'#16394d',cyan:'#00e5ff',mint:'#00efa3',blue:'#287cff',violet:'#a06bff',magenta:'#ff63cb',gold:'#c58b44',white:'#d7f8ff'};
function createScene({seed=3302205,church=null}={}){
 const cells=Array.from({length:H},()=>Array(W).fill(' ')),colors=Array.from({length:H},()=>Array(W).fill(palette.dim)),regionCells=Array.from({length:H},()=>Array(W).fill(null));
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 function put(x,y,c,color=palette.cyan,region=null){x=Math.round(x);y=Math.round(y);if(x>=0&&x<W&&y>=0&&y<H&&c.charCodeAt(0)>=32&&c.charCodeAt(0)<=126){cells[y][x]=c;colors[y][x]=color;regionCells[y][x]=region;}}
 function text(x,y,s,color,region){for(let i=0;i<s.length;i++)put(x+i,y,s[i],color,region);}
 function line(x1,y1,x2,y2,c,color,region){const n=Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1)));for(let i=0;i<=n;i++)put(x1+(x2-x1)*i/(n||1),y1+(y2-y1)*i/(n||1),c,color,region);}
 for(let i=0;i<210;i++){const x=Math.floor(rand()*W),y=Math.floor(rand()*44);put(x,y,rand()>.94?'+':'.',rand()>.9?palette.violet:palette.dim);}
 // Espiral matemática: horizonte de conexões, não um mapa celeste científico.
 for(let arm=0;arm<3;arm++)for(let t=0;t<8.8;t+=.055){const r=1+t*2.6,a=t+arm*Math.PI*2/3;put(150+Math.cos(a)*r,16+Math.sin(a)*r*.35,t>6?'.':':',arm===1?palette.magenta:palette.violet,'universo');}
 text(130,31,'CONEXOES COM O UNIVERSO',palette.violet,'universo');
 const ridge=x=>54+Math.sin(x*.065)*4+Math.sin(x*.16)*2;
 for(let depth=0;depth<5;depth++)for(let x=0;x<W;x++)if(rand()>.17)put(x,ridge(x)+depth*2,'.',depth<2?palette.blue:palette.dim,'territorio');
 // Cristo: interpretação procedimental inspirada nas fotos, sem copiar pixels.
 text(36,17,'_----_',palette.white,'cristo');text(35,18,'( .  . )',palette.white,'cristo');text(36,19,'\\_==_/',palette.white,'cristo');
 line(38,21,39,43,'|',palette.white,'cristo');line(42,21,43,43,'|',palette.cyan,'cristo');
 for(let y=23;y<43;y++)for(let x=39;x<43;x++)if((x+y)%3!==0)put(x,y,':',palette.cyan,'cristo');
 line(39,22,20,24,'_',palette.white,'cristo');line(42,22,63,23,'_',palette.white,'cristo');line(21,25,38,25,'-',palette.cyan,'cristo');line(43,25,62,24,'-',palette.cyan,'cristo');
 text(36,43,'/|||||\\',palette.white,'cristo');text(32,45,'.--=======--.',palette.blue,'cristo');text(31,46,'(_____________)',palette.blue,'cristo');
 text(20,49,'MORRO DO CASTELO',palette.cyan,'cristo');
 // Igreja: recorte efetivo da matriz do experimento fotorreferenciado.
 if(church){for(let y=0;y<23;y++)for(let x=0;x<39;x++){const sy=24+y*3,sx=101+x*3,c=church.lines[sy]?.[sx]||' ';if(c!==' ')put(96+x,35+y,c,church.colors?.[sy*church.width+sx]||palette.white,'igreja');}}
 else {text(100,39,'+              +',palette.dim,'igreja');text(100,40,'|  [IGREJA]    |',palette.dim,'igreja');}
 text(100,59,'MEMORIA VIVA',palette.violet,'igreja');
 // Ponte: linguagem de estrutura metálica; sem nome, data ou medidas inventadas.
 const bx=55,by=66;text(bx,by,'+--------------------------------------------------+',palette.mint,'ponte');
 for(let x=bx;x<bx+51;x+=8){line(x,by,x+4,by-4,'/',palette.cyan,'ponte');line(x+4,by-4,x+8,by,'\\',palette.cyan,'ponte');put(x,by+1,'|',palette.white,'ponte');}
 line(bx,by+2,bx+51,by+2,'=',palette.white,'ponte');line(bx+9,by+3,bx+9,by+7,'|',palette.dim,'ponte');line(bx+41,by+3,bx+41,by+7,'|',palette.dim,'ponte');
 // Praça: concha, árvores e lugar de encontro; interpretação não georreferenciada.
 const px=155,py=58;for(let t=0;t<Math.PI;t+=.08)put(px+Math.cos(t)*10,py-Math.sin(t)*5,'.',palette.white,'praca');line(px-10,py,px+10,py,'_',palette.white,'praca');
 for(const x of [139,173,183]){text(x-2,py-7,'.:::.',palette.mint,'praca');text(x-3,py-6,'(:::::)',palette.mint,'praca');text(x,py-5,'||',palette.gold,'praca');line(x,py-4,x,py+2,'|',palette.gold,'praca');}
 for(let y=py+2;y<py+7;y++)line(px-12-(y-py),y,px+12+(y-py),y,'.',palette.dim,'praca');
 text(143,67,'PRACA / ENCONTRO',palette.mint,'praca');
 // Rio e raízes convergem na metáfora; não se atribuem coordenadas reais.
 for(let k=0;k<4;k++)for(let x=0;x<W;x++){const y=73+Math.sin(x*.045+k*.45)*3+k;put(x,y,(x+k)%9===0?'~':'.',k===0?palette.cyan:palette.blue,'rio');}
 text(7,78,'RIO MURIAE',palette.cyan,'rio');text(122,79,'RAIZES NO TERRITORIO',palette.gold,'territorio');
 return {width:W,height:H,lines:cells.map(l=>l.join('')),colors:colors.flat(),regionCells:regionCells.flat(),palette,regions:['cristo','ponte','igreja','praca','rio'].map(id=>({id})),georeferenced:false,representation:'interpretacao_autoral',seed};
}
const font={D:['#### ','#   #','#   #','#   #','#   #','#   #','#### '],I:['#####','  #  ','  #  ','  #  ','  #  ','  #  ','#####'],G:[' ####','#    ','#    ','# ###','#   #','#   #',' ####'],T:['#####','  #  ','  #  ','  #  ','  #  ','  #  ','  #  '],A:[' ### ','#   #','#   #','#####','#   #','#   #','#   #'],P:['#### ','#   #','#   #','#### ','#    ','#    ','#    ']};
function wordmark(){return Array.from({length:7},(_,y)=>'DIGITAP'.split('').map(c=>font[c][y].replace(/#/g,'+')).join('  '));}
function validateContent(data){const ids=new Set(data.sources.map(s=>s.id));if(ids.size!==data.sources.length)throw Error('DUPLICATE_SOURCE');for(const r of data.records)if(!['documentado','teste_sintetico','visao'].includes(r.nature)||!r.source_ids?.length||r.source_ids.some(s=>!ids.has(s)))throw Error('UNTRACED_RECORD');return true;}
module.exports={createScene,wordmark,validateContent};
