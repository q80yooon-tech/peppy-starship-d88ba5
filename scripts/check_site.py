from lxml import html
from pathlib import Path
from urllib.parse import urlsplit,unquote
from collections import Counter
from xml.etree import ElementTree as ET
S=Path(__file__).resolve().parent.parent/'site'; docs=list(S.rglob('*.html'));errors=[];canon=Counter();links=0
def resolve(url,cur):
 p=urlsplit(url)
 if p.scheme or p.netloc:
  if p.netloc!='pinkpdfplus.com':return None
  url=p.path
 else:url=p.path
 if not url:return cur
 if url.startswith('/'):f=S/unquote(url.lstrip('/'))
 else:f=cur.parent/unquote(url)
 if f.is_dir():f=f/'index.html'
 if not f.exists() and not f.suffix:f=f.with_suffix('.html')
 return f
for f in docs:
 doc=html.parse(str(f));ids=Counter(doc.xpath('//*[@id]/@id'))
 for id,count in ids.items():
  if count>1:errors.append((str(f),f'Duplicate id: {id}'))
 c=doc.xpath('//link[@rel="canonical"]/@href')
 for i in c:canon[i]+=1
 if f.name!='404.html' and len(doc.xpath('//h1'))!=1:errors.append((str(f),'H1 count '+str(len(doc.xpath('//h1')))))
 for a in doc.xpath('//*[@href]/@href|//script[@src]/@src|//img[@src]/@src'):
  if a.startswith(('mailto:','tel:','data:','javascript:','#')):continue
  target=resolve(a,f);links+=1
  if target is not None and not target.exists():errors.append((str(f.relative_to(S)),a))
for url,n in canon.items():
 if n>1:errors.append((url,'duplicate canonical'))
sm=[x.text for x in ET.parse(S/'sitemap.xml').getroot().iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
for u in sm:
 p=resolve(u,S/'index.html')
 if not p or not p.exists():errors.append(('sitemap',u))
 elif u not in html.parse(str(p)).xpath('//link[@rel="canonical"]/@href'):errors.append(('canonical mismatch',u))
print('HTML pages',len(docs),'internal+external links checked',links,'sitemap URLs',len(sm),'errors',len(errors))
for error in errors[:80]:print(error)

raise SystemExit(1 if errors else 0)
