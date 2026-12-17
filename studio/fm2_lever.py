"""FM2 thumb lever. Executed by authenticity.py during reconstruction."""
bind('Nikon FM2')
lever=groups['wind']
remove(*lever.children)
lever.animation_data_clear()
x0,y0=-57,-1.5
lever.location=(x0,y0,46)
# Clearance at the original counter and multiple-exposure tab.
for n in ['Turned.035','Turned.036']:
 O[n].location.xy=(-57,-14.5)
info['counter']=[-57,-14.5,43.3]
groups['multi'].location=(-64,-7,43.5)
remove(*groups['multi'].children)
refresh()
box(-64,-7,43.8,4,7,2,E,'multi',.65,(0,0,-.67))
for j in range(3):
 box(-65.1+.56*j,-8.4+.7*j,44.82,3.6,.29,.27,G,'multi',.11,(0,0,-.67))
# Trace the rising shoulder and hooked thumb piece as independent closed outlines.
def trace(start,*segments):
 pts=[start]
 for a,b1,c in segments:
  p=pts[-1]
  for i in range(1,13):
   t=i/12;s=1-t
   pts.append(tuple(s**3*p[j]+3*s*s*t*a[j]+3*s*t*t*b1[j]+t**3*c[j] for j in range(2)))
 return pts
def forged(name,pts,lo,hi,material,edge):
 a=rad(52)
 if sum(u*y-v*x for (u,v),(x,y) in zip(pts,pts[1:]+pts[:1]))<0:pts.reverse()
 verts=[(u*cos(a)-v*sin(a),u*sin(a)+v*cos(a),z) for z in (lo,hi) for u,v in pts]
 n=len(pts)
 faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]
 o=mesh(name,verts,faces,(x0,y0,46),material,'wind',edge)
 o.modifiers[0].use_clamp_overlap=False
 return o
arm=forged('FM2 • forged shoulder',trace((15.6,5.85),
 ((11,7.56),(4,8.62),(0,8.62)),
 ((-4.77,8.62),(-8.62,4.77),(-8.62,0)),
 ((-8.62,-4.77),(-4.77,-8.62),(0,-8.62)),
 ((5.45,-8.62),(6.24,-3.05),(15.6,-3.05))),-.85,1.34,S,.18)
# The mounting holes sit under the installed cap. Retain them in the editable casting.
def bore(u,v,z,r,h):
 tool=cyl(x0+u,y0+v,z,r,h,C,'wind',be=0,n=72 if r>2 else 28)
 mod=arm.modifiers.new('Machined recess','BOOLEAN');mod.operation='DIFFERENCE';mod.object=tool
 b.context.view_layer.update()
 b.context.view_layer.objects.active=arm
 b.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
 b.ops.object.modifier_apply(modifier=mod.name)
 remove(tool)
bore(0,0,47.45,7.81,2.35)
bore(0,0,46,2.6,5)
for du in [-2.92,2.92]:
 for dv in [-2.92,2.92]:bore(du,dv,46,.93,5)
# Injection-moulded shell. Broaden the heel and deepen its underside toward
# the tip. Keep the upper face planar so the inset seats all along the arc.
colors=json.loads(sc['palette'])
for name,color,metal,rough in [('FM2 resin','10121a',.09,.31),('FM2 thumb pad','141720',.03,.43),('FM2 seam','050608',0,.64)]:
 ns['mat'](name,color,metal,rough)
 colors[name]=ns['pal'][name]
sc['palette']=json.dumps(colors)
shell=forged('FM2 • swept thumb rest',trace((15.61,5.85),
 ((24.1,2.86),(34.7,-3.30),(41.86,-11.45)),
 ((43.14,-12.92),(42.45,-15.28),(40.95,-15.94)),
 ((39.98,-16.37),(36.3,-15.09),(32.98,-14.00)),
 ((32.40,-13.81),(32.19,-13.62),(31.84,-13.26)),
 ((26.74,-8.57),(20.56,-4.93),(15.61,-3.05))),-1.71,1.35,'FM2 resin',.35)
for v in shell.data.vertices:
 u=v.co.x*cos(rad(52))+v.co.y*sin(rad(52))
 t=min(1,max(0,(u-23)/18))
 if v.co.z<0:v.co.z-=1.52*t*t*(3-2*t)
shell.data.update()
# Dark reveal and a separate softly rolled contact surface with a short
# diagonal end, leaving the rounded end of the shell exposed.
forged('FM2 • recessed border',trace((15.82,5.44),
 ((23.78,2.43),(32.4,-2.51),(37.53,-7.44)),
 ((38.6,-8.47),(36.55,-11.18),(34.97,-12.88)),
 ((34.40,-13.48),(33.28,-13.69),(32.32,-12.78)),
 ((26.79,-7.70),(20.6,-4.32),(15.82,-2.68))),1.24,1.46,'FM2 seam',.08)
forged('FM2 • moulded inset',trace((15.99,5.18),
 ((23.68,2.19),(32.26,-2.7),(37.29,-7.57)),
 ((38.18,-8.43),(36.37,-11.06),(34.75,-12.67)),
 ((34.10,-13.32),(33.21,-13.29),(32.49,-12.58)),
 ((26.88,-7.42),(20.68,-4.11),(15.99,-2.41))),1.32,1.79,'FM2 thumb pad',.21)
def hub(name,z,r,h,m,**kw):
 o=cyl(x0,y0,z,r,h,m,'wind',n=96,**kw);o.name='FM2 • '+name
hub('clutch',43.68,8.15,2.98,D)
hub('bearing reveal',45.06,8.35,.32,T,be=.09)
hub('retaining cap',47.09,7.64,1.56,C,inner=6.97,be=.13)
hub('cap seat',46.72,7.01,.86,E)
hub('leather cap',47.41,6.93,.65,L,be=.16)
for fr,deg in [(1,0),(7,30),(24,165),(34,30),(44,30),(50,0)]:
 lever.rotation_euler.z=rad(deg)
 lever.keyframe_insert(data_path='rotation_euler',index=2,frame=fr)
sc.frame_set(1)
refresh()
