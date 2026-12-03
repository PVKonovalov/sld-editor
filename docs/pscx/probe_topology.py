# Reference prototype of the .pscx topology import (see docs/PSCX_FORMAT.md). Not part of the build.
# Usage: python3 docs/pscx/probe_topology.py   (needs pdftotext for the technical-note check)
# The cases are the ones slddoc tests with (../slddoc/internal/pscx/testdata).
# Prints, per sample, how many lines / transformers / loads / sources connect as the technical notes say.
import xml.etree.ElementTree as ET, collections, sys, re, subprocess, pathlib
HERE=pathlib.Path(__file__).resolve().parent
CASES=HERE.parents[2]/'slddoc'/'internal'/'pscx'/'testdata'
# Port table, orient 0, PSCAD units. Learned from the IEEE 9/30/39/118 cases.
PORTS={
 'xfmr-3p2w':{'W1':(-54,0),'W2':(36,0),'N':(0,36)},
 'source3':{'P':(36,0),'N':(-36,0)}, 'source_3':{'P':(36,0),'N':(-36,0)},
 'fixed_load':{'P':(0,-18)},
 'ground':{'G':(0,0)},
 'multimeter':{'A':(-18,0),'B':(18,0)},
 'capacitor':{'A':(36,0),'B':(-18,0)},
}
PASS={'multimeter'}
def orient(p,o):
    x,y=p; o=int(o)
    if o>=4: x=-x
    for _ in range(o%4): x,y=-y,x
    return (x,y)
def load(fn):
    r=ET.parse(fn).getroot(); ns=r.get('name')
    defs={d.get('name'):d for d in r.find('definitions')}
    m=defs['Main'].find('schematic')
    par={}
    def f(a):
        par.setdefault(a,a)
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    def u(a,b): par[f(a)]=f(b)
    buses=[]; segs=[]
    for w in m.findall('Wire'):
        x,y=int(w.get('x')),int(w.get('y'))
        vs=[(x+int(v.get('x')),y+int(v.get('y'))) for v in w.findall('vertex')]
        c=w.get('classid')
        if c=='Bus':
            nm=w.find('paramlist/param[@name="Name"]').get('value'); kv=w.find('paramlist/param[@name="BaseKV"]')
            buses.append((vs[0],vs[-1],nm)); f(('BUS',nm))
        elif c=='WireOrthogonal':
            for a,b in zip(vs,vs[1:]): u(a,b); segs.append((a,b))
    def onbus(p):
        for a,b,n in buses:
            if a[1]==b[1]==p[1] and min(a[0],b[0])<=p[0]<=max(a[0],b[0]): return ('BUS',n)
            if a[0]==b[0]==p[0] and min(a[1],b[1])<=p[1]<=max(a[1],b[1]): return ('BUS',n)
    comps=[]
    for c in m.findall('User'):
        d=c.get('defn'); lib,typ=d.split(':'); x,y,o=int(c.get('x')),int(c.get('y')),c.get('orient')
        pl={p.get('name'):p.get('value') for p in c.findall('paramlist/param')}
        if lib==ns:
            sv=defs[typ].find('svg'); ports={p.get('name'):(int(p.get('x')),int(p.get('y'))) for p in sv.findall('port') if p.get('mode')=='Electrical'}
            kind='line'; name=typ
        elif typ in PORTS: ports=PORTS[typ]; kind=typ; name=pl.get('Name','')
        else: continue
        pp={k:(x+orient(v,o)[0],y+orient(v,o)[1]) for k,v in ports.items()}
        comps.append([kind,name,pp,pl,(x,y)])
    for w in m.findall('Wire'):
        if w.get('classid')=='TLine':
            x,y=int(w.get('x')),int(w.get('y')); vs=[(x+int(v.get('x')),y+int(v.get('y'))) for v in w.findall('vertex')]
            nm=w.find('User/paramlist/param[@name="Name"]').get('value')
            comps.append(['line',nm,{'A':vs[0],'B':vs[-1]},{},(x,y)])
    allpts=set(par)|{p for c in comps for p in c[2].values()}
    for p in allpts:
        b=onbus(p)
        if b: u(p,b)
    for a,b in segs:
        for (p,q,n) in buses:
            if a[1]==b[1] and p[0]==q[0] and min(a[0],b[0])<=p[0]<=max(a[0],b[0]) and min(p[1],q[1])<=a[1]<=max(p[1],q[1]): u(a,('BUS',n))
            if a[0]==b[0] and p[1]==q[1] and min(a[1],b[1])<=p[1]<=max(a[1],b[1]) and min(p[0],q[0])<=a[0]<=max(p[0],q[0]): u(a,('BUS',n))
    for c in comps:
        if c[0]=='ground': u(c[2]['G'],'GND')
        if c[0] in PASS: u(c[2]['A'],c[2]['B'])
    def node(p):
        root=f(p)
        bn=[k[1] for k in list(par) if isinstance(k,tuple) and len(k)==2 and k[0]=='BUS' and f(k)==root]
        if f('GND')==root if 'GND' in par else False: return 'GND' if not bn else '+'.join(bn)+'*GND'
        return '+'.join(sorted(bn)) if bn else None
    for c in comps: c.append({k:node(p) for k,p in c[2].items()})
    return comps
def busnum(n):
    m=re.search(r'(\d+)$',n or ''); return int(m.group(1)) if m else None
def truth(pdf):
    t=subprocess.run(['pdftotext','-layout',pdf,'-'],capture_output=True,text=True).stdout.splitlines()
    def table(h):
        i=[k for k,l in enumerate(t) if h in l]; rows=[]
        if not i: return rows
        for l in t[i[0]+1:i[0]+200]:
            m=re.match(r'^\s*(\d+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*(-?[\d.]+)?\s*(-?[\d.]+)?\s*$',l)
            if m: rows.append(m.groups())
            elif rows and ('Page' in l or 'Table' in l): break
        return rows
    return table('Table 1 -'),table('Table 3 -')
XF={'ieee_09':[(1,4),(2,7),(3,9)],'ieee_30':[(6,9),(6,10),(4,12),(28,27)],
 'ieee_39':[(2,30),(6,31),(10,32),(12,11),(12,13),(19,20),(19,33),(20,34),(22,35),(23,36),(25,37),(29,38)],
 'ieee_118':[(8,5),(26,25),(30,17),(38,37),(63,59),(64,61),(65,66),(68,69),(81,80)]}
for fn,pdf in [('ieee_09_bus.pscx','ieee_9_bus_technical_note.pdf'),('ieee_30_bus.pscx','ieee_30_bus_technical_note.pdf'),('ieee_39_bus.pscx','ieee_39_bus_technical_note.pdf'),('ieee_118_bus.pscx','ieee_118_bus_technical_note.pdf')]:
    comps=load(CASES/fn); key=fn[:8].rstrip('_'); g,l=truth(HERE/pdf)
    by=collections.defaultdict(list)
    for c in comps: by[c[0]].append(c)
    out=[fn]
    ok=bad=0; badl=[]
    for c in by['line']:
        nums=[int(x) for x in re.findall(r'\d+',c[1])][:2]; got=sorted(busnum(v) for v in c[5].values())
        if got==sorted(nums): ok+=1
        else: bad+=1; badl.append((c[1],c[5]))
    out.append('lines %d/%d'%(ok,ok+bad))
    exp=sorted(tuple(sorted(p)) for p in XF[key]); got=sorted(tuple(sorted((busnum(c[5][k]) or -1) for k in ('W1','W2'))) for c in by['xfmr-3p2w'])
    out.append('xfmr %d/%d'%(len([g_ for g_ in got if g_ in exp]),len(exp)))
    lb={int(b):float(p) for b,p,q,*_ in l}
    lok=0; lbad=[]
    for c in by['fixed_load']:
        b=busnum(c[5]['P']); po=float(re.match(r'[-\d.e]+',c[3].get('PO','0')).group())
        if b in lb and abs(lb[b]*100/3-po)<0.05*max(1,abs(po))+0.01: lok+=1
        else: lbad.append((b,po))
    out.append('loads %d/%d match pdf (pdf %d rows), %d/%d on a bus'%(lok,len(by['fixed_load']),len(l),len([c for c in by['fixed_load'] if busnum(c[5]['P'])]),len(by['fixed_load'])))
    gb={int(r[0]) for r in g}
    srcs=by['source3']+by['source_3']; sok=len([c for c in srcs if busnum(c[5]['P']) in gb])
    out.append('sources %d/%d in pdf, %d/%d on a bus'%(sok,len(srcs),len([c for c in srcs if busnum(c[5]['P'])]),len(srcs)))
    caps=[(c[5]) for c in by['capacitor']]
    print(' | '.join(out)); 
    if badl: print('  bad lines',badl[:5])

    print('  caps',caps, ' xfmr got',got if len([g_ for g_ in got if g_ in exp])<len(exp) else '')
    for c in srcs:
        if busnum(c[5]['P']) not in gb: print('  bad src',c[1],c[5],c[4])
