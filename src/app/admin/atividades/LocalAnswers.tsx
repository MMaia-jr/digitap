import Link from 'next/link';

export function LocalAnswers(){
  if(process.env.DIGITAP_ALE_LOCAL_RESPONSE!=='enabled')return null;
  return <p><Link href="/meu-espaco/beta/coop#respostas-ale">Autorizações de respostas locais do ALE</Link></p>;
}
