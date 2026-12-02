import {appOrigin,mutationOrigins} from '../../../../../lib/supabase/config.server';
import {addMedia,changeMedia,mediaEditor,MediaError} from '../../../../../lib/portfolio-media/service.server';
import {fileLimit,kinds} from '../../../../../lib/portfolio-media/model';

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}) {
  try {
    if (!mutationOrigins(appOrigin()).includes(request.headers.get('origin') ?? '')) throw new MediaError(403,'Origem inválida.');
    const {id} = await params;
    const userId = await mediaEditor(id);
    const type = request.headers.get('content-type') ?? '';
    if (!type.startsWith('multipart/form-data;')) throw new MediaError(415,'Formulário inválido.');
    const reader = request.body?.getReader();
    if (!reader) throw new MediaError(400,'Formulário vazio.');
    const chunks:Buffer[] = [];
    let size = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > fileLimit + 16384) {
        await reader.cancel();
        throw new MediaError(413,'O limite por arquivo é 3 MiB.');
      }
      chunks.push(Buffer.from(chunk.value));
    }
    const form = await new Response(Buffer.concat(chunks),{headers:{'Content-Type':type}}).formData();
    const action = form.get('acao');
    if (action === 'adicionar') {
      const kind = kinds.find(option=>option===form.get('tipo'));
      const file = form.get('arquivo'), alt = form.get('descricao');
      if (!kind || !(file instanceof File) || typeof alt !== 'string') throw new MediaError(422,'Selecione uma mídia e descreva o conteúdo.');
      await addMedia(userId,id,kind,alt.trim(),file);
    } else if (action==='publicar' || action==='ocultar' || action==='remover') {
      await changeMedia(userId,id,String(form.get('id')),action);
    } else throw new MediaError(422,'Escolha uma ação.');
    return Response.json({ok:true});
  } catch (error) {
    const known = error instanceof MediaError;
    return Response.json({message:known?error.message:'Mídia indisponível. Tente novamente.'},{status:known?error.status:503});
  }
}
