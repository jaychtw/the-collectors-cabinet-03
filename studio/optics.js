// Drop-in finder for the cabinet viewer. Source coordinates are 1536 × 1024.
// A few depth mattes describe a still life, not a full 3D reconstruction.
function createOptics(source){
 const screen=$('#optic'),ctx=screen.getContext('2d'),W=1536,H=1024
 const make=(w=W,h=H)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 // Overlap masks slightly so soft edges reveal the next layer without seams.
 const layers=[
  [12,'M0 0H1536V1024H0Z'],
  [2.8,'M0 0H290L229 423H0Z M304 0H335V612H304Z M408 0H441V610H408Z M1070 0H1108V600H1070Z M1451 0H1482V606H1451Z M0 577H1536V635H0Z'],
  [1.5,'M0 625H1536V735H0Z M830 462 Q880 454 947 462 L958 473 Q929 490 962 516 C1003 579 990 670 950 697 L950 712 Q896 730 831 709 L833 697 C794 645 788 555 832 506 Q850 479 830 462Z M854 461L792 349L799 346L865 459Z M897 463L944 234L951 236L904 466Z M906 461L1001 383L1007 386L914 466Z M869 450L877 391L883 391L876 454Z M821 457L862 433L793 403L865 423L847 379L896 437L939 371L920 430L970 419L920 467Z M852 188 C849 165 903 146 938 147 Q992 146 1047 183 L1057 209 Q1016 262 946 258 Q885 262 852 188Z M702 354 C694 305 777 253 835 265 C910 288 871 355 814 378 Q739 428 702 354Z M951 361 Q961 277 1034 305 C1100 329 1157 421 1068 428 Q968 412 951 361Z M868 387 Q881 335 896 387 Q889 438 868 387Z'],
  [1.15,'M0 425L410 419Q430 420 425 493L456 499L452 714L0 765Z M0 698H1536V797H0Z'],
  [.8,'M0 749H1536V859H0Z M1166 763 Q1176 744 1232 744 L1208 637 C1195 591 1453 596 1441 652 Q1530 621 1504 696 Q1490 730 1421 748 L1415 756 Q1505 741 1490 788 Q1475 845 1289 834 Q1167 825 1166 763Z M437 605 A145 155 0 1 0 727 605 A145 155 0 1 0 437 605 M553 464 L552 425 L603 425 L607 464Z M449 800 L473 717 L689 717 L709 799Z'],
  [.62,'M0 820H1536V1024H0Z M108 837L429 791L539 875L154 968Z M731 884L825 806L1185 850L1157 967Z'],
  [.52,'M0 962H1536V1024H0Z M429 951L556 844L947 907L800 1018Z']
 ]
 // Evens out the horizontal transitions on the tabletop. Object masks are kept crisp.
 const masks=layers.map(([d,path],i)=>{
  if(!i)return null
  let a=make(),g=a.getContext('2d')
  g.fillStyle='white'
  if(i>=2){
   const top=[0,0,625,681,730,816,930][i],edge=g.createLinearGradient(0,top-21,0,top+46)
   edge.addColorStop(0,'#fff0');edge.addColorStop(1,'#fff')
   g.fillStyle=edge;g.fillRect(0,top-21,W,H);g.fillStyle='white'
   path=path.replace(/^M0 [0-9]+H1536V[0-9]+H0Z/,'').replace(/ M0 698H1536V797H0Z/,'')
  }
  g.fill(new Path2D(path))
  if(i===4){g.lineWidth=10;g.strokeStyle='white';g.beginPath();g.ellipse(578,416,50,35,0,0,Math.PI*2);g.stroke()}
  const soft=make(),s=soft.getContext('2d')
  s.filter='blur(2px)';s.drawImage(a,0,0)
  return soft
 })
 const pyramid=[source],sigmas=[0,1.2,2.6,5.4,10.6,21],frame=make(),tmp=make(),g=frame.getContext('2d'),t=tmp.getContext('2d')
 let signature=''
 function blurred(index){
  if(!pyramid[index]){
   const s=index>=4?4:index>=2?2:1,a=make(W/s,H/s),c=a.getContext('2d')
   const pad=64/s
   // Pad the four edges before filtering so the lens never introduces black borders.
   const padded=make(a.width+pad*2,a.height+pad*2),q=padded.getContext('2d')
   q.translate(pad,pad)
   for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
    q.save();q.translate(x<0?0:x===1?2*a.width:0,y<0?0:y===1?2*a.height:0)
    q.scale(x?-1:1,y?-1:1);q.drawImage(source,0,0,a.width,a.height);q.restore()
   }
   c.filter='blur('+sigmas[index]/s+'px)';c.drawImage(padded,-pad,-pad);pyramid[index]=a
  }
  return pyramid[index]
 }
 function depth(diopter,amount){
  let key=diopter+'|'+amount
  if(key===signature)return
  signature=key;g.clearRect(0,0,W,H)
  layers.forEach(([d],i)=>{
   const radius=Math.min(21,Math.max(0,Math.abs(diopter-1/d)*amount-.15))
   let j=1;while(j<sigmas.length-1&&sigmas[j]<radius)j++
   let mix=(radius-sigmas[j-1])/(sigmas[j]-sigmas[j-1])
   t.globalCompositeOperation='copy';t.drawImage(blurred(j-1),0,0,W,H)
   t.globalCompositeOperation='source-over'
   if(mix>.001){t.globalAlpha=mix;t.drawImage(blurred(j),0,0,W,H);t.globalAlpha=1}
   if(i){t.globalCompositeOperation='destination-in';t.drawImage(masks[i],0,0)}
   g.drawImage(tmp,0,0)
  })
 }
 function render(shot=false){
  let wide=idx>=3,ratio=wide?1:1.5,optical=authentic&&!shot,rf=idx===2&&optical
  let normal=wide?80:50,fl=focal(),scale=Math.min(.982,.72*normal/fl)
  let sy=rf?.985:scale,sx=sy*ratio/1.5
  let cx=clamp(.5+state.aimX,scale*ratio/3,1-scale*ratio/3),cy=clamp(.5-state.aimY,scale/2,1-scale/2)
  const lens=+ap(),focus=state.focus/500,stop=optical&&(!state.preview||idx===3)?+model.apertures[0]:lens
  const ev=Math.log2(isoVal()/400*125/Number(speed())*16/(lens*lens))
  const light=optical?Math.max(.32,Number(model.apertures[0])/stop):clamp(2**(ev*.26),.06,4)
  depth(focus,rf?0:26*(fl/normal)**2/stop)
  let w=screen.clientWidth,h=screen.clientHeight,dpr=Math.min(2,devicePixelRatio)
  let fh=shot?1024:Math.max(30,Math.min(h-(h<325?68:96),(w-14)/ratio)),fw=fh*ratio
  let canvas=shot?make(fw,fh):screen,c=shot?canvas.getContext('2d'):ctx
  if(!shot){
   const sw=Math.round(w*dpr),sh=Math.round(h*dpr)
   if(screen.width!==sw||screen.height!==sh){screen.width=sw;screen.height=sh}
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  }
  c.save();c.translate(shot?fw/2:w/2,shot?fh/2:h/2)
  c.beginPath();c.rect(-fw/2,-fh/2,fw,fh);c.clip()
  if(wide&&optical)c.scale(-1,1)
  let x=rf?.5:cx,y=rf?.5:cy
  function paint(shift=0){
   c.filter='brightness('+light+')'
   c.drawImage(frame,(x-sx/2)*W,(y-sy/2)*H,sx*W,sy*H,shift-fw/2,-fh/2,fw,fh)
   c.filter='none'
  }
  paint()
  let vg=c.createRadialGradient(0,0,.27*fh,0,0,.93*fh);vg.addColorStop(0,'#180f0600');vg.addColorStop(1,'#10061438')
  c.fillStyle=vg;c.fillRect(-fw/2,-fh/2,fw,fh)
  if(shot){c.restore();return canvas.toDataURL('image/jpeg',.94)}
  c.lineWidth=1;c.strokeStyle='#fff9'
  function distanceAt(u,v){
   for(let i=layers.length-1;i>0;i--)if(masks[i].getContext('2d').getImageData(u*W,v*H,1,1).data[3]>127)return layers[i][0]
   return 12
  }
  const delta=optical&&!wide?clamp(1/distanceAt(cx,cy)-focus,-1.4,1.4):0
  if(rf){
   c.translate((cx-.5)*fw/sx,(cy-.5)*fh/sy)
   const a=fw*scale/sx,b=fh*scale/sy
   c.strokeStyle='#fff9d9';c.lineWidth=1.35;c.strokeRect(-a/2,-b/2,a,b)
   c.save();c.beginPath();c.rect(-fh*.13,-fh*.065,fh*.26,fh*.13);c.clip()
   c.translate(-((cx-.5)*fw/sx),-((cy-.5)*fh/sy))
   c.globalAlpha=.55;paint(delta*fw*.045);c.fillStyle='#fff9a745';c.fillRect(-fw/2,-fh/2,fw,fh);c.restore()
  }else if(optical&&!wide){
   const r=fh*.079
   c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
   for(let side of [-1,1]){c.save();c.beginPath();c.rect(-r,0,r*2,r*side);c.clip();paint(side*fw*.021*delta);c.restore()}
   c.restore();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.moveTo(-r,0);c.lineTo(r,0);c.stroke()
   c.strokeStyle='#0007';c.beginPath();c.arc(0,0,r+2,0,Math.PI*2);c.stroke()
  }else{
   c.globalAlpha=.42
   for(let side of [-1,1]){c.beginPath();c.moveTo(side*fw/6,-fh/2);c.lineTo(side*fw/6,fh/2);c.moveTo(-fw/2,side*fh/6);c.lineTo(fw/2,side*fh/6);c.stroke()}
  }
  c.restore()
  $('#fmeta span').textContent=(optical?model.name:'EV '+(ev>=0?'+':'')+ev.toFixed(1))+'   ·   '+fl+' mm   ·   '+dist()+(optical&&state.preview?'   DOF':'')
 }
 return render
}
