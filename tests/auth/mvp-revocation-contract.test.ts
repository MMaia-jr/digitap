import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';

// Preparation contract only: source coverage does not prove live Auth revocation.
describe('MVP-01 native human refresh-session revocation preparation',()=>{
 const source=()=>readFileSync('tests/e2e/convergence-cycle.spec.mjs','utf8');
 it('revokes actual native human refresh credentials and replays the old credential',()=>{
  const journey=source();
  const login=journey.indexOf('nativeAuth.auth.signInWithPassword');
  const capture=journey.indexOf('const oldRefresh=',login);
  const revoke=journey.indexOf("nativeAuth.auth.signOut({scope:'global'})",capture);
  const replay=journey.indexOf('nativeAuth.auth.refreshSession({refresh_token:oldRefresh})',revoke);
  expect(login).toBeGreaterThan(-1);expect(capture).toBeGreaterThan(login);
  expect(revoke).toBeGreaterThan(capture);expect(replay).toBeGreaterThan(revoke);
  expect(journey).toContain('expect(Boolean(replayed.error)).toBe(true)');
  expect(journey).toContain('expect(Boolean(replayed.data.session)).toBe(false)');
 });
 it('preserves exactly two synthetic actors and separately checks unaffected B and fresh A',()=>{
  const journey=source();
  expect(journey.match(/await identity\(\)/g)).toHaveLength(2);
  expect(journey).toContain('expect(await records(foreign.page,other.subjectId)).toEqual([])');
  expect(journey).toContain('const afterRevocation=await session(browser,actor,viewport)');
  expect(journey).toContain('expect(await records(afterRevocation.page,actor.subjectId)).toEqual(recordsAfterVisibility)');
  expect(journey).toContain("dataAuthorizationRevocation:'BLOCKED_NATIVE_HOLDER_OPERATION_MISSING'");
  expect(journey).toContain("oldAccessTokenInvalidation:'NOT_ASSERTED_UNTIL_JWT_EXPIRY'");
  expect(journey).toContain("attach('refresh-session-revocation.json'");
 });
 it('withdraws real public memory access through the owner UI and replays the public read',()=>{
  const journey=source();
  expect(journey).toContain("name:'Compartilhar publicamente esta versão'");
  expect(journey).toContain("name:'Corrigir ou retirar compartilhamento'");
  expect(journey).toContain('expect(publicVisible.records).toEqual([publicMemory])');
  expect(journey).toContain('expect(withdrawnRead.status()).toBe(404)');
  expect(journey).toContain('expect(withdrawnBody).not.toContain(privateValue)');
  expect(journey).toContain('expect(memoryHistory).toEqual([privateMemory,publicMemory])');
  expect(journey).toContain("publicReadRevocation:'PASS'");
 });
});
