import Link from 'next/link';
import {notFound} from 'next/navigation';
import {MemoryWorkspace} from '../../../../components/MemoryWorkspace';
import {uuid} from '../../../../lib/activities/publication';
import {activities} from '../../../../lib/activities/service.server';
import {ActivityError} from '../../../../lib/activities/domain';
import type {MemorySource} from '../../../../lib/memory/domain';
import {memory} from '../../../../lib/memory/service.server';
import {managedProfile} from '../../../../lib/queries/projects.server';

export const dynamic='force-dynamic';

export default async function PrivateMemory({params,searchParams}:{
 params:Promise<{id:string}>;searchParams?:Promise<{realizacao?:string}>;
}){
 const {id}=await params;
 if(!uuid(id))notFound();
 let profile;
 try{profile=await managedProfile(id);}
 catch(error){
  if(error instanceof Error&&error.message==='Acesso indisponível.')notFound();
  throw error;
 }
 const entries=await memory.own(id);
 const realization=(await searchParams)?.realizacao;
 let initialSource:MemorySource|undefined;
 if(typeof realization==='string'&&uuid(realization)&&profile.subject.tipo==='pessoa_fisica'){
  try{
   const activity=await activities.get(realization);
   if(activity.pode_editar&&activity.criado_por_sujeito_id===id){
    const record=await activities.getRecord(activity.id);
    initialSource={
     title:activity.titulo,author:profile.subject.nome_publico,nature:'Registro privado de realização',
     date:String(record.data_realizacao),url:'/dashboard/atividade/'+activity.id+'#realizacao-atividade',license:null,pages:null,
    };
   }
  }catch(error){
   if(!(error instanceof ActivityError)||![403,404].includes(error.status))throw error;
  }
 }
 return <div className="dt-community-page">
  <h1>Memória Viva</h1>
  <p className="dt-breadcrumb">{profile.subject.nome_publico} · <Link href="/meu-espaco/memoria">Trocar presença</Link></p>
  {realization&&!initialSource&&<p role="status">O registro de realização está indisponível para esta presença.</p>}
  <MemoryWorkspace key={initialSource?.url??id} subjectId={id} entries={entries} projects={profile.projects} initialSource={initialSource} standalone/>
 </div>;
}
