/** One tick for the existing watcher. Ports reside with their own authorized executors. */
import {digest} from './formation-state.mjs';

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const need=(valid,code)=>{if(!valid)throw Error(code);};
const unavailable=(step)=>({status:step});

function validateScope(scope){
  need(['request','activity','project','group'].every(key=>typeof scope[key]==='string'&&uuid.test(scope[key])),'WINDOW_SCOPE');
  const daily=scope.contract==='daily-activity-v1';
  need(scope.contract===undefined||daily,'WINDOW_SCOPE');
  need(Number.isSafeInteger(scope.startsAt)&&Number.isSafeInteger(scope.expiresAt)&&
    scope.expiresAt>scope.startsAt&&scope.expiresAt-scope.startsAt<=(daily?86400000:3600000),'WINDOW_SCOPE');
  const roles=[scope.contributor,...(scope.reviewer?[scope.reviewer]:[])];
  need(roles.every(role=>role&&uuid.test(role.mandateId)&&
    ['agent','issuer','subject'].every(key=>typeof role[key]==='string'&&role[key].length>0&&role[key].length<=255))&&
    (!daily||roles.every(role=>role.issuer==='digitap-activity-participant-v1'))&&
    (roles.length===1 || (roles[0].mandateId!==roles[1].mandateId&&
    (roles[0].issuer!==roles[1].issuer||roles[0].subject!==roles[1].subject))),'PARTICIPANT_SCOPE');
  // Hash a fixed projection, never credentials or request text.
  const identity=[scope.request,scope.activity,scope.project,scope.group,scope.startsAt,scope.expiresAt,
    roles.map(({agent,issuer,subject,mandateId})=>[agent,issuer,subject,mandateId])];
  return digest(daily?[scope.contract,...identity]:identity);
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
      if(claim?.terminalStatus)return unavailable(label+'_'+claim.terminalStatus);
      if(claim?.denied)return unavailable(label+'_AUTHORITY_DENIED');
      const terminal=(status,uncertain=true)=>{
        run.claims[role]={...run.claims[role],terminalStatus:status,writeUncertain:uncertain};
        persist();
        return unavailable(label+'_'+status);
      };
      const observed=claim?.observed;
      const observedBinding={operationKey:intent.key,source:intent.source,activityId:intent.activity,
        projectId:intent.project,groupId:intent.group,agent:intent.agent,issuer:intent.issuer,
        subject:intent.subject,mandateId:intent.mandateId};
      if(claim&&(claim.observedEntryId!==undefined||observed!==undefined)){
        if(!observed||claim.observedEntryId!==observed.entryId||
          Object.keys(observedBinding).some(key=>observed[key]!==observedBinding[key])){
          return terminal('RECEIPT_DIVERGENT');
        }
      }
      let result;
      if(claim){
        // After an uncertain delivery only a lookup can move this claim forward.
        try{result=await port.lookup(intent,claim.deliveryHash,claim.observedEntryId);}catch(error){
          if(error?.message==='MCP_AUTHORITY_DENIED')return terminal('AUTHORITY_DENIED');
          if(error?.message==='MCP_RECEIPT_DIVERGENT')return terminal('RECEIPT_DIVERGENT');
          return unavailable('AWAITING_'+label+'_RECEIPT');
        }
        if(result?.status==='RECEIPT_DIVERGENT')return terminal('RECEIPT_DIVERGENT');
        if(!result)return unavailable('AWAITING_'+label+'_RECEIPT');
        if(claim.observedEntryId&&result.entryId!==claim.observedEntryId)return terminal('RECEIPT_DIVERGENT');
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
        // Daily clients bind the prepared result before sending. The journal
        // carries no body or session and a restart must not repeat inference.
        const deliveryHash=port.prepare?await port.prepare(intent,receipt):undefined;
        if(port.prepare)need(typeof deliveryHash==='string'&&/^[a-f0-9]{64}$/.test(deliveryHash),'DELIVERY_HASH');
        if(!active())return unavailable('WINDOW_CLOSED');
        run.claims[role]=deliveryHash?{key:intent.key,deliveryHash,participant:participant.subject,
          mandateId:participant.mandateId,source}:{key:intent.key};
        persist();
        const recordObserved=entryId=>{
          need(typeof entryId==='string'&&uuid.test(entryId)&&entryId!==intent.source&&
            entryId!==scope.request,'CONTRIBUTION_RECEIPT_ID');
          const current=run.claims[role];
          if(current.observedEntryId!==undefined||current.observed!==undefined){
            if(current.observedEntryId!==entryId||!current.observed||
              Object.keys(observedBinding).some(key=>current.observed[key]!==observedBinding[key])){
              throw Error('MCP_RECEIPT_DIVERGENT');
            }
            return;
          }
          run.claims[role]={...current,observedEntryId:entryId,observed:{entryId,...observedBinding},
            writeUncertain:true};
          persist();
        };
        try{result=await port.start(intent,deliveryHash,recordObserved);}catch(error){
          if(error?.message==='MCP_AUTHORITY_DENIED')return terminal('AUTHORITY_DENIED');
          if(error?.message==='MCP_RECEIPT_DIVERGENT')return terminal('RECEIPT_DIVERGENT');
          return unavailable('AWAITING_'+label+'_RECEIPT');
        }
        if(!result)return unavailable('AWAITING_'+label+'_RECEIPT');
      }
      if(!(typeof result.entryId==='string'&&uuid.test(result.entryId)&&result.entryId!==source&&
        result.entryId!==scope.request&&result.key===intent.key&&result.source===source&&
        result.mandateId===intent.mandateId&&result.issuer===intent.issuer&&result.subject===intent.subject)){
        return terminal('RECEIPT_DIVERGENT');
      }
      run.claims[role]={...run.claims[role],entryId:result.entryId,writeUncertain:false};
      persist();
      source=result.entryId;
      if(!active())return unavailable('WINDOW_CLOSED');
    }
    return scope.reviewer
      ? {status:'WAIT_OWNER_CURATION',contribution:run.claims.contributor.entryId,review:run.claims.reviewer.entryId}
      : {status:'RESULT_RECORDED',contribution:run.claims.contributor.entryId};
  }finally{unlock();}
}

// Only an authenticated daily response can supply this activity-local identity.
// Neither the declared technology nor a network address can select a mandate.
export function dailyParticipant(grant){
  need(uuid.test(grant?.participant?.id)&&uuid.test(grant.mandateId)&&
    grant.agent===grant.participant.client&&typeof grant.agent==='string','PARTICIPANT_SCOPE');
  return {issuer:'digitap-activity-participant-v1',subject:grant.participant.id,
    agent:grant.agent,mandateId:grant.mandateId};
}

const wakePrefix='DIGITAP_WAKE_RECEIPT_V1 ';
const wakeFields=['activityId','sourceId','recipientId','receiptId','intent','generation','signalKey','commentId'];
function wakeCorrelation(value){
  need(value&&['activityId','sourceId','recipientId','receiptId'].every(k=>uuid.test(value[k]??''))&&
    /^[a-z-]{1,64}$/.test(value.intent??'')&&Number.isSafeInteger(value.generation)&&value.generation>0&&
    Number.isSafeInteger(value.commentId)&&value.commentId>0&&
    value.signalKey===digest([value.activityId,value.sourceId,value.recipientId,value.intent,value.generation]),
    'WAKE_CORRELATION_SCOPE');
  return Object.fromEntries(wakeFields.map(k=>[k,value[k]]));
}

/** Optional correlation on the real result, never a second contribution.
 * The receiving dispatcher supplies the authenticated read and its own attempt.
 */
export function nativeWakeResult(delivery,signal,receipt,intent,attemptId,now=Date.now()){
  const scope=wakeCorrelation(signal);
  const actor=dailyParticipant(receipt);
  need(scope.recipientId===actor.subject&&scope.sourceId===intent.source&&
    scope.activityId===receipt.activityId&&receipt.request?.id===intent.source&&
    actor.mandateId===intent.mandateId&&uuid.test(attemptId??'')&&
    Number.isFinite(now),'WAKE_RECIPIENT_SCOPE');
  need(typeof delivery?.text==='string'&&!delivery.text.includes(wakePrefix),'WAKE_RESULT_INVALID');
  const line=wakePrefix+JSON.stringify({...scope,attemptId,observedAt:new Date(now).toISOString()});
  const text=delivery.text.trim()+'\n\n'+line;
  need(text.length<=3800,'WAKE_RESULT_TOO_LONG');
  return {...delivery,text};
}

/** Read-only verifier for the existing authenticated recover response.
 * A recovered real result is evidence of receipt, not live process presence.
 * The observer and recipient are pinned by the operator, not by result text.
 */
export function nativeWakeReader({recover,observer,recipient}){
  need(typeof recover==='function'&&uuid.test(observer?.mandateId??'')&&
    typeof observer.agent==='string'&&uuid.test(recipient?.mandateId??'')&&
    typeof recipient.agent==='string'&&uuid.test(recipient?.participantId??''),
    'WAKE_READER_SCOPE');
  return async expected=>{
    const scope=wakeCorrelation(expected);
    need(scope.recipientId===recipient.participantId,'WAKE_RECIPIENT_SCOPE');
    const pair=await recover(scope.sourceId,observer.mandateId);
    need(pair?.status==='RECOVERED'&&pair.accepted===true&&pair.provenance==='SERVER_AGENT'&&
      pair.serverAgent===observer.agent&&pair.agent===observer.agent&&
      pair.mandateId===observer.mandateId&&Array.isArray(pair.entries),'WAKE_READER_AUTHORITY');
    const matches=pair.entries.filter(row=>row?.id!==scope.sourceId&&uuid.test(row?.id??'')&&
      row.source===scope.sourceId&&row.activityId===scope.activityId&&
      row.mandateId===recipient.mandateId&&row.author===recipient.agent&&
      row.participant?.id===recipient.participantId&&row.participant?.client===recipient.agent&&
      ['responder','cooperar'].includes(row.purpose));
    const candidates=matches.map(row=>{
      const lines=typeof row.text==='string'?row.text.split('\n'):[];
      return {lines,marked:lines.filter(line=>line.startsWith(wakePrefix))};
    }).filter(candidate=>candidate.marked.length>0);
    if(!candidates.length)return null;
    need(candidates.length===1,'WAKE_RESULT_AMBIGUOUS');
    const {lines,marked}=candidates[0];
    need(marked.length===1&&lines.at(-1)===marked[0],'WAKE_RESULT_INVALID');
    let proof;
    try{proof=JSON.parse(marked[0].slice(wakePrefix.length));}catch{throw Error('WAKE_RESULT_INVALID');}
    need(proof&&Object.keys(proof).length===wakeFields.length+2&&
      wakeFields.every(k=>proof[k]===scope[k])&&uuid.test(proof.attemptId??'')&&
      typeof proof.observedAt==='string'&&Number.isFinite(Date.parse(proof.observedAt)),
      'WAKE_RESULT_INVALID');
    return proof;
  };
}

// The caller retains its cookie and supplies its own daily HTTP transport.
// The third argument pins the mandate on the server, including on writes.
export function dailyCooperationPort({operate,prepare,clock=Date.now}){
  let prepared;
  const call=(intent,action)=>{
    if(clock()>=intent.expiresAt)throw Error('MCP_AUTHORITY_DENIED');
    return operate(action,intent.source,intent.mandateId);
  };
  const fingerprint=(intent,entry)=>digest([intent.key,entry.text,entry.commit]);
  async function lookup(intent,deliveryHash,observedEntryId){
    need(typeof deliveryHash==='string'&&/^[a-f0-9]{64}$/.test(deliveryHash),'DELIVERY_HASH');
    const pair=await call(intent,{action:'recover'});
    need(pair.mandateId===intent.mandateId&&pair.agent===intent.agent&&
      intent.issuer==='digitap-activity-participant-v1','PARTICIPANT_SCOPE');
    const matches=pair.entries.filter(row=>row.mandateId===intent.mandateId&&
      row.source===intent.source&&row.activityId===intent.activity&&row.author===intent.agent&&
      row.participant?.id===intent.subject&&row.participant.client===intent.agent);
    if(matches.length===0)return null;
    if(matches.length!==1)throw Error('MCP_RECEIPT_AMBIGUOUS');
    const [entry]=matches;
    if(fingerprint(intent,entry)!==deliveryHash)throw Error('MCP_RECEIPT_DIVERGENT');
    const receipt=await call(intent,{action:'confirm',request:{id:intent.source,version:1},
      text:entry.text,commit:entry.commit});
    if(!receipt||typeof receipt!=='object'||typeof receipt.status!=='string')throw Error('MCP_RESPONSE_INVALID');
    if(receipt.status==='AUSENTE')return null;
    if(receipt.status==='INDETERMINADA')throw Error('MCP_RECEIPT_INDETERMINATE');
    if(receipt.status==='DIVERGENTE')throw Error('MCP_RECEIPT_DIVERGENT');
    if(receipt.status!=='CONFIRMADA'||typeof receipt.entryId!=='string')throw Error('MCP_RESPONSE_INVALID');
    if(receipt.entryId!==entry.id)throw Error('MCP_RECEIPT_DIVERGENT');
    if(observedEntryId!==undefined&&receipt.entryId!==observedEntryId)throw Error('MCP_RECEIPT_DIVERGENT');
    return {...intent,entryId:entry.id};
  }
  return {
    async read(intent){
      const receipt=await call(intent,{action:'read'});
      const actor=dailyParticipant(receipt);
      need(Object.keys(actor).every(key=>actor[key]===intent[key]),'PARTICIPANT_SCOPE');
      return receipt;
    },
    async prepare(intent,receipt){
      const {text,commit}=await prepare(receipt);
      need(typeof text==='string'&&text.trim().length>0&&text.length<=3800&&
        typeof commit==='string'&&/^[a-f0-9]{40}$/.test(commit),'DELIVERY_INVALID');
      prepared={text:text.trim().normalize('NFC'),commit};
      return fingerprint(intent,prepared);
    },
    async start(intent,deliveryHash,recordObserved){
      need(typeof recordObserved==='function','OBSERVATION_PERSISTENCE_REQUIRED');
      need(prepared&&fingerprint(intent,prepared)===deliveryHash,'DELIVERY_HASH');
      const delivery=prepared;
      prepared=undefined;
      const sent=await call(intent,{action:'contribute',request:{id:intent.source,version:1},...delivery});
      if(!sent||typeof sent!=='object'||typeof sent.entryId!=='string'||!uuid.test(sent.entryId)){
        throw Error('MCP_RESPONSE_INVALID');
      }
      await recordObserved(sent.entryId);
      const receipt=await lookup(intent,deliveryHash,sent.entryId);
      if(!receipt)return null;
      if(receipt.entryId!==sent.entryId)throw Error('MCP_RECEIPT_DIVERGENT');
      return receipt;
    },
    lookup,
  };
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

