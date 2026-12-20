'use client';
import {useState} from 'react';
import {NativeTerritoryMap} from './NativeTerritoryMap';
export function PrivateTerritoryReference(){
 const [selected,setSelected]=useState(false);
 return <section className="workspace-panel" aria-labelledby="private-territory-title"><h2 id="private-territory-title">Conhecer o território</h2><p>Base de referência do IBGE. A seleção do mapa não grava nem publica uma associação.</p><NativeTerritoryMap onSelect={()=>setSelected(true)}/>{selected&&<p role="status">Itaperuna selecionada para consulta. Nenhum registro foi alterado.</p>}<p>Associações territoriais ainda não são publicadas. A divulgação depende de revisão e autorização próprias.</p></section>;
}
