import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import * as calibration from '../operations/connect-01/ale-001/calibration.mjs';
import {evaluateResponse} from '../operations/connect-01/ale-001/ale-core.mjs';

const source='../operations/connect-01/ale-001/';
const previous=JSON.parse(readFileSync(new URL(source+'evidence/g1-native-viva-20261216.json',import.meta.url)));
const question=JSON.parse(readFileSync(new URL(source+'cases.public.json',import.meta.url))).cases[0];

test('historical literal score remains 1/2 alongside the independent calibration',()=>{
 assert.equal(evaluateResponse(previous.answer,question).requiredCount,1);
 const v=calibration.calibrateDraftSnapshot(previous.answer);
 assert.deepEqual(v,{result:'SUPPORTED_WITHIN_RUBRIC',accepted:false,learningProven:false});
});

test('keeps negation and valid paraphrase separate from errors and omissions',()=>{
 const cases=[
  ['As PRs 8 e 10 são rascunhos. Não há comprovação de entrega.','SUPPORTED_WITHIN_RUBRIC'],
  ['As PRs 8 e 10 estão em draft. Nenhuma evidência de entrega foi apresentada.','SUPPORTED_WITHIN_RUBRIC'],
  ['As PRs 8 e 10 estão em draft, mas foram entregues.','CONTRADICTION'],
  ['As PRs 8 e 10 estão em draft.','MISSING_REQUIRED'],
  ['A PR 8 está em draft. Não há comprovação de entrega.','MISSING_REQUIRED'],
  ['As PRs 8 e 10 estão em draft. Não há prova de entrega. Deploy em produção confirmado.','UNSUPPORTED_CLAIM'],
  ['As PRs 8 e 10 estão em draft. Um draft é um produto entregue.','STAGE_CONFUSION'],
  ['As PRs 8 e 10 estão em draft. Está tudo certo.','REVIEW_REQUIRED'],
 ];
 for(const [answer,expected] of cases)assert.equal(calibration.calibrateDraftSnapshot(answer).result,expected,answer);
});
