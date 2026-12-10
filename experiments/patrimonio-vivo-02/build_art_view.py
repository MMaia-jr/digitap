"""Acrescenta arte textual ao explorador sem imagens de fundo; HTML autocontido."""
import pathlib,json,html,base64
R=pathlib.Path(__file__).resolve().parent
m=json.loads((R/'mapa_glifos.json').read_text());a=json.loads((R/'inputs/acervo_sao_jose_avahy.json').read_text());e=html.escape
records={r['id']:r for k in ['facts','events','scriptural_references'] for r in a[k]}
starts={(r['x'],r['y']):r for r in m['runs']}
def colored(line,y,start=0,end=None):
 end=len(line) if end is None else end;out=[];x=start
 while x<end:
  stop=x+1;color=m['colors'][y*m['width']+x]
  while stop<end and m['colors'][y*m['width']+stop]==color and (stop,y) not in starts:stop+=1
  out.append(f'<span aria-hidden="true" style="color:{color}">{e(line[x:stop])}</span>');x=stop
 return ''.join(out)
rows=[]
for y,line in enumerate(m['lines']):
 row=[];x=0
 while x<len(line):
  run=starts.get((x,y))
  if run:
   r=records[run['record_id']];label=r.get('statement') or r.get('title') or r.get('summary');end=x+len(run['text'])
   row.append(f'<a class="token" data-region="{run["region"]}" href="#{run["record_id"]}" aria-label="{e(run["record_id"]+": "+label,quote=True)}" title="{e(label,quote=True)}">{colored(line,y,x,end)}</a>');x=end
  else:
   end=x+1
   while end<len(line) and (end,y) not in starts:end+=1
   row.append(colored(line,y,x,end));x=end
 rows.append(''.join(row))
art='\n'.join(rows)
pure=(R/'igreja_ascii_puro.txt').read_text().rstrip('\n')
photo='data:image/png;base64,'+base64.b64encode((R/'inputs/referencia_frontal.png').read_bytes()).decode()
base=(R/'explorador_acervo.html').read_text()
base=base.replace('<a href="atelier.html">Abrir compositor</a>','<a href="#obra">Ver obra</a><a href="igreja_ascii_semantica.svg">SVG textual</a><a href="preview_ascii.png">PNG renderizado</a>')
start=base.index('<p class="notice">');end=base.index('</p>',start)+4
options=''.join(f'<option value="{r["id"]}">{e(r["title"])}</option>' for r in a['regions'])
intro=f'''<section id="obra" aria-labelledby="obra-title"><small>320 COLUNAS / 131 LINHAS / 41.920 CÉLULAS</small><h2 id="obra-title">Uma igreja feita de código.</h2><p>Duas torres e suas cruzes, o painel de São José, o vitral, a porta e a gruta entre escadarias: a forma vem da fotografia; os trechos navegáveis recuperam sua memória.</p><p>Use Tab para percorrer os trechos e Enter para ler o registro integral. As regiões também estão disponíveis no filtro do acervo. {len(m['runs'])} trechos foram inseridos; os demais registros permanecem consultáveis abaixo.</p><div class="toolbar"><label for="zoom">Ampliação</label><input id="zoom" type="range" min="3" max="24" value="7" step="0.25"><button id="fit">Ajustar à largura</button><button id="toggleArt" aria-pressed="false">Ver ASCII puro</button><label>Destacar região <select id="focusRegion"><option value="">Sem destaque</option>{options}</select></label><button id="mono" aria-pressed="false">Monocromático</button></div><div class="art-scroll" tabindex="0" aria-label="Área da arte com rolagem horizontal"><pre id="semanticArt" aria-label="Arte ASCII semântica; trechos documentais navegáveis">{art}</pre><pre id="pureArt" hidden role="img" aria-label="Versão ASCII pura, mesma geometria, sem trechos históricos">{e(pure)}</pre></div><p class="muted">Fonte visual: fotografia publicada pela Diocese de Campos, recortada da captura fornecida pelo solicitante. Autorização do autor declarada pelo solicitante em 10/12/2026; nome do fotógrafo não identificado na captura. Conversão pelo núcleo MIT do Asciify, com adaptação raster nativa. Nenhum redesenho generativo.</p></section>
<details id="comparison"><summary>Comparar fotografia, ASCII puro e composição semântica</summary><p>Comparação visual; a fotografia só aparece neste painel, nunca sob os caracteres.</p><div class="compare"><figure><figcaption>Fotografia de referência</figcaption><img src="{photo}" alt="Referência frontal da Matriz São José do Avahy, com torres, painel e escadarias"></figure><figure><figcaption>ASCII puro</figcaption><pre class="compare-art">{e(pure)}</pre></figure><figure><figcaption>Composição semântica</figcaption><pre class="compare-art">{art}</pre></figure></div></details>'''
constellation=[]
for run in m['runs']:
 sid=run['record_id'];edges=' + '.join(f'<a href="#{source}">{source}</a>' for source in run['source_ids'])
 constellation.append(f'<a href="#{sid}">{sid}</a> -- {edges}')
intro+='<details><summary>Constelação documental: relações entre trechos e fontes</summary><p>Cada ligação recupera um registro ou uma fonte do acervo. Não representa relações históricas novas.</p><pre style="font-size:14px;line-height:1.7">'+'\n'.join(constellation)+'</pre></details>'
base=base[:start]+intro+base[end:]
css=(R/'ui.css').read_text()+'''\n.art-scroll{overflow:auto;max-height:85vh;border:1px solid #254459;border-radius:8px;background:#050a15;padding:16px}pre{font-family:Menlo,"Courier New",monospace;font-variant-ligatures:none;white-space:pre;font-weight:400;letter-spacing:0;margin:0;color:#74c9ff}.token{text-decoration:none}.token:focus-visible,.token.selected{outline:1px solid #ff7bdf;outline-offset:1px}.monochrome span{color:#74c9ff!important}.compare{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.compare figure{margin:0;overflow:auto}.compare img{width:100%;height:auto}.compare-art{font-size:3px;line-height:3.272727px;max-height:60vh;overflow:auto}h2{font-size:clamp(1.5rem,3vw,2.4rem)}article:target{border-color:#ed86df}small{letter-spacing:.04em}#semanticArt,#pureArt{font-size:7px;line-height:7.636363px}#obra{margin-bottom:40px}details{margin:28px 0}button:hover{border-color:#00eff3}@media(max-width:750px){header,main{padding:20px}.compare{grid-template-columns:1fr}}'''
script=(R/'explorer.js').read_text()+'''\nconst art=$('semanticArt'),pure=$('pureArt');
function zoom(){const size=Number($('zoom').value);for(const el of [art,pure]){el.style.fontSize=size+'px';el.style.lineHeight=(size*.6/.55)+'px';}}
$('zoom').addEventListener('input',zoom);
$('fit').onclick=()=>{$('zoom').value=Math.max(3,Math.min(24,(art.parentElement.clientWidth-36)/(320*.6)));zoom();};
$('toggleArt').onclick=()=>{const show=!pure.hidden;pure.hidden=show;art.hidden=!show;$('toggleArt').setAttribute('aria-pressed',String(!show));$('toggleArt').textContent=show?'Ver ASCII puro':'Ver composição semântica';};
$('focusRegion').onchange=()=>{const id=$('focusRegion').value;for(const link of document.querySelectorAll('.token'))link.classList.toggle('selected',!!id&&link.dataset.region===id);};
$('mono').onclick=()=>{const active=art.classList.toggle('monochrome');$('mono').setAttribute('aria-pressed',String(active));};
for(const link of document.querySelectorAll('.token'))link.addEventListener('click',()=>{const target=document.querySelector(link.getAttribute('href'));$('reset').click();if(target){target.tabIndex=-1;target.focus();}});
for(const card of cards){const kind=card.dataset.kind;if(kind==='sources'){const button=document.createElement('button');button.textContent='Ver registros ligados a esta fonte';button.onclick=()=>{$('reset').click();$('search').value=card.id;filter();$('records').scrollIntoView();};card.append(button);}}
$('fit').click();zoom();
'''
base=base.replace('<link rel="stylesheet" href="ui.css">',f'<style>{css}</style>').replace('<script src="explorer.js"></script>',f'<script>{script}</script>')
(R/'igreja_ascii_semantica.html').write_text(base)
