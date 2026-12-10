/* Executa funções REAIS de dwooods/asciify, com rasterização AppKit em vez de Canvas.
   Não é CLI oficial do Asciify. Veja references/asciify-provenance.json. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const D=require('./vendor/asciify/dither.js'),C=require('./compositor.js');
const ROOT=__dirname,cols=Number(process.argv[2]||320),base=path.join(ROOT,`evidence/raster-${cols}`);
const m=JSON.parse(fs.readFileSync(base+'.json')),rgba=new Uint8ClampedArray(fs.readFileSync(base+'.rgba'));
const {width,height,pixelWidth:pw,pixelHeight:ph,cellWidth:cw,cellHeight:ch}=m;
for(let i=0;i<rgba.length;i+=4){const lum=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];const v=D.adjustLevels(lum,0,12,244);rgba[i]=rgba[i+1]=rgba[i+2]=v;rgba[i+3]=255;}
const charset=' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
const atlas=D.buildGlyphAtlas(m.glyphs.filter(g=>charset.includes(g.char)));
function patchesFrom(source,outline=false){
 const patches=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=new Float64Array(cw*ch);for(let py=0;py<ch;py++)for(let px=0;px<cw;px++){const i=(y*ch+py)*pw+x*cw+px;p[py*cw+px]=outline?source[i]:(255-source[i*4])/255;}patches.push(p);
 }return patches;
}
function linesFrom(patches,weight){return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>D.matchGlyph(patches[y*width+x],atlas,weight).char).join(''));}
function saveVariant(name,lines,settings){const obj={width,height,lines};const stem=path.join(ROOT,`variants/${cols}-${name}`);fs.writeFileSync(stem+'.txt',lines.join('\n')+'\n');fs.writeFileSync(stem+'.svg',C.toSVG(obj));fs.writeFileSync(stem+'.json',JSON.stringify(settings,null,2));}
console.log(`${cols}: patches/tons`);
const tonePatches=patchesFrom(rgba),toneLines=linesFrom(tonePatches,.75);
saveVariant('hand-drawn-tone',toneLines,{mode:'ASCII characters',style:'Hand-drawn',trace_outline_first:false,structure_weight:.75,adaptive_detail:false,black:12,white:244});
const gridRGBA=new Uint8ClampedArray(width*height*4);tonePatches.forEach((p,i)=>{const l=(1-D.meanInk(p))*255;gridRGBA.set([l,l,l,255],i*4)});
const complexity=D.computeComplexityMap(gridRGBA,width,height,2);
const reduced=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>{const i=y*width+x;return D.matchGlyph(tonePatches[i],atlas,complexity[i]>=.12?.15:.75).char}).join(''));
saveVariant('hand-drawn-adaptive',reduced,{mode:'ASCII characters',style:'Hand-drawn',trace_outline_first:false,structure_weight_clean:.75,structure_weight_busy:.15,adaptive_detail:true,complexity_window:2,busy_threshold:.12,black:12,white:244});
const features={ink:tonePatches.map(p=>atlas.minInk+D.meanInk(p)*(atlas.maxInk-atlas.minInk)),edge:Array(width*height).fill(0)};
console.log(`${cols}: Trace outline first / Reduce noise`);
const source=D.bilateralBlurLuminance(rgba,pw,ph),magnitudes=new Float64Array(pw*ph),angles=new Float64Array(pw*ph);
for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const g=D.sobelGradient(source,x,y,pw,ph),i=y*pw+x;magnitudes[i]=D.sobelMagnitude(g.dx,g.dy);angles[i]=D.edgeAngle(g.dx,g.dy);}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){let max=0;for(let py=0;py<ch;py++)for(let px=0;px<cw;px++)max=Math.max(max,magnitudes[(y*ch+py)*pw+x*cw+px]/255);features.edge[y*width+x]=Math.min(1,max);}
const norm=D.localContrastNormalize(magnitudes,pw,ph,6,30*255/(244-12),255),thin=D.nonMaxSuppress(norm,angles,pw,ph),binary=D.hysteresisThreshold(thin,pw,ph,38,19);
const outlineLines=linesFrom(patchesFrom(binary,true),.95);
saveVariant('hand-drawn-outline-noise',outlineLines,{mode:'ASCII characters',style:'Hand-drawn',trace_outline_first:true,reduce_noise:true,outline_threshold:38,structure_weight:.95,adaptive_detail:'sem efeito neste ramo do Asciify original',black:12,white:244});
fs.writeFileSync(path.join(ROOT,`evidence/features-${cols}.json`),JSON.stringify({features,atlas:Object.fromEntries(m.glyphs.map(g=>[g.char,D.meanInk(g.inkDensity)]))}));
console.log(`${cols}: concluído`);
