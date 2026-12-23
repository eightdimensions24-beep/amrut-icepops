# Builds src/data/gujarat.ts from guj.json (the Gujarat feature's polygons from
# https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson).
# Usage: python scripts/gujarat-map.py src/data/gujarat.ts  (run beside guj.json)
import json, math, sys
polys=json.load(open('guj.json'))
def area(r): return abs(sum(r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1] for i in range(len(r)-1)))/2
def rdp(pts,eps):
    keep=[False]*len(pts); keep[0]=keep[-1]=True; stack=[(0,len(pts)-1)]
    while stack:
        a,b=stack.pop(); ax,ay=pts[a][:2]; bx,by=pts[b][:2]; dx,dy=bx-ax,by-ay; L=math.hypot(dx,dy) or 1e-12
        best,bi=0,-1
        for i in range(a+1,b):
            px,py=pts[i][:2]; dd=abs(dy*px-dx*py+bx*ay-by*ax)/L
            if dd>best: best,bi=dd,i
        if best>eps: keep[bi]=True; stack+=[(a,bi),(bi,b)]
    return [p for p,k in zip(pts,keep) if k]
def rdp_ring(ring,eps):
    ring=ring[:-1]; x0,y0=ring[0][:2]
    far=max(range(len(ring)),key=lambda i:(ring[i][0]-x0)**2+(ring[i][1]-y0)**2)
    return rdp(ring[:far+1],eps)[:-1]+rdp(ring[far:]+[ring[0]],eps)[:-1]
LON0,LON1,LAT0,LAT1=68.186,74.479,20.121,24.706
k=math.cos(math.radians(22.4)); W=640; PAD=20
s=(W-2*PAD)/((LON1-LON0)*k); H=round((LAT1-LAT0)*s+2*PAD)
proj=lambda lon,lat:((lon-LON0)*k*s+PAD,(LAT1-lat)*s+PAD)
parts=[];npts=0
for p in polys:
    ring=p[0]
    if area(ring)<0.004: continue
    r=rdp_ring(ring,0.01 if area(ring)>1 else 0.006)
    if len(r)<4: continue
    pts=[proj(c[0],c[1]) for c in r]; npts+=len(pts)
    parts.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z')
cities=[('ahmedabad','Ahmedabad',72.5714,23.0225),('vadodara','Vadodara',73.1812,22.3072),('surat','Surat',72.8311,21.1702)]
cs=[(i,n,*[round(v,1) for v in proj(lo,la)],lo,la) for i,n,lo,la in cities]
ts=f"""/**
 * Gujarat state outline for the delivery map.
 * Source: GADM-based India state boundaries (github.com/geohacker/india, state/india_state.geojson),
 * simplified (Ramer-Douglas-Peucker, about 1 km) and projected equirectangular at 22.4 deg N
 * (x = lon * cos 22.4, y = -lat), so directions and distances on the map are true to scale.
 * Islands smaller than about 40 sq km are left out. City positions use the same projection.
 * Regenerate with the script described in the README.
 */
export const GUJARAT_VIEWBOX = '0 0 {W} {H}';
export const GUJARAT_PATH =
  '{''.join(parts)}';

export type MapCity = {{ id: string; name: string; x: number; y: number; lon: number; lat: number }};
export const MAP_CITIES: MapCity[] = [
""" + ''.join(f"  {{ id: '{i}', name: '{n}', x: {x}, y: {y}, lon: {lo}, lat: {la} }},\n" for i,n,x,y,lo,la in cs) + "];\n"
open(sys.argv[1],'w',encoding='utf8').write(ts)
print(len(parts),npts,H,len(ts),cs)
