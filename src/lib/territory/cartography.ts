import municipality from './itaperuna-2023.json';
// Data adapter only. Rendering, projection, camera, gestures and filters belong to MapLibre.
const points=municipality.features[0].geometry.coordinates.flat();
export const municipalBounds:[[number,number],[number,number]]=[
 [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],
 [Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],
];
export const mapStyle={
 version:8 as const,
 sources:{municipality:{type:'geojson' as const,data:municipality,
  attribution:'Fonte: IBGE · MMD 2023 · SIRGAS 2000 · licença compatível CC BY 4.0'}},
 layers:[
  {id:'paper',type:'background' as const,paint:{'background-color':'#e9eee3'}},
  {id:'municipality-fill',type:'fill' as const,source:'municipality',filter:['==',['get','CD_MUN'],'3302205'],paint:{'fill-color':'#8faf7b','fill-opacity':.55}},
  {id:'municipality-border',type:'line' as const,source:'municipality',paint:{'line-color':'#2d6347','line-width':2}},
 ],
};
