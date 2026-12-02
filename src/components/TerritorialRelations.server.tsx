import {publicTerritorialRelations} from '../lib/territory/relations.server';
import {relationSources,type RelationContext} from '../lib/territory/relations';
import {TerritorialRelations} from './TerritorialRelations';

export async function TerritorialRelationsSection({context}:{context:RelationContext}) {
 if(!relationSources(context).length)return null;
 const items=await publicTerritorialRelations(context).catch(()=>null);
 if(!items)return <p role="status">Não foi possível consultar as relações territoriais agora.</p>;
 return <TerritorialRelations items={items} activityId={'activityId' in context?context.activityId:undefined}/>;
}
