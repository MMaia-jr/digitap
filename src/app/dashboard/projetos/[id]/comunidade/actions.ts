'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ActivityError } from '../../../../../lib/activities/domain';
import { uuid } from '../../../../../lib/activities/publication';
import { privateCommunity } from '../../../../../lib/communities/private-community.server';

export async function changePrivateCommunity(form:FormData) {
 const projectId=form.get('project');
 if(!uuid(projectId))redirect('/dashboard');
 const path='/dashboard/projetos/'+projectId+'/comunidade';
 const action=form.get('action');
 let error:string|undefined;
 try {
  if(action==='create')await privateCommunity(String(projectId),{
   kind:'create',communityName:String(form.get('community')??''),groupName:String(form.get('group')??''),
  });
  else if(action==='add'||action==='remove')await privateCommunity(String(projectId),{
   kind:action,membershipId:String(form.get('member')??''),groupId:String(form.get('groupId')??''),
  });
  else throw new ActivityError(422,'Ação indisponível.');
 }catch(cause){
  error=cause instanceof ActivityError?cause.message:'Não foi possível atualizar o grupo.';
 }
 if(!error){
  revalidatePath('/dashboard','layout');
  revalidatePath('/meu-espaco','layout');
 }
 redirect(error?path+'?erro='+encodeURIComponent(error):path);
}
