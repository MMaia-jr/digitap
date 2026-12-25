import { describe, expect, it } from 'vitest';
import { canActInGroup } from '../../src/lib/communities/hylo-group-policy';

const member={groupId:'grupo',active:true,responsibilities:['participar']};
const manager={...member,responsibilities:['participar','administrar']};

describe('responsabilidades Hylo dentro da comunidade DigItap',()=>{
 it('permite participação ao membro e reserva a gestão ao administrador',()=>{
  expect(canActInGroup(member,'grupo','participar')).toBe(true);
  expect(canActInGroup(member,'grupo','administrar')).toBe(false);
  expect(canActInGroup(manager,'grupo','administrar')).toBe(true);
 });
 it('nega acesso revogado, ausência de vínculo e administração em outro grupo',()=>{
  expect(canActInGroup({...manager,active:false},'grupo',['participar','administrar'])).toBe(false);
  expect(canActInGroup(null,'grupo','participar')).toBe(false);
  expect(canActInGroup(manager,'outro','administrar')).toBe(false);
  expect(canActInGroup(manager,'grupo',[])).toBe(false);
 });
});
