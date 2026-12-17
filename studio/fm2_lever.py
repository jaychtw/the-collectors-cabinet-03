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
forged('FM2 • swept thumb rest',trace((15.61,5.85),
 ((26,2.28),(36.4,-4.12),(41.2,-10.85)),
 ((42.52,-12.7),(41.65,-15.38),(40.15,-15.72)),
 ((38.46,-16.08),(34.9,-14.72),(32.15,-13.57)),
 ((26.6,-8.7),(21.8,-5.46),(15.61,-3.05))),-1.84,1.4,E,.34)
forged('FM2 • moulded inset',trace((16.01,5.14),
 ((24.9,1.97),(32.34,-2.84),(36.8,-7.02)),
 ((38.22,-8.36),(36.4,-11.31),(34.45,-12.65)),
 ((33.82,-13.12),(33.1,-13.04),(32.48,-12.46)),
 ((26.41,-7.33),(20.14,-3.96),(16.02,-2.51))),1.30,1.78,G,.15)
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
