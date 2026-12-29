// SPDX-License-Identifier: Apache-2.0
// Modified from Hylo, apps/web/src/store/selectors/hasResponsibilityForGroup.js
// at a733ba16f37220348eaf2f9d9b372ba2be4bfd84. See NOTICE.hylo.
type Membership = {groupId:string; active:boolean; responsibilities:readonly string[]};

export function canActInGroup(
 membership:Membership|null,groupId:string,responsibility:string|readonly string[],
) {
 if(!membership?.active||membership.groupId!==groupId)return false;
 const checkResponsibilities = Array.isArray(responsibility) ? responsibility : [responsibility];
 return membership.responsibilities.some(title => checkResponsibilities.includes(title));
}
