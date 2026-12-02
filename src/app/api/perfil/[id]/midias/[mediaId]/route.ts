import {MediaError,readMedia} from '../../../../../../lib/portfolio-media/service.server';

export async function GET(request:Request,{params}:{params:Promise<{id:string;mediaId:string}>}) {
  try {
    const {id,mediaId} = await params;
    const {bytes,mime} = await readMedia(id,mediaId);
    const headers = new Headers({'Content-Type':mime,'Cache-Control':'private, no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'});
    const range = request.headers.get('range');
    if (!range) return new Response(bytes,{headers});
    const matches = /^bytes=(\d*)-(\d*)$/.exec(range);
    const length = bytes.byteLength;
    const start = matches?.[1] ? Number(matches[1]) : Math.max(0,length-Number(matches?.[2]));
    const end = matches?.[1] && matches[2] ? Math.min(length-1,Number(matches[2])) : length-1;
    if (!matches || !(matches[1] || matches[2]) || !Number.isSafeInteger(start) || start>end) {
      headers.set('Content-Range','bytes */'+length);
      return new Response(null,{status:416,headers});
    }
    headers.set('Content-Range',`bytes ${start}-${end}/${length}`);
    return new Response(bytes.slice(start,end+1),{status:206,headers});
  } catch (error) {
    return new Response(null,{status:error instanceof MediaError?error.status:503,headers:{'Cache-Control':'private, no-store'}});
  }
}
