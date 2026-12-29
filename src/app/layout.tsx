import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import './product-system.css';
import { AppHeader } from '../components/AppHeader';
import {publicSiteOrigin} from '../lib/public-site';
export const metadata:Metadata={metadataBase:new URL(publicSiteOrigin()),title:{default:'DigItap',template:'%s — DigItap'},description:'Conheça pessoas, aprenda, organize ideias, encontre oportunidades e descubra o que podemos realizar juntos.',icons:{icon:{url:'/favicon.svg',type:'image/svg+xml'}},robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body data-digitap-interface="terminal"><a className="skip" href="#conteudo">Pular para o conteúdo</a><AppHeader/><main id="conteudo"><div className="terminal-frame" data-terminal-frame aria-hidden="true"><span>┌─ DIGITAP /</span><span>─┐</span></div>{children}</main><footer><p>DigItap é operado provisoriamente por Marcos Antonio Maia Júnior</p><nav aria-label="Governança e contato"><Link href="/governanca">Governança</Link><Link href="/privacidade">Política de privacidade</Link><Link href="/termos">Termos de uso</Link><Link href="/contestacao">Como contestar</Link></nav><p>Contestar publicação ou solicitar correção: <a href="mailto:muralitaperuna@gmail.com">muralitaperuna@gmail.com</a></p><p>Plataforma em beta experimental. Nenhuma parceria confirmada.</p></footer></body></html>;}
