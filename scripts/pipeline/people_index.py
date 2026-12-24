"""Index of politician articles + matcher name -> article"""
import json, os, pickle, re, unicodedata
import wiki as w
from rapidfuzz import fuzz,process
F = os.path.join(os.path.dirname(w.DB), 'pidx.pkl')
def norm(s):
    s=unicodedata.normalize('NFKD',s); s=''.join(c for c in s if not unicodedata.combining(c)).lower()
    s=re.sub(r'\(.*?\)','',s); s=re.sub(r"\b(dr|shri|smt|sir|lt|gen|general|col|colonel|major|maj|brig|brigadier|captain|capt|justice|pandit|prof|professor|thiru|raja|mr|ret|retd|retired|avsm|pvsm|admiral|air|marshal|chief|hon|rev|padma|ips|ias)\b\.?",' ',s)
    s=re.sub(r'[^a-z0-9 ]',' ',s); return re.sub(r'\s+',' ',s).strip()
def build():
    rows=w._c.execute("""select name,description,qid,image,substr(infoboxes,1,20000) ib, substr(abstract,1,600) ab from a
      where (regexp_matches(coalesce(description,''),'(?i)politic|minister|governor|president|jurist|judge|statesman|civil servant|administrator|bureaucrat|activist|leader|freedom|officer|diplomat|lawyer|speaker|commissioner|India|general|premier|monk|justice|attorney|auditor|navy|army') or infoboxes like '%Infobox officeholder%' or infoboxes like '%politician%')
      and (infoboxes is not null or abstract is not null)""").fetchall()
    out=[]
    for n,d,q,im,ib,ab in rows:
        if re.search(r'^(List of|Chief Minister|Governor of|\d{4} )',n): continue
        bx=re.search(r'"name":"Infobox ([^"]+)"',ib or ''); bx=bx.group(1) if bx else ''
        if not re.search(r'officeholder|person|politician|judge|minister|royalty|military|governor|monarch|academic|writer|scientist|economist|cricketer|sports|actor|artist|religious|Hindu|president|prime|biography|criminal|musical|celebrity|MP|legislator|revolution|civil|judiciary|diplomat|speaker',bx,re.I): 
            if not re.search(r'politic|minister|governor|jurist|judge|justice|attorney|auditor|commissioner|civil servant|lawyer|activist|administrator|diplomat|bureaucrat|officer|admiral|general',d or '',re.I): continue
        ibn=re.findall(r'"type":"section","name":"([^"]+)"',ib or '')[:1]
        bn=re.findall(r'"name":"(?:Birth name|Born)","value":"([^"]{0,90})',ib or '')[:2]
        out.append(dict(n=n,d=d or '',q=q,im=im,ibn=ibn[0] if ibn else '',bn=bn,ab=(ab or '')[:400],box=bx))
    pickle.dump(out,open(F,'wb')); return out
P=pickle.load(open(F,'rb')) if os.path.exists(F) else build()
K={}
for i,p in enumerate(P):
    for s in {norm(p['n']),norm(p['ibn'])}:
        if s: K.setdefault(s,[]).append(i)
keys=list(K)
IND=re.compile(r'India|Chief Minister|Bengal|Assam|Kashmir|Kerala|Tamil|Punjab|Bihar|Lok Sabha|Goa|Naga|Mizo|Manipur|Tripura|Sikkim|Pradesh|Odisha|Orissa|Gujarat|Maharashtra|Bombay|Mysore|Hyderabad|Karnataka|Rajasthan|Delhi|Haryana|Puducherry|Pondicherry',re.I)
def score(p,ctx):
    s=0; t=p['d']+' '+p['ab']
    if IND.search(t): s+=6
    if re.search('politic|minister|governor|jurist|judge|civil servant|officer',t,re.I): s+=4
    for c in ctx:
        if c and c.lower() in t.lower(): s+=8
    if p['box']=='officeholder': s+=2
    return s
LAST={}
for kk in keys: LAST.setdefault(kk.split()[-1] if kk else '',[]).append(kk)
def initials_match(k):
    """Keys with the same surname whose other words agree, allowing initials ("l k advani")."""
    a=k.split(); out=[]
    if len(a)<2: return out
    for kk in LAST.get(a[-1],[]):
        b=kk.split()
        if len(b)!=len(a) or b==a: continue
        ok=True
        for x,y in zip(a[:-1],b[:-1]):
            if x[0]!=y[0] or (len(x)>1 and len(y)>1 and fuzz.ratio(x,y)<75): ok=False; break
        if ok: out.append(kk)
    return out
def match(name,ctx=(),cut=86):
    k=norm(name); c=[]
    if k in K: c=[(100+score(P[i],ctx),i) for i in K[k]]
    elif initials_match(k):
        for kk in initials_match(k): c+=[(99+score(P[i],ctx),i) for i in K[kk]]
    else:
        for kk,sc,_ in process.extract(k,keys,scorer=fuzz.token_sort_ratio,limit=12,score_cutoff=cut): c+=[(sc+score(P[i],ctx),i) for i in K[kk]]
        if len(k.split())>1 or not c:
            for kk,sc,_ in process.extract(k,keys,scorer=fuzz.token_set_ratio,limit=12,score_cutoff=95): c+=[(sc-8-(30 if len(kk.split())<2 else 0)+score(P[i],ctx),i) for i in K[kk]]
    c.sort(key=lambda x:-x[0]); seen=[];r=[]
    for s,i in c:
        if i not in seen: seen.append(i); r.append((round(s),P[i]))
    return r[:4]
if __name__=='__main__':
    import sys
    print(len(P))
    for a in sys.argv[1:]:
        print(a,[(s,p['n'],p['d']) for s,p in match(a)])
