// Scene cache. Terrain follows the categorical model, with a sub-tile shoreline
// interpolated from cell centres. Objects remain keyed to their owning cell.
const Landscape=(()=>{
 const W=544,H=352,U=16,n=noiseAt;
 const make=()=>{let c=document.createElement('canvas');c.width=W;c.height=H;return c};
 const land=make(), scene=make(), cover=make(), map=make();
 const g=scene.getContext('2d'),b=Flora.paint(g),B=Flora.paint(land.getContext('2d'));
 const mask=new Uint8Array(W*H),dist=new Uint8Array(W*H);
 const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
 const wet=(x,y)=>!!mask[(y|0)*W+(x|0)];
 const pos=i=>[i%34*16+8,(i/34|0)*16+8];
 const idx=(x,y)=>Math.floor(y/16)*34+Math.floor(x/16);
 let terrainKey='',cache='',water=[],marsh=[],plants=[],winds=[],smokestacks=[],sparkles=[],orchids=[],bridge,boat,clouds=[];
 const color={water:'#29b4d4',forest:'#229344',wetland:'#5ab878',land:'#a8d86c',restored:'#abdb56',industry:'#cf714c',renewable:'#68b2a2'};
 function terrain(s){
  const c=land.getContext('2d'),im=c.createImageData(W,H),raw=new Uint32Array(im.data.buffer);
  const packed=hex=>{const v=parseInt(hex,16);return (255<<24)|((v&255)<<16)|(v&65280)|(v>>16)};
  const grasses=(s.soilMoisture<34?['a9b44d','bdc055','c6bf54','d1c95c','d6cd68','e4d682']:['81bf50','8cca53','9bd35c','a5d962','acdf69','b5e471']).map(packed);
  const sea=['cbf9e7','8cebdd','57dcd4','38cacc','2cbfc7','23b2c5','20a9c3','219fc1','2096be','208abc','2381b6'].map(packed);
  const beach=['f7e7a2','f0d285','daac64','b18250','88b445','b9de60','9fc654'].map(packed);
  const isSea=(x,y)=>s.grid[cap(y,0,21)*34+cap(x,0,33)].type==='water'?1:0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=y*W+x;
    const fx=(x-8+1.1*Math.sin(y*.35+x*.08)+1.05*Math.sin(y*.14-x*.03)+.48*Math.sin(y*1.2))/U;
    const fy=(y-8+.95*Math.sin(x*.31+y*.13)+1.12*Math.sin(x*.16)+.35*Math.sin(x*1.48))/U;
    const i=Math.floor(fx),j=Math.floor(fy),a=fx-i,d=fy-j;
    const m=(1-d)*((1-a)*isSea(i,j)+a*isSea(i+1,j))+d*((1-a)*isSea(i,j+1)+a*isSea(i+1,j+1));
    mask[k]=m>.485?1:0;dist[k]=200;
    if(x&&mask[k-1]!==mask[k])dist[k]=dist[k-1]=0;
    if(y&&mask[k-W]!==mask[k])dist[k]=dist[k-W]=0;
  }
  for(let f of [1,-1])for(let p=0;p<mask.length;p++){
    const k=f===1?p:mask.length-1-p,i=k%W;
    let v=dist[k],a=k-f*W;
    if(i>0&&i<W-1)v=Math.min(v,dist[k-f]+3);
    if(a>=0&&a<mask.length){
      v=Math.min(v,dist[a]+3);
      if(i>0&&i<W-1)v=Math.min(v,dist[a-1]+4,dist[a+1]+4);
    }
    dist[k]=v;
  }
  sparkles=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let k=y*W+x,d=dist[k]/3,v=n(x,y,s.seed);
    let wave=.68*Math.sin(x*.11+y*.07)+.69*Math.sin(y*.20-x*.05)+.17*Math.sin(x*.49+y*.34);
    if(mask[k]){
      const band=cap(Math.floor(Math.sqrt(Math.max(d,0))*1.42+wave*.42+v*.26),0,10);
      raw[k]=sea[band];
      if(v<.009&&d>3)sparkles.push([x,y,Math.floor(n(y,x,1)*5)+2,n(x,y,2)*6.28]);
    }else if(d<5.6+wave*.45){
      let bottom=mask[k+W*2]||mask[k+W*3],top=mask[k-W*3];
      raw[k]=beach[d<=.35?(bottom?3:0):d<1.8?(bottom?2:1):d<3.5?(v>.87?1:0):d<4.4?(bottom?4:5):6];
    }else{
      
      const v2=wave+Math.sin(x*.05)*.65+Math.sin(y*.08)*.38+(v-.5)*.66;
      
      raw[k]=grasses[cap(Math.floor(3.05+v2),0,5)];
    }
  }
  c.putImageData(im,0,0);
  // Dry footpaths cross the village and the industrial bank.
  const path=(list)=>{
   for(let j=1;j<list.length;j++){
    const [x0,y0]=list[j-1],[x1,y1]=list[j];
    const len=Math.ceil(Math.hypot(x0-x1,y0-y1));
    for(let i=0;i<len;i++){
     let x=Math.round(x0+(x1-x0)*i/len),y=Math.round(y0+(y1-y0)*i/len);
     if(wet(x,y)||dist[x+y*W]<9)continue;
     Flora.shade(c,x,y,3,2,'#d5b96d');Flora.shade(c,x,y-1,3,2,'#eed18b');
    }
   }
  };
  let row=156,mid=riverX(row/16-.5)*16+8;
  let l=Math.round(mid),r=l;
  if(!wet(l,row))for(let dx=1;dx<46;dx++){if(wet(l-dx,row)){l=r=l-dx;break}if(wet(l+dx,row)){l=r=l+dx;break}}
  while(l>0&&wet(l,row))l--;while(r<W-1&&wet(r,row))r++;
  bridge=(r-l>10&&r-l<120)?[l-5,r+5,row]:null;
  if(s.layout==='valley'){
  path([[-1,125],[28,126],[52,137],[88,137],[115,147],[131,172],[151,189],[179,189],[197,179],[213,163],[233,156],[l,156]]);
  path([[135,105],[144,117],[144,137],[128,159]]);
  path([[r,156],[321,156],[341,156],[363,142],[391,135],[439,135],[468,147],[496,149],[530,138],[543,138]]);
  path([[380,140],[395,162],[416,177],[441,177],[454,164],[468,147]]);
  path([[396,134],[405,116],[407,92],[399,76],[403,48],[424,37]]);
  }else{bridge=null}
  for(let i=0;i<4900;i++){
    let x=n(i,12,s.seed)*W|0,y=n(i,8,s.seed)*H|0,k=y*W+x,v=n(i,5);
    if(mask[k]){
     if(v<.19&&dist[k]>6)B(v<.05?'#e5fff66f':'#beffe639',x,y,2+(n(x,y)*5|0),1);
     if(v>.95&&dist[k]<9)Flora.rock(c,x,y,2);
    }else if(dist[k]>16){
     if(v<.28){
      B('#76b64a',x,y,2);B('#69ad474f',x-1,y-1);B('#74bb46',x+2,y-1);
      B('#d3ed77',x+1,y+1);
     }else if(v<.53)B('#d3ef7e',x,y,2);else if(v<.96)B('#649b382e',x,y,3,1);
     else if(v<.99)Flora.flowers(c,x,y,i,2);
     else Flora.rock(c,x,y,2+(n(y,x)*3|0));
    }else if(v<.39)B('#ac804d80',x,y,2);
  }
  if(bridge){
    const [a,d,y]=bridge;
    B('#2558566f',a,y,d-a,11);B('#674228',a,y-6,d-a,14);
    for(let x=a+1;x<d;x+=4){
      B('#b16b34',x,y-5,3,11);B(n(x,y)>.5?'#f6bb6c':'#e4a157',x,y-5,3,9);B('#ffdd8c',x,y-4,1,7);
    }
    for(let y1 of [y-6,y+6]){
     B('#774027',a,y1-2,d-a,2);B('#f4c583',a,y1-3,d-a,1);
     for(let x=a;x<d;x+=11){B('#613d29',x,y1-5,3,7);B('#b26b35',x,y1-4,2,5);B('#ffdc9d',x,y1-5,3,1)}
    }
  }
 }
 // Trees are built once per art variant, not once per redraw.
 const spriteBank=new Map();
 function cachedTree(ctx,x,y,id,size,autumn,drought){
  const k=[id%32,Math.round(size*10),autumn,drought].join('/');
  let img=spriteBank.get(k);
  if(!img){
   img=document.createElement('canvas');img.width=44;img.height=50;
   Flora.tree(img.getContext('2d'),21,42,id%32+192,Math.round(size*10)/10,autumn,drought);
   if(spriteBank.size>=850)spriteBank.clear();
   spriteBank.set(k,img)
  }
  ctx.drawImage(img,x-21,y-42)
 }
 function prepare(s){
   const key=s.layout+s.grid.map(c=>c.type==='restored'?'x':c.type==='wetland'?'m':c.type[0]).join('')+[s.seed,s.policies.filters,s.drought>50,s.soilMoisture<34,s.season==='Autumn'].join();
   if(key===cache)return;
   cache=key;
   const nextLand=s.layout+s.seed+':'+(s.soilMoisture<34)+':'+s.grid.map(c=>c.type==='water'?'1':'0').join('');
   if(nextLand!==terrainKey){terrainKey=nextLand;terrain(s)}
   const ctx=cover.getContext('2d');ctx.clearRect(0,0,W,H);
   water=[];marsh=[];plants=[];winds=[];smokestacks=[];orchids=[];boat=null;
   const homes=[11*34+7,11*34+10,9*34+21,8*34+22,5*34+24,14*34+29];
   const items=[];
   s.grid.forEach((cell,i)=>{
    let [x,y]=pos(i),t=cell.type,id=i+s.seed;
    if(t==='water'){water.push(i);if(!boat&&y>=260&&dist[y*W+x]>39&&x>90&&x<330)boat=[x,y];}
    if(t==='forest'){
     Flora.shade(ctx,x,y,11,9,'#548f3e35');plants.push(i);let count=n(i,2,s.seed)>.37?3:2;
     for(let j=0;j<count;j++){
      let u=x+(j===0?0:j===1?6:-6),v=y+(j===0?6:j===1?0:2)+(n(id,j)*4|0);
      let size=j===0?1.04:.57+n(i,j)*.33;
      items.push([v,()=>cachedTree(ctx,u,v,id+j*175,size,s.season==='Autumn',s.drought>50)]);
     }
    }
    if(s.layout==='valley'&&t==='land'&&homes.includes(i))items.push([y,()=>Structures.cottage(ctx,x,y+4,i%3)]);
    if(t==='wetland')marsh.push(i);
    if(t==='restored'){orchids.push(i);Flora.flowers(ctx,x,y,i,13)}
    if(t==='industry'){
     items.push([y,()=>Structures.factory(ctx,x,y+5,s.policies.filters)]);
     smokestacks.push([x-11,y-34],[x-2,y-30]);
    }
    if(t==='renewable'){
      if(cell.x%2===0)winds.push([x,y+5]);
      else items.push([y,()=>Structures.solar(ctx,x,y+3)]);
    }
   });
   items.sort((a,b)=>a[0]-b[0]).forEach(r=>r[1]());
 }
 function fish(c,x,y,dir=1,weak=false){
   const dot=(color,a,o,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x)+(dir===1?a:-a-w+1),Math.round(y)+o,w,h)};
   dot('#096e915e',-4,2,10,2);
   dot(weak?'#887a46':'#d87830',-3,-2,6,5);
   dot('#bb5c27',-4,-1,9,3);dot('#fff7ce',-3,0,7,2);
   dot('#ff9331',-6,-2,2,5);dot('#ffb738',-4,-1,8,2);dot('#fff4bb',-2,-2,4);
   dot('#233f46',2,-1);dot('#f97d24',-1,1,2,2);
 }
 function life(s,t){
   const pi=Math.PI;
   for(const [x,y,w,p] of sparkles){
    let z=Math.sin(t*1.8+p);
    if(z>.15){b(z>.88?'#efffffbc':'#d9fff989',x-w/2+z*2,y,w);if(z>.97)b('#cbffff',x,y-1,1,3)}
   }
   if(s.algaeBloom>8)for(let j=0;j<s.algaeBloom*.8&&water.length;j++){
    let [u,v]=pos(water[Math.floor(n(j,302)*water.length)]);
    Flora.shade(g,u,v,5+j%4,3,'#7ac6359e');b('#c0de74bd',u-2,v-1,5);
   }
   for(let i=0;i<Math.min(180,s.fishCount)&&water.length;i++){
    let at=water[Math.floor(n(i,72)*water.length)], [x,y]=pos(at);
    let step=t*(.35+n(5,i)*.28)+i*4,dir=Math.cos(step)<0?-1:1;
    for(let d=18;d>=0;d-=3){
     let u=x+Math.sin(step)*d,v=y+Math.sin(step*2.5)*d*.27;
     if(wet(u,v)&&dist[(v|0)*W+(u|0)]>11){fish(g,u,v,dir,s.waterQuality<45);break}
    }
   }
   if(boat){
    let x=boat[0]+(Math.sin(t*.32)*3|0),y=boat[1]+Math.round(Math.cos(t*1.8)*.6);
    Flora.shade(g,x,y+2,11,2,'#17658d91');b('#e3ffff',x-10,y+1,22);b('#563b32',x-7,y-2,15,4);b('#99512d',x-9,y-3,19,3);
    b('#ffbf68',x-9,y-3,19);b('#854332',x,y-23,1,20);b('#ff623e',x+1,y-23,6,3);
    for(let j=0;j<15;j++){let d=(j*.58|0)+1;b('#fff6ce',x-d,y-19+j,d);b('#fefefa',x-d,y-19+j,Math.ceil(d*.65));if(j>=5)b('#ff8451',x+1,y-19+j,j-4)}
   }
   for(let i of marsh){let [x,y]=pos(i);Flora.reeds(g,x,y+3,i,t*1.3)}
   g.drawImage(cover,0,0);
   for(const [x,y] of winds)Structures.wind(g,x,y,t);
   for(let j=0;j<Math.min(80,smokestacks.length);j++){
    let [x,y]=smokestacks[j];g.globalAlpha=s.policies.filters?.25:.78;
    for(let k=0;k<5;k++){
      let a=(t*.36+k*.2+j*.13)%1;
      Flora.shade(g,Math.round(x+13*a*a+Math.sin(a*9)*2),Math.round(y-a*26),Math.round(2+5*a),Math.round(2+4*a),'rgba(97,102,104,'+(.68*(1-a))+')');
    }
    g.globalAlpha=1;
   }
   for(let i=0;i<Math.min(35,s.species.amphibians/2)&&marsh.length;i++){
    let [x,y]=pos(marsh[i%marsh.length]);let u=x-7+Math.cos(t*.65+i)*3,v=y+5-Math.max(0,Math.sin(t*3+i*2.3)-.7)*12;
    b('#2d6944',u,v,5,3);b('#70bb46',u+1,v-1,3,3);b('#284433',u,v-1);b('#284433',u+4,v-1);
   }
   let meadow=orchids.length?orchids:plants;
   for(let j=0;j<Math.min(48,s.species.pollinators/2)&&meadow.length;j++){
     const [x,y]=pos(meadow[Math.floor(n(43,j)*meadow.length)]),u=x+Math.sin(j+t*1.38)*10,v=y-5+Math.sin(t*2.4+j*35)*6;
     b('#75522a',u-1,v,3,2);b('#ffce27',u,v,1,2);b('#ffffed',u-2,v-(Math.sin(t*20+j)<0?1:2),2,2);b('#ffffed',u+1,v-1,2);
   }
   for(let i=0;i<s.cleanupDrones;i++){
     const x=20+((t*16+n(i,9)*W)%(W-40)),y=H*.7+Math.sin(i*5+t*.93)*43;
     Flora.shade(g,x|0,y+12|0,6,2,'#23536955');Structures.drone(g,x,y,t);
   }
   const birdN=Math.min(27,Math.ceil((s.species.birds+s.birdCount)/4));
   for(let i=0;i<birdN;i++){
    let x=(n(i,89)*W+t*(12+n(i,4)*11))%(W+28)-14,y=28+Math.sin(i+t*.8)*13+n(17,i)*220;
    for(let k=-4;k<=4;k++){
     const w=Math.abs(k),v=Math.round(Math.sin(w*.75)*2+Math.cos(t*7+i)*w*.65);
     b('#214b573c',x+k+3,y+19-v,1,2);b('#26494a',x+k,y-v,1,2);if(w>0)b('#f7ffe7',x+k,y-v-1);
    }
   }
 }
 const cloudCache=new Map();
 function cloud(x,y,r){
   if(cloudCache.has(r)){g.drawImage(cloudCache.get(r),Math.round(x)-50,Math.round(y)-32);return}
   const cc=document.createElement('canvas');cc.width=100;cc.height=64;const cg=cc.getContext('2d');
   for(const [dx,dy,w,h] of [[-16,-2,12,7],[0,-8,15,12],[14,-5,11,9],[24,-1,9,5],[5,1,24,7]]){
     Flora.shade(cg,Math.round(50+dx*r),Math.round(32+dy*r),Math.round(w*r),Math.round(h*r),'#e9f7ff');
   }
   for(const [dx,dy,w,h] of [[-16,-4,11,6],[0,-10,13,11],[14,-6,10,9],[24,-2,9,4],[4,-2,20,6]]){
     Flora.shade(cg,Math.round(50+dx*r),Math.round(32+dy*r),Math.round(w*r),Math.round(h*r),'#fff');
   }
   cloudCache.set(r,cc);cloud(x,y,r);
 }
 function draw(s,time,opts={}){
   prepare(s);
   g.drawImage(land,0,0);
   life(s,time);
   for(const cell of s.grid){
     if(cell.pollution>27||cell.heat>56){
       const x=cell.x*16,y=cell.y*16;
       let alpha=cap((cell.pollution-26)/240+(Math.max(0,cell.heat-56))/240,.02,.48);
       b('rgba(155,76,41,'+alpha+')',x,y,16,16);
     }
   }
   if(s.airQuality<88)b('rgba(190,100,54,'+((88-s.airQuality)/330)+')',0,0,W,H);
   if(s.drought>15)b('rgba(247,164,45,'+(s.drought/390)+')',0,0,W,H);
   if(s.season==='Winter')b('#c8ebff30',0,0,W,H);
   if(opts.clouds){
     for(const [dx,dy,r] of [[26,68,.86],[314,24,1.1],[467,248,.7],[243,322,1.3]]){
       const x=(time*3.8+dx+80)%(W+160)-80;
       g.globalAlpha=.075;
       Flora.shade(g,x+14|0,dy+37,Math.round(32*r),Math.round(11*r),'#063551');
       g.globalAlpha=.57; cloud(x,dy,r);g.globalAlpha=1;
     }
   }
   if(opts.night){
     b('#0c1b55a8',0,0,W,H);
     g.save();g.globalCompositeOperation='lighter';
     for(let i of [11*34+7,11*34+10,9*34+21,8*34+22,5*34+24,14*34+29]){
       if(s.layout==='classic'||s.grid[i].type!=='land')continue;
       const [x,y]=pos(i);
       const light=g.createRadialGradient(x,y,1,x,y,22);light.addColorStop(0,'#ffb54768');light.addColorStop(1,'#ff9c1c00');
       b(light,x-22,y-22,44,44);b('#ffb742',x+3,y-3,4,3);b('#eba949',x-5,y-3,3,3)
     }
     for(const [x,y] of smokestacks){b('#ff5924',x-1,y,2,1);if(Math.sin(time*3)>0)b('#fc765d',x,y-1)}
     for(const i of orchids){
       let [x,y]=pos(i);let v=Math.sin(time*1.7+i);
       if(v<0)continue;
       g.globalAlpha=.2+v*.8;
       x+=Math.round(Math.sin(time+i)*6);y-=Math.round(4+Math.cos(time*1.6+i)*3);
       Flora.shade(g,x,y,3,3,'#b5e83830');b('#fefe79',x,y,1,1)
     }
     g.restore();
   }
   if(s.stormPulse>.025){
     b('rgba(30,51,98,'+s.stormPulse*.35+')',0,0,W,H);
     for(let j=0;j<300*s.stormPulse;j++)b('#e8f8ff9f',(n(j,0)*W+time*55)%W,(n(j,14)*H+time*179)%H,1,5);
   }
   if(s.tippingRisk>60){g.lineWidth=6;g.strokeStyle='#e25e4f';g.strokeRect(1,1,W-1,H-1)}
   return scene;
 }
 function mini(s){
   const c=map.getContext('2d');
   for(const cell of s.grid){c.fillStyle=color[cell.type];c.fillRect(cell.x*16,cell.y*16,16,16)}
   return map;
 }
 return {draw,mini,fish,pos,idx,color,W,H};
})();
