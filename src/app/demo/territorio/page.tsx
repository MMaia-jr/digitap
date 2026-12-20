import {TerritoryExplorer} from '../../../components/TerritoryExplorer';
import {readingContext} from '../../../lib/territory/exploration';
export default async function DemoTerritory({searchParams}:{searchParams?:Promise<Record<string,string|string[]|undefined>>}){return <TerritoryExplorer {...readingContext(await searchParams??{})}/>;}
