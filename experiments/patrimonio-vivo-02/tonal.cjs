// Variante tonal usando luminanceToChar ORIGINAL do Asciify. Sem renderização generativa.
const fs=require('node:fs'),path=require('node:path'),D=require('./vendor/asciify/dither.js'),C=require('./compositor.js');
for(const cols of [200,260,320]){
 const base=path.join(__dirname,`evidence/raster-${cols}`),m=JSON.parse(fs.readFileSync(base+'.json')),rgba=fs.readFileSync(base+'.rgba'),means=[];
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){let sum=0;for(let py=0;py<m.cellHeight;py++)for(let px=0;px<m.cellWidth;px++){const i=((y*m.cellHeight+py)*m.pixelWidth+x*m.cellWidth+px)*4;sum+=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];}means.push(sum/(m.cellWidth*m.cellHeight));}
 for(const invert of [true,false]){
  const lines=Array.from({length:m.height},(_,y)=>Array.from({length:cols},(_,x)=>D.luminanceToChar(D.adjustLevels(means[y*cols+x],0,50,235),D.asciiRamp,invert)).join(''));
  const stem=path.join(__dirname,`variants/${cols}-ascii-tonal${invert?'': '-negative'}`);fs.writeFileSync(stem+'.txt',lines.join('\n')+'\n');fs.writeFileSync(stem+'.svg',C.toSVG({...m,lines}));fs.writeFileSync(stem+'.json',JSON.stringify({mode:'ASCII characters',style:'Standard',invert,black:50,white:235,adaptive_detail:false,selection_reason:'Comparação com Hand-drawn e Trace outline first; prioriza massa tonal real da arquitetura.'},null,2));
 }
}
