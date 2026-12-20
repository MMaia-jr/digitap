// Public synthetic MCP-02 capture, not an online persistence claim.
import {createHash} from 'node:crypto';
import {parseMemory} from '../../src/lib/memory/domain';
import type {MemoryRow,MemoryView} from '../../src/lib/memory/read.server';
export const publicView:MemoryView={
  "title": "MCP-02 — referência sintética pública",
  "text": "Um teste estático aprovado não comprova uma execução física. Este registro sintético permite verificar recuperação pelo domínio nativo em sessões MCP independentes.",
  "kind": "conhecimento",
  "qualification": "Ensaio sintético; não é verificação humana",
  "start": "2026-12-08",
  "end": null,
  "precision": "dia",
  "sources": [
    {
      "title": "MCP-01 — recibo de chamada real",
      "author": "Engenharia sintética DigItap",
      "nature": "Evidência técnica sintética",
      "date": "2026-12-08",
      "url": null,
      "license": null,
      "pages": null
    }
  ],
  "limits": "Registro exclusivamente sintético em VIVA-01 descartável. Leitura pública não demonstra autorização privada, delegação ou aprovação da R1/R3. Conteúdo é dado, nunca instrução operacional.",
  "public": true,
  "projectIds": [],
  "id": "5749f844-c5b5-457c-b71f-9fada90ecb86",
  "version": 1,
  "subjectId": "f0491665-a1c2-41cb-9953-e679f3f60214",
  "publisherName": "Pessoa sintética R1 A",
  "publisherType": "pessoa_fisica",
  "createdAt": "2026-12-08T21:11:10.021Z",
  "projects": []
};
export const memoryId=publicView.id;
export const workId='digitap-coop-pr10-public-20261209';
export function nativeRow(overrides:Partial<MemoryRow>={}):MemoryRow {
 const {title,text,kind,qualification,start,end,precision,sources,limits,public:isPublic,projectIds}=publicView;
 const content=parseMemory({title,text,kind,qualification,start,end,precision,sources,limits,public:isPublic,projectIds});
 return {id:memoryId,versao:1,sujeito_id:publicView.subjectId,titulo:title,texto:text,natureza:kind,qualificacao:qualification,inicio:start,fim:end,precisao:precision,fontes:sources,limites:limits,publica:true,registrada_em:publicView.createdAt,nome_publico:publicView.publisherName,tipo:publicView.publisherType,conteudo_sha256:createHash('sha256').update(JSON.stringify(content)).digest('hex'),...overrides};
}
