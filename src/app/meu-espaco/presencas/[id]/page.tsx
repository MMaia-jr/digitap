import {ManagedPresenceWorkspace} from '../../../../components/ManagedPresenceWorkspace.server';
type Props={params:Promise<{id:string}>;searchParams:Promise<{salvo?:string;erro?:string}>};
export default async function ManagePresence({params,searchParams}:Props){
 const {id}=await params;
 return ManagedPresenceWorkspace({id,notice:await searchParams});
}
