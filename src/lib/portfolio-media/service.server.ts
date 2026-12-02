import 'server-only';
import {randomUUID} from 'node:crypto';
import {withTransaction, type Sql} from '../database.server';
import {profileUser, ownedProfile} from '../queries/profiles.server';
import {publicActivities} from '../queries/public.server';
import {adminClient} from '../supabase/admin.server';
import {uuid} from '../activities/publication';
import {fileLimit, profileLimit, type ProfileMedia, type MediaKind} from './model';
import {normalizeMedia} from './normalize';
import {identityMediaKind,publicIdentitySubjects,portfolioMediaEnabled} from './identity-publication.server';

const bucketId = 'digitap-portfolio-media';
export function mediaEnabled() {
  return portfolioMediaEnabled();
}
export class MediaError extends Error {
  constructor(readonly status:number, message:string) { super(message); }
}
const unavailable = () => new MediaError(503,'Mídia indisponível. Tente novamente.');
const denied = () => new MediaError(404,'Mídia indisponível para este acesso.');
function scope(subjectId:string) {
  if (!mediaEnabled() || !uuid(subjectId)) throw denied();
}
export async function mediaEditor(subjectId:string) {
  scope(subjectId);
  const user = await profileUser();
  if (!user?.email_confirmed_at) throw denied();
  await withTransaction(sql => checkEditor(sql,user.id,subjectId));
  return user.id;
}
async function checkEditor(sql:Sql, userId:string, subjectId:string) {
  if (!await ownedProfile(sql,userId,subjectId,true)) throw denied();
}
async function store() {
  const storage = adminClient().storage;
  const bucket = await storage.getBucket(bucketId);
  if (bucket.error || bucket.data.public !== false || Number(bucket.data.file_size_limit) !== fileLimit) throw unavailable();
  return storage.from(bucketId);
}
function objectPath(subjectId:string, row:Pick<ProfileMedia,'id'|'tipo'>) {
  return subjectId + '/' + row.id + (row.tipo === 'video' ? '.mp4' : '.webp');
}
export async function listMedia(subjectId:string, edit=false) {
  if (!mediaEnabled()) return [];
  if (edit) await mediaEditor(subjectId);
  const items=await withTransaction(async sql => (await sql.query<ProfileMedia>(
    'select id,tipo,descricao,publica,pronta from public.midias_portfolio where sujeito_id=$1 and ($2 or (pronta and publica)) order by criada_em,id',
    [subjectId,edit])).rows);
  if(edit)return items;
  const [identityEligible,activityEligible]=await Promise.all([
    items.some(item=>identityMediaKind(item.tipo))?withTransaction(sql=>publicIdentitySubjects(sql,[subjectId])).then(ids=>ids.has(subjectId)):false,
    items.some(item=>!identityMediaKind(item.tipo))?publicActivities.byPublisher(subjectId).then(rows=>rows.length>0):false,
  ]);
  return items.filter(item=>item.pronta&&item.publica&&(identityMediaKind(item.tipo)?identityEligible:activityEligible));
}
export async function addMedia(userId:string,subjectId:string,tipo:MediaKind,descricao:string,file:File) {
  if (!descricao || descricao.length > 1600 || !file.size || file.size > fileLimit) throw new MediaError(422,'Confira a descrição e o limite de 3 MiB.');
  const storage = await store();
  const id = randomUUID();
  await withTransaction(async sql => {
    await checkEditor(sql,userId,subjectId);
    const {rows} = await sql.query<{tipo:MediaKind}>('select tipo from public.midias_portfolio where sujeito_id=$1',[subjectId]);
    if (rows.length >= profileLimit) throw new MediaError(409,'Remova uma mídia para liberar espaço neste perfil.');
    if (['retrato','capa'].includes(tipo) && rows.some(r=>r.tipo===tipo)) throw new MediaError(409,'Remova a imagem anterior para substituí-la.');
    await sql.query('insert into public.midias_portfolio (id,sujeito_id,tipo,descricao) values($1,$2,$3,$4)',[id,subjectId,tipo,descricao]);
  });
  const path = objectPath(subjectId,{id,tipo});
  try {
    const bytes = await normalizeMedia(Buffer.from(await file.arrayBuffer()),tipo).catch(()=>{
      throw new MediaError(422,'Use foto JPEG, PNG ou WebP ou vídeo MP4 H.264/AAC de até 30 segundos e Full HD.');
    });
    const result = await storage.upload(path,bytes,{upsert:false,contentType:tipo==='video'?'video/mp4':'image/webp',cacheControl:'0'});
    if (result.error) throw unavailable();
    await withTransaction(async sql => {
      await checkEditor(sql,userId,subjectId);
      if (!(await sql.query('update public.midias_portfolio set pronta=true where id=$1 and sujeito_id=$2 and not removendo',[id,subjectId])).rowCount) throw denied();
    });
  } catch (error) {
    // Preserve the reservation for retrying removal if storage is unavailable.
    if (!(await storage.remove([path])).error) await withTransaction(sql=>sql.query('delete from public.midias_portfolio where id=$1 and not pronta',[id]));
    throw error;
  }
}
export async function changeMedia(userId:string,subjectId:string,id:string,action:'publicar'|'ocultar'|'remover') {
  if (!uuid(id)) throw denied();
  const row = await withTransaction(async sql => {
    await checkEditor(sql,userId,subjectId);
    if(action==='publicar'){
      const target=(await sql.query<Pick<ProfileMedia,'tipo'>>('select tipo from public.midias_portfolio where sujeito_id=$1 and id=$2 and pronta for update',[subjectId,id])).rows[0];
      if(!target)throw denied();
      if(identityMediaKind(target.tipo)&&!(await publicIdentitySubjects(sql,[subjectId])).has(subjectId))
        throw new MediaError(403,'Esta presença ainda não atende aos critérios de apresentação pública.');
    }
    const result = await sql.query<ProfileMedia>(
      'update public.midias_portfolio set publica=$3, pronta=pronta and $4, removendo=not $4 where sujeito_id=$1 and id=$2 and (pronta or $4=false) returning id,tipo',
      [subjectId,id,action==='publicar',action!=='remover']);
    if (!result.rows[0]) throw denied();
    return result.rows[0];
  });
  if (action === 'remover') {
    const storage = await store();
    if ((await storage.remove([objectPath(subjectId,row)])).error) throw unavailable();
    await withTransaction(sql=>sql.query('delete from public.midias_portfolio where sujeito_id=$1 and id=$2 and not pronta',[subjectId,id]));
  }
}
export async function readMedia(subjectId:string,id:string) {
  scope(subjectId);
  if (!uuid(id)) throw denied();
  const row = await withTransaction(async sql=>(await sql.query<ProfileMedia>(
    'select id,tipo,publica from public.midias_portfolio where sujeito_id=$1 and id=$2 and pronta',[subjectId,id])).rows[0]);
  if (!row) throw denied();
  const publiclyReadable=row.publica&&(identityMediaKind(row.tipo)
    ?(await withTransaction(sql=>publicIdentitySubjects(sql,[subjectId]))).has(subjectId)
    :(await publicActivities.byPublisher(subjectId)).length>0);
  if (!publiclyReadable) await mediaEditor(subjectId);
  const storage = await store();
  const {data,error} = await storage.download(objectPath(subjectId,row));
  if (error || !data || data.size > fileLimit) throw unavailable();
  return {bytes:await data.arrayBuffer(), mime:row.tipo==='video'?'video/mp4':'image/webp'};
}
