'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ActivityError } from '../../../lib/activities/domain';
import { communityProjectGroup, privateCommunity } from '../../../lib/communities/private-community.server';

export async function createCommunityGroup(form:FormData) {
 const directory='/dashboard/comunidade';
 try {
  const project=String(form.get('project')??'');
  const communityId=String(form.get('community')??'');
  const groupName=String(form.get('group')??'');
  if(project==='new'){
   await communityProjectGroup(communityId,groupName,String(form.get('request')??''));
  }else{
   await privateCommunity(project,{kind:'create',communityId,communityName:'',groupName});
  }
 }catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  const reason=error instanceof ActivityError?error.message:'Não foi possível criar o grupo.';
  redirect(directory+'?erro='+encodeURIComponent(reason));
 }
 revalidatePath('/dashboard','layout');
 revalidatePath('/meu-espaco','layout');
 redirect(directory);
}
