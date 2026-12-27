/** One tick for the existing watcher. Ports reside with their own authorized executors. */
import {digest} from './formation-state.mjs';

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const need=(valid,code)=>{if(!valid)throw Error(code);};
const unavailable=(step)=>({status:step});

function validateScope(scope){
  need(['request','activity','project','group'].every(key=>typeof scope[key]==='string'&&uuid.test(scope[key])),'WINDOW_SCOPE');
  need(Number.isSafeInteger(scope.startsAt)&&Number.isSafeInteger(scope.expiresAt)&&
    scope.expiresAt>scope.startsAt&&scope.expiresAt-scope.startsAt<=3600000,'WINDOW_SCOPE');
  const roles=[scope.contributor,...(scope.reviewer?[scope.reviewer]:[])];
  need(roles.every(role=>role&&uuid.test(role.mandateId)&&
    ['agent','issuer','subject'].every(key=>typeof role[key]==='string'&&role[key].length>0&&role[key].length<=255))&&
    (roles.length===1 || (roles[0].mandateId!==roles[1].mandateId&&
    (roles[0].issuer!==roles[1].issuer||roles[0].subject!==roles[1].subject))),'PARTICIPANT_SCOPE');
  // Hash a fixed projection, never credentials or request text.
  return digest([scope.request,scope.activity,scope.project,scope.group,scope.startsAt,scope.expiresAt,
    roles.map(({agent,issuer,subject,mandateId})=>[agent,issuer,subject,mandateId])]);
}

function checkTask(receipt,scope,participant,source){
  need(receipt?.mandateId===participant.mandateId&&receipt.agent===participant.agent&&
    receipt.projectId===scope.project&&receipt.groupId===scope.group&&receipt.request?.id===source&&
    receipt.request.version===1&&
    (receipt.request.activityId===scope.activity||receipt.request.activity?.id===scope.activity)&&
    (receipt.activityId===undefined||receipt.activityId===scope.activity),'RECEIPT_SCOPE');
}

export async function advanceNativeCooperation(store,scope,ports,clock=Date.now){
  const windowKey=validateScope(scope);
  const active=()=>clock()>=scope.startsAt&&clock()<scope.expiresAt;
  const unlock=store.lease();
  try {
    let state=store.read();
    need(!state.paused,'PAUSED');
    if(!active())return unavailable('WINDOW_CLOSED');
    const saved=state.nativeCooperation?.[scope.request];
    const run=saved??{windowKey,claims:{}};
    need(run.windowKey===windowKey,'WINDOW_CONFLICT');
    const persist=()=>{
      state=store.commit({...state,nativeCooperation:{...state.nativeCooperation,[scope.request]:run}},'NATIVE_COOPERATION');
    };
    let source=scope.request;
    for(const role of scope.reviewer?['contributor','reviewer']:['contributor']){
      if(!active())return unavailable('WINDOW_CLOSED');
      const participant=scope[role];
      const port=ports[role];
      const intent={key:digest([windowKey,participant.mandateId,source]),source,activity:scope.activity,
        project:scope.project,group:scope.group,expiresAt:scope.expiresAt,...participant};
      const claim=run.claims[role];
      if(claim?.entryId){
        source=claim.entryId;
        continue;
      }
      const label=role==='contributor'?'CONTRIBUTION':'REVIEW';
      if(claim?.denied)return unavailable(label+'_AUTHORITY_DENIED');
      let result;
      if(claim){
        // After an uncertain delivery only a lookup can move this claim forward.
        try{result=await port.lookup(intent);}catch{return unavailable('AWAITING_'+label+'_RECEIPT');}
        if(!result)return unavailable('AWAITING_'+label+'_RECEIPT');
      }else{
        let receipt;
        try{receipt=await port?.read(intent);}catch(error){
          if(error?.message==='MCP_AUTHORITY_DENIED'){
            run.claims[role]={key:intent.key,denied:true};
            persist();
            return unavailable(label+'_AUTHORITY_DENIED');
          }
          if(error?.message!=='MCP_UNAVAILABLE')throw error;
        }
        if(!receipt)return unavailable(role.toUpperCase()+'_UNAVAILABLE');
        checkTask(receipt,scope,participant,source);
        if(!active())return unavailable('WINDOW_CLOSED');
        run.claims[role]={key:intent.key};
        persist();
        try{result=await port.start(intent);}catch{return unavailable('AWAITING_'+label+'_RECEIPT');}
        if(!result)return unavailable('AWAITING_'+label+'_RECEIPT');
      }
      need(typeof result.entryId==='string'&&uuid.test(result.entryId)&&result.entryId!==source&&
        result.entryId!==scope.request&&result.key===intent.key&&result.source===source&&
        result.mandateId===intent.mandateId&&result.issuer===intent.issuer&&result.subject===intent.subject,
        'CONTRIBUTION_RECEIPT');
      run.claims[role].entryId=result.entryId;
      persist();
      source=result.entryId;
      if(!active())return unavailable('WINDOW_CLOSED');
    }
    return scope.reviewer
      ? {status:'WAIT_OWNER_CURATION',contribution:run.claims.contributor.entryId,review:run.claims.reviewer.entryId}
      : {status:'RESULT_RECORDED',contribution:run.claims.contributor.entryId};
  }finally{unlock();}
}

/**
 * Bind the native MCP reader to one executor. The credential provider stays
 * with that executor, as do its existing launch and receipt-lookup callbacks.
 */
export function nativeCooperationPort({origin,participant,credential,start,lookup,transport=fetch}){
  const url=new URL(origin);
  need(url.origin===origin&&((url.protocol==='https:'&&url.hostname==='beta-homolog.digitap.com.br'&&!url.port)||
    (url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.port)),'ORIGIN_SCOPE');
  async function read(intent){
    need(intent.mandateId===participant.mandateId&&intent.issuer===participant.issuer&&
      intent.subject===participant.subject&&intent.agent===participant.agent,'PARTICIPANT_SCOPE');
    if(Date.now()>=intent.expiresAt)throw Error('MCP_AUTHORITY_DENIED');
    const token=await credential(intent);
    if(token===null)return null;
    need(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token),'MCP_CREDENTIAL_SCOPE');
    const headers={
      'Content-Type':'application/json',Accept:'application/json, text/event-stream',
      Origin:origin,Authorization:'Bearer '+token,
      'x-digitap-coop-agent':intent.agent,
      'x-digitap-coop-mandate':intent.mandateId,'x-digitap-coop-request':intent.source,
      'x-digitap-coop-issuer':intent.issuer,'x-digitap-coop-subject':intent.subject,
    };
    const request=new Request(origin+'/api/beta/codex',{
      method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(8000),
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',
        params:{name:'read_team_task',arguments:{}}}),
    });
    let response;
    try{response=await transport(request);}catch{throw Error('MCP_UNAVAILABLE');}
    if([401,403].includes(response.status))throw Error('MCP_AUTHORITY_DENIED');
    if([408,429,502,503,504].includes(response.status))throw Error('MCP_UNAVAILABLE');
    need(response.ok,'MCP_RESPONSE_INVALID');
    const reader=response.body?.getReader();
    need(reader,'MCP_RESPONSE_INVALID');
    const decoder=new TextDecoder();
    let body='',size=0;
    try {
      for(;;){
        const part=await reader.read();
        if(part.done)break;
        size+=part.value.byteLength;
        need(size<=65536,'MCP_RESPONSE_INVALID');
        body+=decoder.decode(part.value,{stream:true});
      }
      body+=decoder.decode();
    } finally {
      if(size>65536)await reader.cancel();
      reader.releaseLock();
    }
    const eventStream=response.headers.get('content-type')?.includes('text/event-stream');
    const data=eventStream
      ?body.split(/\r?\n\r?\n/).map(frame=>frame.split(/\r?\n/)
        .filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n'))
        .filter(Boolean).map(frame=>JSON.parse(frame)).filter(frame=>frame?.id===1)
      :[JSON.parse(body)];
    need(data.length===1,'MCP_RESPONSE_INVALID');
    const [rpc]=data;
    const content=rpc.result?.content;
    need(rpc.jsonrpc==='2.0'&&rpc.id===1&&!rpc.error&&!rpc.result?.isError&&
      content?.length===1&&content[0].type==='text'&&typeof content[0].text==='string','MCP_RESPONSE_INVALID');
    return JSON.parse(content[0].text);
  }
  return {read,start,lookup};
}
