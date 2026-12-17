'use strict'
const $=s=>document.querySelector(s),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),T=THREE,pi=Math.PI,V=(v)=>new T.Vector3(v[0],v[2],-v[1])
const view=$('#view'),stage=$('#stage'),dlg=$('dialog'),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,4000)
let zh=navigator.language.startsWith('zh'),sound=true,assisted=false,authentic=true,idx=0,state,model,parts,renderFinder,renderer,zoom=1,yaw=.47,pitch=.32,panX=0,panY=0,markers=false,panning=false,looking=false,frame=0,toastID,settleID,transition,lock=false,queue=[],shots=[],roots=[],states=[],pointer=null
const tr=(en,tw)=>zh?tw:en
const paths={advance:'M3 5v14M6 6l7 6-7 6zM14 6l7 6-7 6z',shutter:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',finder:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M8 12h8m-4-4v8',photos:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M16 8h1',plus:'M4 12h16m-8-8v16',minus:'M4 12h16',pan:'M12 2v20M2 12h20M8 6l4-4 4 4M6 8l-4 4 4 4m12 0 4-4-4-4m-10 10 4 4 4-4',reset:'M5 7a8 8 0 1 1-1 9 M4 2v6h6',map:'M12 2 22 12 12 22 2 12Z M12 8v8 M8 12h8',speaker:'M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8m3-11q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3Z M16 9l6 6m0-6-6 6',film:'M2 5h20v14H2z M7 5v14m10-14v14 M2 10h5m10 0h5M2 14h5m10 0h5',tools:'M3 6h18M3 12h18M3 18h18M7 4v4m9 2v4M9 16v4'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const names={frame:['Frame lines','取景框線'],focus:['Focus','對焦'],aperture:['Aperture','光圈'],speed:['Shutter speed','快門速度'],iso:['ISO','感光度'],wind:['Advance','過片'],release:['Shutter','快門'],rewind:['Rewind','回捲'],latch:['Back latch','背蓋鎖'],door:['Film back','底片背蓋'],timer:['Self-timer','自拍器'],multi:['Multiple exposure','重曝'],preview:['Depth preview','景深預覽'],finder:['Finder','觀景窗'],lens:['Change lens','換鏡頭'],hood:['Finder hood','遮光罩'],slide:['Dark slide','遮光插板'],roll:['Reload film','更換底片'],plate:['Base plate','底板'],tools:['Controls','操控'],plus:['Zoom in','放大'],minus:['Zoom out','縮小'],reset:['Reset view','重設視角'],pan:['Pan','平移'],map:['Explore','探索'],review:['Review','相簿'],lock:['Release lock','快門鎖']}
const label=k=>names[k]?.[+zh]||k,ap=()=>model.apertures[state.aperture],speed=()=>model.speeds[state.speed],isos=[25,50,100,200,400,800,1600,3200],isoVal=()=>isos[state.iso],dist=()=>state.focus<10?'∞':+(500/state.focus).toFixed(2)+' m',lensSets=[[50,35,105],[50,35,100],[50,90,135],[80],[80,50,150]],focal=()=>lensSets[idx][state.lens]
function notice(s='',ms=2500){clearTimeout(toastID);$('#notice').textContent=s;if(s)toastID=setTimeout(()=>notice(),ms)}
let ac
function wake(){if(sound){try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{sound=false}}}
function click(kind='click',delay=0){
 if(!sound||!ac)return
 let [freq,len,vol]=({focus:[155,.053,.025],click:[1090,.046,.14],wind:[640,.039,.12],snap:[255,.105,.27],clack:[478,.08,.21],rewind:[380,.064,.09],tick:[1720,.034,.1]})[kind]
 freq*=[1,.88,1.26,.77,.58][idx]*(1+Math.random()*.07)
 let buffer=ac.createBuffer(1,Math.floor(ac.sampleRate*len),ac.sampleRate),p=buffer.getChannelData(0),lp=0
 for(let i=0;i<p.length;i++){let t=i/ac.sampleRate;lp=lp*.6+Math.random()-.5
 p[i]=vol*Math.exp(-t*5/len)*(lp*1.7+.63*Math.sin(6.28*freq*t)+.27*Math.sin(15.2*freq*t))}
 let src=ac.createBufferSource();src.buffer=buffer;src.connect(ac.destination);src.start(ac.currentTime+delay)
}
function animate(ms,step,end=()=>{}){queue.push({start:performance.now(),ms:matchMedia('(prefers-reduced-motion: reduce)').matches?1:ms,step,end});draw()}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(now){
 frame=0
 let done=[];queue=queue.filter(q=>{let t=clamp((now-q.start)/q.ms,0,1);q.step(t*t*(3-2*t));if(t>=1)done.push(q.end);return t<1});done.forEach(f=>f())
 if(queue.length)draw()
 let w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 if(view.clientWidth!==w||view.clientHeight!==h||Math.abs(view.width-w*renderer.getPixelRatio())>2||Math.abs(view.height-h*renderer.getPixelRatio())>2)renderer.setSize(w,h,false)
 cam.aspect=w/h
 const compact=w<920,open=state.backAmount||0
 let width=idx>=3?196:214,ht=idx>=3?214:172
 let size=Math.max(ht*(compact?1.16:1),width/(cam.aspect*(compact?.81:.68)))*(1+open*.37)/zoom
 cam.position.set((-panX/w*cam.aspect+((compact?.042:-.045)*(1-open)+(idx===3?0:.115)*open))*size,(panY/h+(w<600?.05:0)-(idx===3?.125*open:0))*size,size/2/Math.tan(pi/12))
 cam.rotation.set(0,0,0);cam.updateProjectionMatrix()
 model.root.rotation.set(pitch,yaw,0,'XYZ')
 model.root.position.set(0,0,0)
 renderer.render(scene,cam)
 if(markers)positionMarkers()
 if(looking){
  if(authentic&&idx===2&&state.frame!=null){
   let lens=state.lens;state.lens=state.frame
   try{renderFinder(false)}finally{state.lens=lens}
  }else renderFinder(false)
 }
}
function orient(a,b,c=1){
 let x=yaw,y=pitch,z=zoom,X=panX,Y=panY,d=Math.atan2(Math.sin(a-x),Math.cos(a-x)),id=transition={}
 animate(410,t=>{if(id!==transition)return;yaw=x+d*t;pitch=y+(b-y)*t;zoom=z+(c-z)*t;panX=X*(1-t);panY=Y*(1-t)})
}
function materialBank(){
 const cvs=document.createElement('canvas');cvs.width=1024;cvs.height=512
 let g=cvs.getContext('2d'),grad=g.createLinearGradient(0,0,0,512)
 ;['#fcfbf7','#ded6ca','#858681','#363a3f','#bcc4cc','#c8bbb0'].forEach((v,i)=>grad.addColorStop(i/5,v))
 g.fillStyle=grad;g.fillRect(0,0,1024,512)
 for(let [x,y,w,h,c] of [[20,70,230,164,'white'],[401,22,410,135,'white'],[320,60,60,220,'#171c21'],[829,40,36,230,'white'],[880,0,105,310,'#202122'],[439,263,111,43,'#fff']]){g.fillStyle=c;g.fillRect(x,y,w,h)}
 let env=new T.CanvasTexture(cvs);env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding
 let gen=new T.PMREMGenerator(renderer);scene.environment=gen.fromEquirectangular(env).texture;gen.dispose();env.dispose()
 let texture=document.createElement('canvas');texture.width=texture.height=512;g=texture.getContext('2d')
 let seed=55,random=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#777';g.fillRect(0,0,512,512)
 for(let i=0;i<29000;i++){let n=~~(random()*160+65);g.fillStyle='rgb('+n+','+n+','+n+')';g.beginPath();g.ellipse(random()*512,random()*512,random()*3+1,random()*2+.6,random()*pi,0,2*pi);g.fill()}
 const bump=new T.CanvasTexture(texture);bump.wrapS=bump.wrapT=T.RepeatWrapping
 let bank={}
 for(let [m,[color,metalness,roughness]] of Object.entries(palette)){
  let material=new T.MeshStandardMaterial({color:'#'+color,roughness,metalness,side:T.DoubleSide,envMapIntensity:.66})
  if(m==='Leather'||m==='Grip'){material.bumpMap=bump;material.bumpScale=m==='Leather'?.43:.18;material.envMapIntensity=.16;material.roughness=.77}
  if(['Black','Body','Ebony'].includes(m))material.envMapIntensity=.28
  if(m==='Ivory')material.emissive.setHex(0x505041)
  bank[m]=material
 }
 return bank
}
function glass(m){
 let c=document.createElement('canvas');c.width=c.height=512;let g=c.getContext('2d')
 let a=g.createRadialGradient(259,225,10,256,256,255)
 ;['#00000618','#03062525','#26353f70','#5523746b','#073840c2','#0b1420'].forEach((x,i)=>a.addColorStop(i/5,x))
 g.fillStyle=a;g.fillRect(0,0,512,512)
 for(let [x,y,w,h,c] of [[150,110,98,39,'#86e6ef38'],[123,94,47,12,'#def9ff92'],[355,361,88,28,'#ff90362e'],[338,331,23,12,'#c688ff91'],[232,218,15,12,'#ccffff48']]){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,-.44,0,pi*2);g.fill()
 }
 let tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding
 let [y,z,r]=m.lens
 let mesh=new T.Mesh(new T.CircleGeometry(r*.62,80),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
 mesh.position.z=r*.12;m.groups.nose.add(mesh);mesh.userData.key='focus'
 let ring=document.createElement('canvas');ring.width=ring.height=512
 let ink=new T.CanvasTexture(ring);ink.encoding=T.sRGBEncoding
 let tag=new T.Mesh(new T.RingGeometry(r*.68,r*.849,100),new T.MeshBasicMaterial({map:ink}))
 tag.position.z=r*.109;tag.userData.key='lens';m.groups.nose.add(tag);tag.visible=false;m.badge=tag
}
function rebuildGeometry(bytes){
 let buf=new DataView(bytes.buffer),off=0,bank=materialBank()
 for(const [i,m] of models.entries()){
  let groups=m.groups={}
  for(let [k,[pos,parent]] of Object.entries(m.parts)){
   let o=groups[k]=new T.Group();o.name=k;o.position.copy(V(pos));if(parent)o.position.sub(V(m.parts[parent][0]));o.userData.home=o.position.clone();(groups[parent]||scene).add(o)
  }
  m.root=new T.Group();scene.add(m.root);m.root.add(groups.body);groups.body.position.set(0,i<3?-10:0,i<3?-17:-9)
  for(let [p,mat,n,num] of m.batches){
   let verts=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2),indices=new Uint16Array(num)
   for(let j=0;j<n;j++){
    for(let k=0;k<3;k++){verts[3*j+k]=buf.getInt16(off+k*2,true)/160;norm[3*j+k]=buf.getInt8(off+6+k)/127}
    if(i===0&&p==="wind"){uv[2*j]=verts[j*3]/55;uv[2*j+1]=verts[j*3+2]/55}
    else {uv[2*j]=(verts[j*3]+verts[j*3+2])/63;uv[2*j+1]=(verts[j*3+1]+verts[j*3+2]*.13)/63}
    off+=9
   }
   for(let k=0;k<num;k++,off+=2)indices[k]=buf.getUint16(off,true)
   let geo=new T.BufferGeometry()
   for(let [key,v,d] of [['position',verts,3],['normal',norm,3],['uv',uv,2]])geo.setAttribute(key,new T.BufferAttribute(v,d))
   geo.setIndex(new T.BufferAttribute(indices,1))
   let mesh=new T.Mesh(geo,bank[mat]);mesh.userData.key=p;groups[p].add(mesh)
  }
  glass(m);m.root.visible=false
  if(groups.slide){groups.slide.position.x+=80;groups.slide.visible=false}
  if(groups.wings)groups.wings.scale.y=.005
  states.push({focus:625,aperture:m.apertures.indexOf('4'),iso:4,speed:7,lens:0,wind:false,count:0,door:false,timer:false,slide:false,preview:false,hood:false,aimX:0,aimY:0})
 }
 if(off!==bytes.length)throw Error('Invalid mesh data')
}
function updateNumbers(){
 if(!model.counter)return
 if(!model.number){
  let c=document.createElement('canvas');c.width=128;c.height=128
  let t=new T.CanvasTexture(c),o=new T.Mesh(new T.PlaneGeometry(6,6),new T.MeshBasicMaterial({map:t,transparent:true}));o.rotation.x=-pi/2;o.position.copy(V(model.counter));parts.body.add(o);model.number=t
 }
 let c=model.number.image.getContext('2d');c.clearRect(0,0,128,128);c.fillStyle='#ffe2a6';c.font='bold 67px sans-serif';c.textAlign='center';c.fillText(String(state.count).padStart(2,0),64,87);model.number.needsUpdate=true
}
function sync(){
 let m=model,s=state,g=parts
 // Ring scales and the two side wheels follow the same settings.
 const ticks=[0,50,100,167,250,333,417,500,556,625,714,833,1000]
 let j=Math.max(1,ticks.findIndex(v=>v>=s.focus))
 g.focus.rotation.z=.29*(j-1+(s.focus-ticks[j-1])/(ticks[j]-ticks[j-1]))
 g.aperture.rotation.z=(s.aperture-2)*.34
 g.speed.rotation[idx>=3?'z':'y']=s.speed*2*pi/m.speeds.length
 if(g.iso)g.iso.rotation[idx>=3?'x':'y']=s.iso*.7
 if(g.timer)g.timer.rotation.z=s.timer?1.45:0
 if(g.multi)g.multi.rotation.y=s.multi?.85:0
 if(g.preview)g.preview.position.z=g.preview.userData.home.z-(s.preview?2:0)
 if(g.focusWheel)g.focusWheel.rotation.x=s.focus*.005
 if(g.apWheel)g.apWheel.rotation.z=s.aperture*.37
 for(let j=0;j<9;j++){
  let blade=g['iris'+j],k=Number(ap())/Number(m.apertures[0]),a=j*pi*2/9
  blade.position.copy(blade.userData.home)
  blade.position.x+=Math.sin(a)*(10/k-3)*m.lens[2]/29
  blade.position.y+=Math.cos(a)*(10/k-3)*m.lens[2]/29
 }
 g.nose.position.z=g.nose.userData.home.z+s.focus*.0025
 let ratio=focal()/lensSets[idx][0]
 g.optics.scale.z=clamp(.36+.64*ratio,.84,1.74)
 $('#lensPick').textContent=focal()+' mm'+(idx===3?'':' ▾')
 if(m.badge){m.badge.visible=s.lens!==0
  if(m.badge.visible&&m.badge.userData.f!==focal()){
   let texture=m.badge.material.map,c=texture.image.getContext('2d')
   c.clearRect(0,0,512,512);c.fillStyle='#15161a';c.fillRect(0,0,512,512)
   c.save();c.translate(256,256);c.font='bold 26px sans-serif';c.textAlign='center';c.fillStyle='#dddcd6'
   let text=focal()+' mm   1:'+model.apertures[0];c.rotate(-.062*(text.length-1));for(let ch of text){c.fillText(ch,0,-216);c.rotate(.124)}c.restore();texture.needsUpdate=true;m.badge.userData.f=focal()
  }
 }
 updateNumbers();readings();draw()
}
function readings(){
 let vals=[dist(),'ƒ/'+ap(),speed()==='1'?'1″':'1/'+speed(),isoVal()]
 document.querySelectorAll('.readouts b').forEach((e,i)=>e.textContent=vals[i])
 $('#status').innerHTML=tr('Drag to rotate · Scroll to zoom','拖曳旋轉 · 滾輪縮放')+'<br>'+tr('Drag a control to adjust it','直接拖曳機身上的操控部件')
 $('#film').innerHTML=icon('film')+(state.door?tr('Close back','關閉背蓋'):tr('Film','底片')+'  '+String(state.count).padStart(2,'0')+' / '+(idx>=3?12:36))
 $('#wind').innerHTML=icon('advance')+(state.wind?tr('Ready','已過片'):label('wind'));$('#wind').classList.toggle('on',state.wind)
 $('#review').innerHTML=icon('photos')+'<span class="hideSmall">'+label('review')+'</span> '+shots.length
 $('.sub').textContent=(idx>=3?'6 × 6':'35 mm')+'   /   '+focal()+' mm   ƒ/'+model.apertures[0]+(state.timer?'   ·   5s':'')+(state.multi?'   ·   2×':'')
}
function button(k,fn,ico=k){
 let btn=document.createElement('button');btn.title=btn.ariaLabel=label(k);btn.innerHTML=paths[ico]?icon(ico):label(k);btn.onclick=fn;return btn
}
function ui(){
 document.documentElement.lang=zh?'zh-Hant':'en'
 $('#brand span').textContent=tr('The Collector’s Cabinet','藏家的珍藏櫃')
 $('.eyebrow').textContent=tr('Vol. III   /   Film cameras','第三輯　／　底片相機')
 $('h1').textContent=model.name
 $('#assist').textContent=assisted?tr('Auto wind','自動過片'):tr('Manual','手動過片')
 $('#assist').title=tr('Toggle automatic film advance','切換自動過片')
 $('#sound').innerHTML=icon(sound?'speaker':'mute');$('#sound').ariaLabel=tr('Toggle sound','切換音效')
 $('#lang').textContent=tr('繁','EN')
 $('#help').ariaLabel=tr('Help','說明')
 $('#release').innerHTML=icon('shutter')+label('release')
 $('#look').innerHTML=icon('finder')+(looking?tr('Body','機身'):label('finder'))
 $('#exit').textContent='‹ '+tr('Camera','機身')
 $('#auth').textContent=tr('Optical','光學觀景');$('#live').textContent=tr('Live preview','即時預覽')
 $('#auth').classList.toggle('on',authentic);$('#live').classList.toggle('on',!authentic)
 $('#center').textContent=tr('Recenter','置中')
 $('#dof').hidden=!parts.preview||!authentic;$('#dof').textContent=tr('Stop down','縮光圈');$('#dof').classList.toggle('on',!!state.preview)
 $('#lensPick').disabled=idx===3;$('#lensPick').textContent=focal()+' mm'+(idx===3?'':' ▾')
 $('#angles').replaceChildren(...[[tr('Front','正面'),.04,.05],[tr('Top','頂部'),0,pi/2],[tr('Back','背面'),pi,.08]].map(([l,a,b])=>button(l,()=>orient(a,b,1.12))))
 $('.tools').replaceChildren(...['tools','map','plus','minus','pan','reset'].map(k=>{
  let el=button(k,()=>{if(k==='tools')controls();if(k==='map'){markers=!markers;$('#markers').replaceChildren();el.classList.toggle('on',markers)}
   if(k==='plus'||k==='minus')zoom=clamp(zoom*(k==='plus'?1.25:.8),.55,4)
   if(k==='pan'){panning=!panning;el.classList.toggle('on',panning)}
   if(k==='reset')orient(.47,.32);draw()})
  el.classList.toggle('on',(k==='map'&&markers)||(k==='pan'&&panning));return el
 }))
 $('.readouts').replaceChildren(...['focus','aperture','speed','iso'].map(k=>{
  let el=button(k,null);el.innerHTML='<span class="micro">'+(k==='speed'?tr('Speed','速度'):label(k))+'</span><b></b>';el.dataset.ctrl=k
  el.onpointerdown=e=>down(e,k);el.onclick=e=>{if(!e.detail)pickValue(k)}
  return el
 }))
 readings();draw()
}
function dialog(title,html=''){
 $('h2').textContent=title;$('#content').innerHTML=html+'<div id="choices"></div>';if(!dlg.open)dlg.showModal()
}
function pickValue(k){
 let a=k==='focus'?[0,42,100,167,250,333,500,625,714,833,1000]:k==='iso'?isos:k==='lens'?lensSets[idx]:model[k==='speed'?'speeds':'apertures']
 dialog(label(k))
 a.forEach((v,i)=>{
  let val=k==='focus'?v:i
  let btn=button(k==='lens'?v+' mm':k==='focus'?(v?+(500/v).toFixed(2)+' m':'∞'):k==='aperture'?'ƒ/'+v:k==='speed'?(v==='1'?'1″':'1/'+v):String(v),()=>{dlg.close();wake();if(k==='lens')swapLens(i);else adjust(k,val)})
  btn.classList.toggle('on',val===state[k]);$('#choices').append(btn)
 })
}
function controls(){
 dialog(tr('Camera controls','機身操控'),'<p>'+tr('Drag a ring or dial on the camera, or select a setting below.','直接拖曳機身上的環或轉盤，也可從下方選擇設定。')+'</p>')
 for(let k of ['focus','aperture','speed','iso','wind','release','finder','lens','timer','multi','preview','rewind','door','roll','slide','hood','lock','frame']){
  if(!parts[k]&&!['finder','iso'].includes(k)||k==='lens'&&idx===3)continue
  let btn=button(k,()=>{dlg.close();wake();action(k)},'');btn.classList.toggle('on',state[k]===true);$('#choices').append(btn)
 }
}
function help(){
 dialog(tr('A roll in Dadaocheng','大稻埕的一卷底片'),tr(
 '<p>Drag the body to orbit. Pinch or scroll to zoom. Select the diamond to reveal controls on the visible side, or use the sliders icon for the full list.</p><p>Pull the advance lever, look through the finder, then press the shutter. Manual mode requires a fresh advance before every shot. Switch to Auto wind for assistance.</p><p>Drag the scene to compose. Drag the four readings to change settings, or tap them for exact values. Optical recreates the focusing aid. Live preview shows simulated exposure and depth of field. Try the clock at 0.8 m, the poppies at 1.5 m and the street at 12 m.</p><p>Film opens the back. Select the roll to exchange it. Review and save photographs before closing this tab.</p><p>V finder · W advance · Space shutter · F film · R reset · M mute · ← → camera</p>',
 '<p>拖曳機身旋轉，雙指或滾輪縮放。點菱形可標示可見的操控部件，點滑桿圖示可查看所有操控項目。</p><p>扳動過片桿，透過觀景窗構圖，再按下快門。預設每張都要手動過片，也可切換自動過片。</p><p>拖曳畫面構圖。拖曳下方數值調整設定，點一下可精確選取。光學觀景模擬對焦方式，即時預覽顯示曝光與景深。試著對焦在時鐘（0.8 公尺）、花（1.5 公尺）與街道（12 公尺）。</p><p>點「底片」開啟背蓋，再點底片更換。關閉分頁前請下載想保留的照片。</p><p>V 觀景窗 · W 過片 · 空白鍵 快門 · F 底片 · R 重設 · M 靜音 · ← → 選相機</p>'))
}
function adjust(k,v){
 let next=clamp(Math.round(v),0,k==='focus'?1000:k==='iso'?isos.length-1:model[k==='speed'?'speeds':'apertures'].length-1)
 if(state[k]===next)return
 state[k]=next
 if(k!=='focus'||performance.now()-(state.lastNoise||0)>48){click(k==='focus'?'focus':'click');state.lastNoise=performance.now()}
 sync()
}
function swapLens(i){
 if(parts.frame){delete state.frame;parts.frame.rotation.z=0}
 if(lock||state.lens===i)return
 lock=true;let g=parts.optics;click('clack');let home=g.userData.home.z
 animate(850,t=>{
  g.position.z=home+Math.sin(t*pi)*39;g.rotation.z=-Math.sin(t*pi)*.62;g.visible=t<.43||t>.57
  if(t>.5&&state.lens!==i){state.lens=i;sync()}
 },()=>{lock=false;click('snap');notice(focal()+' mm')})
}
function viewfinder(v){
 if(lock&&v)return
 if(v&&state.door)return notice(tr('Close the film back first.','請先關閉背蓋。'))
 if(v&&parts.hood&&!state.hood&&!lock)toggleHood()
 if(!v&&parts.frame){delete state.frame;parts.frame.rotation.z=0}
 looking=v;$('#finder').hidden=!v;$('#hover').hidden=true;ui()
}
function review(n=shots.length-1){
 if(!shots.length)return dialog(label('review'),'<p>'+tr('No photographs yet. Advance the film and release the shutter.','還沒有照片。請先過片，再按下快門。')+'</p>')
 let s=shots[n];dialog(label('review')+' · '+(n+1)+' / '+shots.length,'<img src="'+s.url+'" alt="Dadaocheng"><p>'+s.caption+'</p><div id="shots"></div><p><a download="Cabinet-III-'+(n+1)+'.jpg" href="'+s.url+'">'+tr('Save photograph','儲存照片')+'</a></p>')
 shots.forEach((shot,i)=>{let img=new Image();img.src=shot.url;img.alt='#'+(i+1);img.onclick=()=>review(i);$('#shots').append(img)})
}
// The FM2 parks against the back. Winding starts at the thumb detent.
const fmReady=pi/6,fmStop=fmReady+3*pi/4
function fmAdvance(fire){
 const r=parts.wind.rotation
 const pull=()=>{
  const start=r.y,ms=Math.max(1,390*(fmStop-start)/(fmStop-fmReady))
  for(let i=1;i<=9;i++){
   const angle=fmReady+(fmStop-fmReady)*i/9
   if(angle>start)click('wind',ms*.001*(angle-start)/(fmStop-start))
  }
  animate(ms,t=>r.y=start+(fmStop-start)*t,()=>{
   click('clack')
   animate(205,t=>r.y=fmReady+(fmStop-fmReady)*(1-t),()=>{
    lock=false;state.wind=true;click('click');readings();if(fire)shutter()
   })
  })
 }
 if(r.y>=fmReady)return pull()
 const start=r.y
 animate(115,t=>r.y=start+(fmReady-start)*t,()=>{click('tick');pull()})
}
function wind(silent=false,fire=false,from=0){
 if(lock)return
 if(state.door||state.slide)return notice(tr('Close the back and remove the dark slide.','關上背蓋並抽出遮光插板。'))
 if(state.rewound)return notice(tr('Open the back and tap the film to reload.','請開啟背蓋並點底片換片。'))
 if(state.wind)return notice(tr('Ready for exposure','已過片，可以拍攝。'))
 if(state.count>=(idx>=3?12:36))return notice(tr('End of roll. Open the back to reload.','底片已用完，請打開背蓋換片。'))
 lock=true
 if(idx===0)return fmAdvance(fire)
 if(!silent)for(let j=0;j<8;j++)click('wind',j*.033)
 let r=parts.wind.rotation,axis=idx>=3?'x':'y'
 animate(460*(1-from),t=>{let u=from+t*(1-from);r[axis]=idx>=3?2*pi*u:-1.89*Math.sin(pi*u)},()=>{r[axis]=0;lock=false;state.wind=true;click('click');readings();if(fire)shutter()})
}
function shutter(){
 if(lock)return
 if(state.door||state.slide||state.lock)return notice(tr('Check the film back, slide and release lock.','請檢查背蓋、插板與快門鎖。'))
 if(!state.wind){
  if(assisted){wind(false,true);return}
  click('tick');return notice(tr('Advance the film first · W','請先過片 · W'))
 }
 lock=true
 async function expose(){
  let delay=1/+speed(),g=parts.release
  click(idx===0?'snap':'clack');if(idx!==1&&idx!==2)click('snap',.032)
  click('clack',delay+.073)
  let url=renderFinder(true)
  if(state.multi&&state.count&&state.previous){
   let layer=document.createElement('canvas'),imgs=[state.previous.url,url].map(src=>Object.assign(new Image(),{src}))
   await Promise.all(imgs.map(i=>i.decode()))
   layer.width=imgs[1].width;layer.height=imgs[1].height
   let context=layer.getContext('2d');context.drawImage(imgs[0],0,0)
   context.globalAlpha=.5;context.drawImage(imgs[1],0,0);url=layer.toDataURL('image/jpeg',.94)
  }
  shots.push({url,caption:model.name+'   ·   '+focal()+' mm   ·   ƒ/'+ap()+'   ·   1/'+speed()+' s   ·   ISO '+isoVal()+'   ·   '+dist()})
  if(!state.multi||!state.count)state.count++
  state.previous=shots.at(-1)
  state.wind=false;state.multi=false;state.timer=false
  let target=looking?$('#optic'):view
  if(idx!==1)target.animate([{opacity:.18},{opacity:1}],{duration:220+delay*480})
  animate(210+delay*1000,t=>{let ax=idx<3?'y':'z';g.position[ax]=g.userData.home[ax]-1.9*Math.sin(pi*t)},()=>{
   lock=false;notice(tr('Photograph saved to Review','已加入相簿')+'   ·   '+String(shots.length).padStart(2,'0'),1550)
   if(assisted&&state.count<(idx>=3?12:36))wind()
  });sync()
 }
 if(state.timer){let seconds=5;let tick=()=>{if(!seconds)return expose();parts.timer.rotation.z=1.45*seconds/5;draw();click('tick');notice(String(seconds--),990);setTimeout(tick,1000)};tick()}else expose()
}
function toggleHood(){
 let g=parts.hood;state.hood=!state.hood;let from=g.rotation.x;lock=true;click('clack')
 animate(390,t=>{g.rotation.x=from+((state.hood?1.5:0)-from)*t;if(parts.wings)parts.wings.scale.y=Math.max(.005,g.rotation.x/1.5)},()=>{lock=false;click()})
}
function moveSlide(after){
 if(state.door)return notice(tr('Attach the magazine first.','請先裝回片匣。'))
 state.slide=!state.slide
 let g=parts.slide;g.visible=true;lock=true;click('rewind')
 animate(340,t=>{g.position.x=g.userData.home.x+80*(state.slide?1-t:t)},()=>{
  lock=false;g.visible=state.slide;click();if(after)after()
 })
}
function openBack(){
 if(lock)return
 if(looking)viewfinder(false)
 if(idx===4&&!state.slide&&!state.door){moveSlide(openBack);return}
 let v=!state.door;state.door=v;lock=true;click('clack');click('click',.16)
 let door=parts.door,base=door.userData.home
 if(idx===0&&v){let a=parts.wind.rotation.y;animate(145,t=>parts.wind.rotation.y=a*(1-t))}
 orient(pi+.19,.21,.97);readings()
 animate(820,t=>{
  let u=v?t:1-t;state.backAmount=u
  if(parts.plate)parts.plate.position.y=parts.plate.userData.home.y-Math.min(1,u*3)*24
  if(parts.latch)parts.latch.position.x=parts.latch.userData.home.x+Math.sin(pi*u)*4
  if(idx===4){door.position.z=base.z-45*Math.min(1,u*2.5);door.position.x=base.x-118*u;door.rotation.y=-pi*clamp((u-.55)/.45,0,1)}
  else if(idx===3)door.rotation.x=-1.82*u
  else {door.rotation.y=1.99*(idx===2?clamp((u-.24)/.76,0,1):u);if(parts.rewind)parts.rewind.position.y=parts.rewind.userData.home.y+Math.sin(pi*u)*7}
 },()=>{lock=false;click('snap');if(v)notice(tr('Tap the film to reload','點底片即可換片'),2400);else if(idx===4&&state.slide)moveSlide()})
}
function reload(){
 if(!state.door){openBack();return}
 lock=true;let g=parts.roll,wasRewound=state.rewound;click('rewind')
 animate(1950,t=>{
  if(parts.strip)parts.strip.scale[idx>=3?'y':'x']=wasRewound&&t<.5?.02:Math.max(.01,1-Math.min(t,1-t)*6)
  let u=clamp((.5-Math.abs(.5-t)-.12)*3,0,1)
  g.position.z=g.userData.home.z-42*u;g.position.y=g.userData.home.y+Math.pow(u,3)*48;g.rotation.y=u*2*pi
  g.visible=Math.abs(.5-t)>.045
 },()=>{state.wind=false;state.count=0;state.rewound=false;lock=false;click('clack');sync();openBack()})
}
function action(k){
 if(lock)return
 if(['aperture','focus','iso','speed','lens'].includes(k))return pickValue(k)
 if(k==='frame'){
  state.frame=(state.frame??state.lens)+1;state.frame%=3;parts.frame.rotation.z=[0,-.63,.63][state.frame]
  click();authentic=true;viewfinder(true)
  notice(tr('Frame lines','取景框線')+' · '+lensSets[2][state.frame]+' mm');return
 }
 if(k==='wind')return wind()
 if(k==='release')return shutter()
 if(k==='finder')return viewfinder(!looking)
 if(k==='door'||k==='plate'||k==='latch')return openBack()
 if(k==='roll'||k==='strip')return reload()
 if(k==='hood')return toggleHood()
 if(k==='slide')return moveSlide()
 if(k==='rewind'){
  if(state.door)return reload()
  let g=parts.rewind;lock=true;for(let i=0;i<13;i++)click('rewind',i*.067)
  animate(930,t=>{g.rotation.y=t*6*pi;if(parts.strip)parts.strip.scale.x=1-.98*t},()=>{state.wind=false;state.count=0;state.rewound=true;lock=false;sync();openBack()});return
 }
 if(['multi','timer','preview','lock'].includes(k)){
  state[k]=!state[k];click('click')
  if(k==='lock')parts.lock.rotation.z=state.lock?1.3:0
  notice(label(k)+' · '+(state[k]?tr('On','開'):tr('Off','關')));sync()
 }
}
const ray=new T.Raycaster(),pt=new T.Vector2(),active=new Map()
function hit(x,y){
 let b=view.getBoundingClientRect()
 pt.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2)
 ray.setFromCamera(pt,cam)
 let h=ray.intersectObject(model.root,true).find(q=>{
  for(let m=q.object;m;m=m.parent)if(!m.visible)return false
  return true
 })
 if(!h)return ''
 let k=h.object.userData.key||''
 if(k.startsWith('iris')||k==='nose')k='focus'
 if(k==='optics')k=idx===3?'focus':'lens'
 return ({body:'',strip:'roll',focusWheel:'focus',apWheel:'aperture',wings:'finder'})[k]??k
}
function positionMarkers(){
 let holder=$('#markers'),rect=view.getBoundingClientRect(),list=[]
 holder.replaceChildren()
 for(let k of ['release','wind','focus','aperture','speed','finder','door','roll','timer','rewind','iso','lens','preview','multi','hood','slide','frame','lock']){
  let p=parts[k];if(!p)continue
  let v=(idx===0&&k==='wind'?p.localToWorld(new T.Vector3(22,1.8,-20)):p.getWorldPosition(new T.Vector3())).project(cam)
  let x=(1+v.x)*rect.width/2,y=(1-v.y)*rect.height/2
  if(k==='focus')y-=rect.height*.135*zoom
  if(k==='aperture')x-=rect.height*.14*zoom
  if(k==='lens'&&idx===3)continue
  if(k==='door'&&Math.cos(yaw)>.15||k==='roll'&&!state.door||k==='finder'&&idx<3&&Math.cos(yaw)>.1)continue
  if(k==='timer'&&Math.cos(yaw)<0||['focus','aperture','preview','lens'].includes(k)&&Math.cos(yaw)<-.2)continue
  if(x<34||x>rect.width-34||y<25||y>rect.height-42)continue
  for(let n=0;n<4&&list.some(([u,v])=>Math.abs(x-u)<76&&Math.abs(y-v)<29);n++)y+=31
  if(y>rect.height-35)continue
  let el=button(k,()=>{wake();action(k)},'');el.style.left=x+'px';el.style.top=y+'px';holder.append(el);list.push([x,y])
 }
}
function down(e,k){
 if(e.button>2)return
 wake();transition=null;$('#hover').hidden=true
 if(lock&&k&&k!=='aim'&&k!=='pan')return
 const el=e.currentTarget;el.setPointerCapture(e.pointerId);active.set(e.pointerId,[e.clientX,e.clientY])
 if(active.size===2){if(pointer?.wound)parts.wind.rotation.set(0,pointer.windStart,0);let [a,b]=[...active.values()];pointer={pinch:Math.hypot(a[0]-b[0],a[1]-b[1]),zoom};return}
 if(active.size!==1)return
 if(e.button===2||e.shiftKey||panning&&el===view)k='pan'
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,k,s:state[k],windStart:idx===0?parts.wind.rotation.y:0,yaw,pitch,panX,panY,aimX:state.aimX,aimY:state.aimY,drag:false}
}
function move(e){
 if(!pointer){
  if(e.target!==view||e.pointerType==='touch'||looking)return
  let k=hit(e.clientX,e.clientY),h=$('#hover'),r=stage.getBoundingClientRect()
  view.style.cursor=k?'pointer':'grab';h.hidden=!k
  if(k){h.textContent=label(k);h.style.left=clamp(e.clientX-r.left,65,r.width-65)+'px';h.style.top=Math.max(38,e.clientY-r.top)+'px'}return
 }
 let p=pointer
 if(!active.has(e.pointerId))return
 active.set(e.pointerId,[e.clientX,e.clientY])
 if(p.pinch){if(active.size===2){let [a,b]=[...active.values()];zoom=clamp(p.zoom*Math.hypot(a[0]-b[0],a[1]-b[1])/p.pinch,.55,4);draw()}return}
 if(e.pointerId!==p.id)return
 let x=e.clientX-p.x,y=e.clientY-p.y,d=Math.abs(x)>Math.abs(y)?x:-y,k=p.k
 if(!p.drag&&Math.hypot(x,y)<5)return
 p.drag=true
 if(k==='aim'){
  let unit=.72*(idx>=3?80:50)/focal()/Math.max(100,Math.min(stage.clientHeight-96,(stage.clientWidth-14)/(idx>=3?1:1.5)))
  state.aimX=clamp(p.aimX-x*unit*(idx>=3&&authentic?-1:1)*2/3,-.42,.42)
  state.aimY=clamp(p.aimY+y*unit,-.42,.42)
 }
 else if(k==='pan'){panX=p.panX+x;panY=p.panY+y}
 else if(!k){yaw=p.yaw+x*.009;pitch=clamp(p.pitch+y*.009,-1.95,1.95)}
 else if(['focus','aperture','speed','iso'].includes(k))adjust(k,p.s+d*(k==='focus'?3.5:1/17))
 else if(k==='wind'&&!lock&&!state.wind&&!state.rewound&&!state.slide&&!state.door&&state.count<(idx>=3?12:36)){
  let fraction=Math.min(1,Math.hypot(x,y)/Math.min(125,stage.clientWidth*.24))
  if(idx===0){
   const angle=p.windStart+(fmStop-p.windStart)*fraction
   const ticks=a=>Math.floor(9*Math.max(0,a-fmReady)/(fmStop-fmReady))
   if(ticks(angle)>ticks(parts.wind.rotation.y))click('wind')
   p.wound=fraction;parts.wind.rotation.y=angle;draw();return
  }
  if(Math.floor(fraction*8)!==Math.floor((p.wound||0)*8))click('wind')
  p.wound=fraction
  if(idx<3)parts.wind.rotation.y=-1.89*Math.sin(pi*fraction*.5)
  else parts.wind.rotation.x=pi*2*fraction
 }
 else if(!p.done&&Math.abs(d)>13){p.done=true;action(k)}
 draw()
}
function up(e){
 active.delete(e.pointerId)
 let p=pointer;if(!p)return
 if(p.pinch){if(!active.size)pointer=null;return}
 if(e.pointerId!==p.id)return
 pointer=null
 if(p.wound){
  if(idx===0&&e.type==='pointerup'&&p.wound<.26){
   const r=parts.wind.rotation,start=r.y,stop=start>=fmReady/2?fmReady:0
   lock=true
   animate(105,t=>r.y=start+(stop-start)*t,()=>{lock=false;if(stop!==p.windStart)click('tick')})
  }
  else if(e.type==='pointerup'&&p.wound>=.26)wind(true,false,p.wound*(idx<3?.5:.89))
  else parts.wind.rotation.set(0,p.windStart,0)
 }
 if(!p.drag&&e.type==='pointerup'&&p.k&&p.k!=='aim'&&p.k!=='pan')action(p.k)
 draw()
}
function select(i){
 if(lock||pointer)return
 if(parts?.frame){delete state.frame;parts.frame.rotation.z=0}
 idx=(i+models.length)%models.length;model=models[idx];state=states[idx];parts=model.groups
 models.forEach((m,j)=>m.root.visible=j===idx)
 document.querySelectorAll('nav button').forEach((e,j)=>e.classList.toggle('on',j===idx))
 transition=null;zoom=1;panX=panY=0;yaw=state.door?pi+.2:.45;pitch=.30;looking=false;$('#finder').hidden=true;$('#markers').replaceChildren();notice();ui();sync()
}
async function init(){
 renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true});renderer.outputEncoding=T.sRGBEncoding
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 scene.add(new T.HemisphereLight(0xfffaf2,0xc7c4bc,.35))
 for(let [x,y,z,c,p] of [[-3,6,4,0xfff7ec,.82],[5,2,3,0xd7e8ff,.36],[1,4,-5,0xfff1da,.52]]){
  let light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)
 }
 let source=new Image();source.src=stillURL
 const stream=new Blob([Uint8Array.from(atob(zipped),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))
 rebuildGeometry(new Uint8Array(await new Response(stream).arrayBuffer()));await source.decode()
 renderFinder=createOptics(source)
 renderer.setSize(320,234,false);cam.aspect=320/234;cam.position.set(0,0,340);cam.updateProjectionMatrix()
 for(let [i,m] of models.entries()){
  m.root.visible=true;m.root.rotation.set(.17,.32,0);renderer.render(scene,cam)
  let el=button(m.name,()=>select(i)),img=new Image();img.src=view.toDataURL();img.alt='';el.innerHTML='<span><small>0'+(i+1)+'</small>'+m.name+'</span>';el.prepend(img);$('.rack').append(el);m.root.visible=false
 }
 window.addEventListener('pointerdown',wake,true)
 view.onpointerdown=e=>down(e,hit(e.clientX,e.clientY))
 view.onpointerleave=()=>$('#hover').hidden=true
 $('#optic').onpointerdown=e=>down(e,'aim')
 window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
 view.oncontextmenu=e=>e.preventDefault()
 view.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0014),.55,4);draw()}
 $('#dof').onclick=()=>{action('preview');ui()};$('#lensPick').onclick=()=>action('lens');$('#dismiss').onclick=()=>dlg.close();$('#help').onclick=help;$('#lang').onclick=()=>{zh=!zh;ui()}
 $('#sound').onclick=()=>{sound=!sound;wake();if(sound)click();else ac?.suspend();ui()}
 $('#assist').onclick=()=>{assisted=!assisted;ui();if(assisted&&!state.wind)wind()}
 $('#wind').onclick=()=>wind();$('#release').onclick=shutter;$('#look').onclick=()=>viewfinder(!looking);$('#film').onclick=openBack
 $('#review').onclick=()=>review();$('#exit').onclick=()=>viewfinder(false);$('#live').onclick=()=>{authentic=false;ui()};$('#auth').onclick=()=>{authentic=true;ui()};$('#center').onclick=()=>{state.aimX=state.aimY=0;draw()}
 window.onkeydown=e=>{
  if(dlg.open||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  let fn={' ':shutter,w:wind,f:openBack,v:()=>viewfinder(!looking),m:()=>$('#sound').click(),escape:()=>viewfinder(false),r:()=>orient(.45,.3),arrowleft:()=>select(idx-1),arrowright:()=>select(idx+1)}[e.key.toLowerCase()]
  if(fn){wake();e.preventDefault();fn()}
 }
 new ResizeObserver(draw).observe(stage);select(0)
}
init().catch(e=>{console.error(e);$('#notice').textContent='Use a recent browser with WebGL · '+e.message})
