import {createPublicMcpHttp} from '../../../lib/memory/mcp-public.server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
const handle=createPublicMcpHttp();
export const POST=(request:Request)=>handle(request);
export const GET=(request:Request)=>handle(request);
