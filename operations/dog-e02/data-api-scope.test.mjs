import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const root='/private/tmp/digitap-dog-e02-rehearsal-20261202';
const pg='digitap-dog-e02-pg-20261202';
const fixture=JSON.parse(readFileSync(root+'/oauth-fixture-private.json','utf8'));
assert.match(fixture.owner.id,/^[a-f0-9-]{36}$/);
const sql=q=>execFileSync('docker',['exec','-i',pg,'psql','-h','/tmp','-p','56252','-U','postgres','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'],{input:q,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();
const other=randomUUID();
const ids=JSON.parse(sql(`begin;
insert into auth.users(id,email_confirmed_at) values('${other}',clock_timestamp());
select public.criar_pf_com_sujeito('${fixture.owner.id}','Titular sintético DOG-E02');
select public.criar_pf_com_sujeito('${other}','Outro titular sintético DOG-E02');
do $$ declare r record; a uuid; begin
for r in select p.sujeito_id,p.conta_id from public.pessoas_fisicas p join public.contas_acesso c on c.id=p.conta_id where c.auth_user_id in ('${fixture.owner.id}','${other}') loop
 insert into public.atividades(criada_por_conta_id,sujeito_id,criado_por_sujeito_id,politica_publicacao,titulo,descricao,inicio_previsto,orientacao_acesso)
 values(r.conta_id,r.sujeito_id,r.sujeito_id,'i4','Atividade sintética','Descrição sintética do ensaio isolado',clock_timestamp(),'Apenas ensaio') returning id into a;
 insert into public.confirmacoes(atividade_id,sujeito_id,criada_por_conta_id,tipo,whatsapp) values(a,r.sujeito_id,r.conta_id,'intencao','+5500000000000');
end loop; end $$;
commit;
select json_build_object('own',p.sujeito_id) from public.pessoas_fisicas p join public.contas_acesso c on c.id=p.conta_id where c.auth_user_id='${fixture.owner.id}';`).split('\n').at(-1));
const curl=(path,token)=>{
 let config=`url = ${JSON.stringify('http://127.0.0.1:3000'+path)}\nmax-time=8\n`;
 if(token)config+=`header = ${JSON.stringify('Authorization: Bearer '+token)}\n`;
 const raw=execFileSync('docker',['exec','-i',pg,'curl','-sS','-i','--config','-'],{input:config,encoding:'utf8',stdio:['pipe','pipe','pipe']});
 const i=raw.indexOf('\r\n\r\n');return {status:Number(raw.split(' ')[1]),body:raw.slice(i+4)};
};
const response=curl('/confirmacoes?select=sujeito_id,whatsapp',fixture.tokens.access_token);
const rows=response.status===200?JSON.parse(response.body):[];
const result={status:response.status,revokedOauthReadsOutOfScopePrivateConfirmation:rows.some(r=>r.sujeito_id===ids.own&&r.whatsapp==='+5500000000000'),otherHolderRowsReturned:rows.some(r=>r.sujeito_id!==ids.own),anonymousRows:curl('/confirmacoes?select=id',null).status,liveDataUsed:false};
writeFileSync(root+'/data-api-result.json',JSON.stringify(result,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify(result));
assert.equal(response.status,200,'Data API experiment requires a conclusive native response');
assert.equal(result.otherHolderRowsReturned,false,'existing holder RLS must still isolate tenants');
// This is the acceptance gate, intentionally RED on the existing policy.
assert.equal(result.revokedOauthReadsOutOfScopePrivateConfirmation,false,'SECURITY FAIL: delegated/revoked OAuth token must not read holder confirmation outside its scope');
