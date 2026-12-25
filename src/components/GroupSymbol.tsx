import {CommunityIcon} from './CommunityIcons';

const symbols=['calendar','pin','leaf','people','edit','share','chat','plus'] as const;

export function GroupSymbol({groupId}:{groupId:string}){
 let fingerprint=0;
 for(const character of groupId.toLowerCase()){
  fingerprint=(31*fingerprint+character.charCodeAt(0))>>>0;
 }
 return <CommunityIcon name={symbols[fingerprint%symbols.length]}/>;
}
