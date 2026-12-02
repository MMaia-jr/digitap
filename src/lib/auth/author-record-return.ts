import {uuid} from '../activities/publication';
import {actionTemplates} from '../actions/catalog';

/** Closed destinations only. Resuming a visit never performs a mutation. */
export function discoveryReturn(templateId:unknown, needId?:unknown) {
  if(typeof templateId==='string'&&actionTemplates.some(item=>item.id===templateId))
    return '/dashboard/pessoa-fisica/nova?modelo='+encodeURIComponent(templateId);
  return uuid(needId)?'/encontros#necessidade-'+String(needId).toLowerCase():null;
}

export function authorRecordReturn(activityId: unknown) {
  return uuid(activityId) ? '/atividade/' + activityId + '#registros-autorais-titulo' : null;
}

export function cooperationReturn(activityId:unknown) {
  return uuid(activityId) ? '/atividade/' + activityId + '/cooperacao' : null;
}

export function ideaReturn(ideaId: unknown, version?: unknown) {
  if (typeof ideaId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ideaId)) return null;
  const validVersion = typeof version === 'string' && /^[1-9][0-9]{0,9}$/.test(version) && Number(version) <= 2147483647;
  return '/meu-espaco/ideia?ideia=' + ideaId + (validVersion ? '&versao=' + version : '');
}

/** Commercial intent is navigation only, never a command. */
export function commerceReturn(mode:unknown,purchase?:unknown,subject?:unknown){
 if(!['comprar','vender'].includes(String(mode))||(purchase!==undefined&&purchase!==null&&!uuid(purchase))||(subject!==undefined&&subject!==null&&!uuid(subject)))return null;
 const q=new URLSearchParams();if(mode==='vender')q.set('modo','vender');if(uuid(purchase))q.set('pedido',String(purchase));if(uuid(subject))q.set('presenca',String(subject));return '/meu-espaco/compras'+(q.size?'?'+q:'');
}
