import { notFound, redirect } from 'next/navigation';
import { CommunityWorkspace } from '../../../components/CommunityWorkspace';
import { privateCommunityEnabled } from '../../../lib/communities/config.server';
import { workspaceDirectory } from '../../../components/AuthenticatedWorkspace';
import { discussionEnabled } from '../../../lib/discussions/service.server';
import { ActivityError } from '../../../lib/activities/domain';
import { createCommunityGroup } from './actions';

export const dynamic='force-dynamic';

export default async function CommunityPage({searchParams}:{searchParams:Promise<{erro?:string}>}){
 if(!privateCommunityEnabled())notFound();
 let entries;
 try{
  entries=await workspaceDirectory();
 }catch(error){
  if(error instanceof ActivityError&&error.status===401)redirect('/login');
  if(error instanceof ActivityError&&[403,404].includes(error.status))notFound();
  throw error;
 }
 const {erro}=await searchParams;
 return <CommunityWorkspace entries={entries} discussions={discussionEnabled()} createGroup={createCommunityGroup} error={erro}/>;
}
