// Pixel brushes, all anchors are at ground level.
const Flora=(()=>{
 const dark='#245749',trunk='#6a4530';
 function paint(g){ return (color,x,y,w=1,h=1)=>{g.fillStyle=color;g.fillRect(x|0,y|0,w,h)} }
 function shade(g,x,y,w,h,color='#254c5250'){
  g.fillStyle=color;
  for(let j=-h;j<=h;j++){const dx=(w*Math.sqrt(1-j*j/(h+.55)**2))|0;g.fillRect(x-dx,y+j,2*dx+1,1)}
 }
 const greens=[
 ['#174f42','#166045','#228050','#3e9d4b','#74be4a','#a0d84c','#d0ed6a'],
 ['#235749','#23644a','#318449','#589e3e','#8cbd39','#b8dc48','#e2ed72'],
 ['#164947','#185e4a','#1e7650','#2c9455','#47b762','#7cd45a','#b2e968'],
 ['#1c5149','#21694a','#2e8b45','#55aa3f','#92c837','#bcdf48','#f0f081'],
 ['#184953','#195d52','#1d7656','#299561','#43af6a','#77ce73','#abe78e'],
 ['#684131','#8b4731','#b8572a','#db742c','#ef9234','#ffba43','#ffe47c'],
 ['#524635','#735134','#8d6836','#b0873b','#cda546','#efd467','#fff1a0']
 ];
 function tree(g,x,y,id=0,size=1,autumn=false,stress=false){
  let v=0; const rand=()=>noiseAt(id,++v,397);
  const pine=id%4===0||id%7===0;
  const p=greens[stress?6:autumn&&id%5<3&&!pine?5:pine?(id%3===0?2:4):id%4];
  const b=paint(g);
  const h=(size*(pine?24+rand()*11:18+rand()*8))|0, w=Math.max(3,Math.round(h*(pine?.26:.405)));
  shade(g,x+3,y,w+1,Math.round(w*.4),'#2f6b494a'); shade(g,x+1,y,Math.round(.65*w),2,'#27503158');
  b('#4a392b',x-1,y-h*.48,3,Math.ceil(h*.48)+1);
  b('#926040',x-1,y-h*.4,2,Math.ceil(h*.4)); b('#c4894b',x-1,y-4,1,3);b(trunk,x-2,y,2);b('#57442d',x+1,y,2);
  if(pine){
   for(let layer=0;layer<3;layer++){
    let top=y-h+Math.round((2-layer)*h*.23),span=Math.floor(h*(.4+.02*layer)),r=w-layer;
    for(let j=0;j<span;j++){
      let a=Math.round(r*j/span);
      for(let k=-a;k<=a;k++){
       let z=j/span,q=k/Math.max(a,1);
       let c= q<-.55?4:q<.1?3:q<.72?2:1;
       if(z<.46)c++;if(z>.76)c--;if(z>.88)c--;
       if(rand()<.24)c++;let drop=j>span-3?Math.abs(k%3):0;
       b(p[Math.max(0,Math.min(6,c))],x+k,top+j+drop,1,drop?2:1);
      }
    }
   }
   b(p[5],x,y-h,1,3);
  }else{
   const cy=y-Math.round(h*.58);
   // small overlapping leaf masses with a dark lower rim and clusters of sunlit leaves
   const group=(cx,cy,rx,ry,level)=>{
     for(let j=-ry;j<=ry;j++){
      const a=Math.round(rx*Math.sqrt(1-j*j/(ry+.25)**2));
      const l=rand()>.7?1:0;
      for(let k=-a+l;k<=a;k++){
       const u=(k/rx)*.56+(j/ry)*.9;
       const speck=rand(),tone=u>.84?0:u>.36?1:u>-.06?2:u>-.65?3:4;
       let col=tone+level+(speck<.13?1:speck>.86?-1:0);
       if(u>.98||j===ry)col=level<2?0:2;
       b(p[Math.min(6,Math.max(0,col))],cx+k,cy+j);
      }
     }
    };
    group(x,cy,w,Math.round(w*.86),0);
    group(x+Math.round(w*.55),cy-1,Math.ceil(w*.53),Math.ceil(w*.62),1);
    group(x-Math.round(w*.53),cy,Math.ceil(w*.58),Math.ceil(w*.63),1);
    group(x,cy-Math.round(w*.48),Math.ceil(w*.76),Math.ceil(w*.65),2);
    for(let j=0;j<Math.floor(w*.92);j++){
     const a=rand()*Math.PI*2,rad=rand()*w*.75;
     b(p[4+(rand()*3|0)],x-1+Math.cos(a)*rad,cy-3+Math.sin(a)*rad,2,1);
    }
  }
 }
 function reeds(g,x,y,seed,t=0){
  const b=paint(g);
  shade(g,x,y,7,3,'#157968');shade(g,x-1,y-1,6,2,'#3bb99a');
  b('#91edc5',x-6,y-1,5,1);b('#8ed8b2',x+1,y+1,3,1);
  for(let i=0;i<11;i++){
    let u=x+i-5,v=y+(i%3)-1,h=Math.floor(3+noiseAt(seed,i,89)*7), j=Math.round(Math.sin(i+seed+t)*1.3);
    b('#2d7d48',u,v-h,1,h);b(i%2?'#81bc3e':'#bed44d',u+j,v-h-1,1,h-2);
    if(h>6){ b('#804929',u+j,v-h-2,2,3);b('#d47b34',u+j,v-h-2,1,2) }
  }
 }
 function flowers(g,x,y,id,n=9){
  const b=paint(g);
  for(let i=0;i<n;i++){
   let u=x+(noiseAt(i,id,75)*14|0)-7,v=y+(noiseAt(i,id,227)*9|0)-4;
   const f=['#ff8962','#feec90','#fffdf2','#ffbd2f','#f58ab4','#eee9ff'][Math.abs(i+id)%6];
   b('#599a3f',u,v,1,3);b('#70ae37',u-1,v+1,3,1);b(f,u-1,v-1,3,1);b(f,u,v-2,1,3);b('#f2ae29',u,v-1);
  }
 }
 function rock(g,x,y,r){
  shade(g,x+1,y,r+1,1,'#27523946');
  shade(g,x,y-1,r,r*.65|0,'#53695c');shade(g,x,y-2,r-1,r*.64|0,'#90a196');
  paint(g)('#cbd3ae',x-r+1,y-r+1,r,1);
 }
 return {tree,reeds,flowers,shade,rock,paint};
})();
