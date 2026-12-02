import {ImageResponse} from 'next/og';
export const alt='A Praça — Feito de gente. Feito aqui.';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function OpenGraphImage(){
 return new ImageResponse(<div style={{position:'relative',display:'flex',width:'100%',height:'100%',padding:76,background:'#081e20',color:'#f4f3e8',fontFamily:'Arial, sans-serif',overflow:'hidden'}}>
  <div style={{position:'absolute',width:420,height:420,borderRadius:220,background:'#174a3c',right:-72,top:-35,display:'flex',alignItems:'center',justifyContent:'center'}}><div style={{width:250,height:250,borderRadius:140,border:'1px solid #c8dda0',background:'#87aa77',opacity:.85}}/></div>
  <div style={{position:'absolute',width:380,height:150,borderRadius:'50%',border:'1px solid #d7e6b544',right:130,bottom:24,transform:'rotate(-15deg)'}}/>
  <div style={{display:'flex',flexDirection:'column',justifyContent:'space-between',position:'relative',width:'100%'}}>
   <div style={{fontSize:28,letterSpacing:5,textTransform:'uppercase',color:'#c8dda0'}}>A Praça · Itaperuna e região</div>
   <div style={{display:'flex',flexDirection:'column',gap:20,maxWidth:790}}><div style={{fontSize:74,fontWeight:700,lineHeight:1.08,letterSpacing:-3}}>A vida acontece quando a gente se encontra.</div><div style={{fontSize:30,color:'#c7d5c5'}}>Tecnologia que cria raízes.</div></div>
   <div style={{fontSize:22,letterSpacing:2,color:'#f4f3e8aa'}}>DIGITAP · CONHEÇA PESSOAS, IDEIAS E AÇÕES LOCAIS</div>
  </div>
 </div>,{...size});
}
