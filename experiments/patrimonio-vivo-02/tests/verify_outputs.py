"""Verificações sobre os ARTEFATOS REAIS, além das fixtures unitárias."""
import pathlib,json,hashlib,sqlite3,re,struct,xml.etree.ElementTree as ET
from html.parser import HTMLParser
R=pathlib.Path(__file__).resolve().parents[1]
a=json.loads((R/'inputs/acervo_sao_jose_avahy.json').read_text());m=json.loads((R/'mapa_glifos.json').read_text())
checks=[]
def check(name,condition):
 if not condition:raise AssertionError(name)
 checks.append(name)
counts={'facts':162,'sources':31,'events':27,'scriptural_references':16,'regions':10,'conflicts':4}
for k,v in counts.items():check('contagem '+k,len(a[k])==v)
conn=sqlite3.connect('file:'+str(R/'inputs/acervo_sao_jose_avahy.sqlite')+'?mode=ro',uri=True);conn.row_factory=sqlite3.Row
check('SQLite integrity_check',conn.execute('pragma integrity_check').fetchone()[0]=='ok');check('SQLite foreign_key_check',not conn.execute('pragma foreign_key_check').fetchall())
for key,table,join,fk in [('facts','facts','fact_sources','fact_id'),('events','events','event_sources','event_id'),('scriptural_references','scriptures','scripture_sources','scripture_id'),('conflicts','conflicts','conflict_sources','conflict_id'),('sources','sources',None,None),('regions','regions',None,None)]:
 rows={r['id']:dict(r) for r in conn.execute('select * from '+table)}
 check('JSON/SQLite IDs '+key,set(rows)=={r['id'] for r in a[key]})
 for r in a[key]:
  check('JSON/SQLite registro '+r['id'],all(r.get(k)==v for k,v in rows[r['id']].items()))
  if join:check('JSON/SQLite fontes '+r['id'],sorted(r['source_ids'])==sorted(x[0] for x in conn.execute(f'select source_id from {join} where {fk}=?',(r['id'],))))
matrices={}
for name in ['igreja_ascii_puro.txt','igreja_ascii_semantica.txt']:
 b=(R/name).read_bytes();check('ASCII '+name,all(32<=v<=126 or v==10 for v in b));lines=b.decode('ascii').splitlines();check('malha '+name,len(lines)==131 and all(len(l)==320 for l in lines));matrices[name]=lines
pure=matrices['igreja_ascii_puro.txt'];semantic=matrices['igreja_ascii_semantica.txt'];changed=[]
for y in range(131):
 for x in range(320):
  check('ocupação %s,%s'%(x,y),(pure[y][x]==' ')==(semantic[y][x]==' '))
  if pure[y][x]!=semantic[y][x]:changed.append(y*320+x)
check('limite 1%',len(changed)<=419)
check('mapa por célula',len(m['cells'])==320*131)
for i in changed:check('borda protegida '+str(i),m['cells'][i]['edge']<.22)
records={r['id']:r for k in ['facts','events','scriptural_references'] for r in a[k]}
for run in m['runs']:
 r=records[run['record_id']];check('fonte de '+r['id'],r['source_ids']==run['source_ids']);check('trecho de '+r['id'],semantic[run['y']][run['x']:run['x']+len(run['text'])]==run['text'])
check('somente registros rastreáveis',all(c['record_id'] is None or c['record_id'] in records for c in m['cells']))
check('todas as alterações mapeadas',all(m['cells'][i]['record_id'] for i in changed))
ns='{http://www.w3.org/2000/svg}';svg=ET.parse(R/'igreja_ascii_semantica.svg').getroot()
check('SVG somente desenho textual',all(e.tag in {ns+x for x in ['svg','g','text','tspan','title','desc']} for e in svg.iter()))
check('SVG matriz idêntica',[''.join(e.itertext()) for e in svg.findall('.//'+ns+'text')]==semantic)
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.pre=None;self.matrix={'semanticArt':'','pureArt':''};self.ids=set();self.links=[];self.script='';self.inScript=False;self.imageCount=0;self.stack=[];self.photoInComparison=False
 def handle_starttag(self,tag,attrs):
  d=dict(attrs)
  if d.get('id'):self.ids.add(d['id'])
  if tag=='pre' and d.get('id') in self.matrix:self.pre=d['id']
  if tag=='a' and d.get('href','').startswith('#'):self.links.append(d['href'][1:])
  if tag=='script':self.inScript=True
  if tag=='details':self.stack.append(d.get('id'))
  if tag=='img':self.imageCount+=1;self.photoInComparison='comparison' in self.stack
 def handle_endtag(self,tag):
  if tag=='pre':self.pre=None
  if tag=='script':self.inScript=False
  if tag=='details' and self.stack:self.stack.pop()
 def handle_data(self,data):
  if self.pre:self.matrix[self.pre]+=data
  if self.inScript:self.script+=data
p=Parser();raw=(R/'igreja_ascii_semantica.html').read_text();p.feed(raw)
check('HTML matriz semântica idêntica',p.matrix['semanticArt']=='\n'.join(semantic));check('HTML matriz pura idêntica',p.matrix['pureArt']=='\n'.join(pure))
check('fotografia apenas no comparador',p.imageCount==1 and p.photoInComparison)
check('sem fundo raster ou máscaras CSS',not re.search(r'(background-image|mask-image|<canvas|<svg|<path)',raw,re.I))
check('todos os destinos de teclado existem',all(x in p.ids for x in p.links))
for k in ['facts','sources','events','scriptural_references','conflicts']:
 check('HTML conserva '+k,all(r['id'] in p.ids for r in a[k]))
 for r in a[k]:
  for textkey in ['statement','summary','description','resolution']:
   if r.get(textkey):check('conteúdo integral '+r['id']+' '+textkey,__import__('html').escape(r[textkey]) in raw)
(R/'evidence/browser-inline.js').write_text(p.script)
png=(R/'preview_ascii.png').read_bytes();check('PNG real',png[:8]==b'\x89PNG\r\n\x1a\n');check('PNG dimensões',struct.unpack('>II',png[16:24])==(3200,2358))
summary={'status':'passed','assertions':len(checks),'counts':counts,'width':320,'height':131,'insertions':len(m['runs']),'changed_cells':len(changed),'changed_percent':round(len(changed)/(320*131)*100,4),'matrix_hashes':{k:hashlib.sha256((R/k).read_bytes()).hexdigest() for k in matrices},'browser_interaction':'não homologada; ver evidence/browser.txt'}
(R/'evidence/output-verification.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(json.dumps(summary,ensure_ascii=False,indent=2))
