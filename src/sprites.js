/* Hand-pixelled structures. All origins are at ground contact except the flying drone. */
const Structures = (() => {
  const ink='#314551', dark='#475765', edge='#728393', zinc='#a2b6bd', light='#fff9da';
  const cream='#ffebb7', buff='#efbf80', ochre='#bc8054', brown='#80483a';
  const pane='#296081', glass='#5faab6', glint='#c2f3ea', white='#fffef5';
  const red='#cb4633', orange='#ff8254', deep='#893f40';
  const cast='rgba(26,69,57,.30)', contact='rgba(23,55,55,.40)';
  const tiles=new Map();
  function sprite(c,key,x,y,w,h,ox,oy,draw) {
    let image=tiles.get(key);
    if (!image) {
      image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
      image.width=w; image.height=h;
      const g=image.getContext('2d');
      draw((a,b,width,height,colour)=>{g.fillStyle=colour;g.fillRect(a,b,width,height)});
      tiles.set(key,image);
    }
    c.drawImage(image,Math.round(x)-ox,Math.round(y)-oy);
  }
  function factory(c,x,y,filters=false) {
    // Exhaust vents at (-11, -39) and (-2, -35).
    sprite(c,filters?'clean':'mill',x,y,42,43,19,39,(r)=>{
      r(4,31,36,6,cast); r(11,37,31,4,cast); r(13,41,25,1,cast);
      r(5,34,30,2,contact); r(10,38,29,2,contact);
      // Banded stacks with brick shading and rolled lips.
      for(const [cx,top] of [[8,0],[17,4]]) {
        r(cx-3,top+1,7,19,ink);
        for(let i=1;i<19;i++) {
          const band=Math.floor((i-1)/3)%2;
          r(cx-2,top+i,5,1,band?zinc:deep);
          r(cx-2,top+i,4,1,band?light:red);
          r(cx-2,top+i,1,1,band?white:orange);
        }
        r(cx-3,top+14,7,3,dark); r(cx-2,top+14,5,1,zinc);
        if(filters) {
          r(cx-4,top+1,9,5,ink); r(cx-3,top,7,1,dark);
          r(cx-3,top+1,7,4,zinc); r(cx-3,top+1,7,1,white);
          r(cx-3,top+3,6,2,'#197877');
          for(let k=-3;k<3;k+=2) r(cx+k,top+3,1,2,'#65e4b1');
          r(cx+3,top+3,1,1,'#e0fc72');
        } else {
          r(cx-3,top,7,2,ink); r(cx-2,top+1,5,1,deep); r(cx-2,top+1,3,1,red);
        }
      }
      // Rear boiler house and raised parapet.
      r(1,18,22,17,ink); r(2,20,20,13,ochre); r(2,20,16,12,cream);
      r(2,21,16,2,buff); r(2,32,17,2,brown);
      r(0,18,23,3,ink); r(1,17,21,1,ink); r(2,16,19,1,ink);
      r(1,18,21,2,edge); r(2,17,19,1,zinc); r(1,18,18,1,glint);
      r(3,23,13,5,brown); r(3,24,12,3,pane);
      for(let i=4;i<=14;i+=3) {r(i,24,2,2,glass); r(i,24,1,1,glint)}
      r(2,28,10,1,white); r(3,29,3,4,dark); r(4,29,1,3,edge);
      // Repeating sawtooth roof planes over a cream brick façade.
      r(7,26,30,13,ink); r(8,27,28,11,ochre); r(8,28,27,9,cream);
      r(8,36,27,2,buff); r(8,37,28,1,brown);
      for(let bay=0;bay<3;bay++) {
        const k=7+bay*10;
        r(k+7,20,3,11,ink); r(k+8,21,1,8,dark);
        for(let j=0;j<9;j++) {
          const t=24-Math.floor(j/2);
          r(k+j,t,1,7,ink); r(k+j,t+1,1,4,edge);
          r(k+j,t+1,1,1,zinc);
          r(k+j,t+3,1,1,j%2?edge:zinc);
          r(k+j,t+5,1,1,dark);
          if(j>1) r(k+j,t+7,1,31-t-7,buff);
        }
        r(k+5,29,3,1,light); r(k+7,28,1,1,light);
        r(k+1,31,1,6,light); r(k+8,30,1,7,ochre);
        r(k+2,31,6,5,brown); r(k+2,31,6,4,ink);
        if(bay!==1) {
          r(k+2,32,5,3,pane); r(k+4,32,1,3,dark);
          for(const u of [2,5]) {r(k+u,32,2,2,glass);r(k+u,32,1,1,glint)}
          r(k+2,36,6,1,light);
        } else {
          r(k+1,31,7,8,ink); r(k+2,32,5,6,edge);
          for(const y of [33,35,37])r(k+2,y,5,1,dark);
          r(k+1,30,7,1,red); r(k+2,30,4,1,orange);
        }
      }
      r(7,30,1,7,brown); r(36,28,1,10,ink);
      r(17,39,9,1,edge); r(18,39,6,1,zinc);
    });
  }
  function cottage(c,x,y,variant=0) {
    const style=Math.abs(Math.trunc(variant))%3;
    sprite(c,'farm'+style,x,y,29,28,13,24,(r)=>{
      const [shade,tile,sun,star]=[
        ['#8f3935','#c7472d','#f46935','#ffae59'],
        ['#8e4234','#ca5d2e','#ec9037','#ffcc68'],
        ['#733840','#a93b3a','#dd5440','#fc8a58']
      ][style];
      r(4,18,22,5,cast); r(5,23,22,2,cast); r(8,25,17,1,cast);
      r(4,21,20,3,contact);
      r(3,11,20,12,brown); r(4,12,18,10,ochre);
      r(5,14,16,7,cream); r(5,14,16,2,buff);
      r(5,21,16,1,buff); r(12,15,1,7,ochre);
      // Chimney, tiled roof and projecting eaves.
      r(16,1,4,8,brown); r(17,1,2,7,ochre); r(17,2,1,5,buff);
      r(15,0,6,3,ink); r(16,1,4,1,zinc);
      for(let j=0;j<10;j++) {
        const d=Math.floor(j/2);
        r(6-d,4+j,14+d*2,1,brown);
        r(7-d,4+j,12+d*2,1,j<2?sun:tile);
        if(j>1) for(let i=8-d+(j%3);i<19+d;i+=4)r(i,4+j,2,1,j%2?shade:sun);
      }
      r(5,3,15,1,brown); r(6,4,13,1,star);
      r(16,3,4,3,brown); r(17,3,2,3,ochre); r(17,3,1,2,buff);
      r(1,13,24,2,brown); r(2,13,22,1,shade); r(2,12,21,1,sun);
      // Front gable and attic vent.
      for(let j=0;j<8;j++) {
        r(9-j,6+j,j*2+2,2,brown);
        r(9-j,6+j,2,1,star);
        r(9+j,6+j,2,1,shade);
        if(j>1)r(11-j,6+j,j*2-2,1,brown);
        if(j>2)r(12-j,6+j,j*2-4,1,buff);
        if(j>3)r(13-j,6+j,j*2-6,1,cream);
      }
      r(9,5,2,1,brown);r(9,6,2,1,star);
      r(8,11,4,3,brown);r(9,11,2,2,pane);r(9,12,1,1,glint);
      r(4,14,1,7,brown);r(14,14,1,7,brown);r(5,14,9,1,buff);
      r(8,16,4,7,brown); r(9,17,2,5,'#9a5441');r(10,19,1,1,star);
      r(7,23,6,1,dark);r(8,23,4,1,zinc);
      r(7,15,6,1,shade);r(7,14,5,1,sun);
      // Window and flower box.
      r(15,16,5,4,brown); r(16,16,3,3,pane);
      r(16,17,3,2,glass);r(17,16,1,3,brown);r(16,17,1,1,glint); r(18,17,1,1,glint);
      r(14,20,6,1,ochre);r(15,20,4,1,'#538244');r(16,20,1,1,red);r(18,20,1,1,orange);
      for(const k of [0,20]) {
        r(k,22,6,3,dark); r(k+1,21,4,3,edge);
        r(k+1,21,3,1,light); r(k,22,2,1,zinc);r(k+3,23,3,1,zinc);
        r(k+1,19,2,2,'#41804b');r(k+2,18,1,2,'#9ebd33');
      }
      r(3,20,4,2,'#41784a');r(4,19,2,2,'#7cbc42');r(5,19,1,1,light);
      r(5,17,2,1,'#568539');r(6,16,1,1,'#e84948');r(3,18,1,1,orange);
    });
  }
  function solar(c,x,y) {
    sprite(c,'solar',x,y,25,17,11,14,(r)=>{
      r(3,10,21,2,cast);r(4,12,18,3,cast); r(6,15,14,1,cast);
      for(const p of [4,16]) {r(p,7,2,8,ink);r(p,10,1,3,zinc);r(p-1,14,4,1,dark)}
      for(let j=0;j<=10;j++) {
        const k=3-Math.floor(j/3);
        r(k,j,19,1,ink);
        if(j===10||j===0)continue;
        r(k+1,j,17,1,j===9?dark:j===1?'#acd2d9':j===5?'#699dbc':'#254979');
        if(j>1&&j<9)for(let i=0;i<3;i++) {
          if(j!==5) {r(k+1+i*6,j,5,1,j<5?'#3674a3':'#305987'); r(k+1+i*6,j,1,1,'#143e72')}
          if(i<2)r(k+6+i*6,j,1,1,'#8db5c9');
        }
        if(j===2||j===3) r(k+6-j,j,2,1,glass);
      }
    });
  }
  function wind(c,x,y,timeSeconds=0) {
    sprite(c,'tower',x,y,19,36,3,33,(r)=>{
      r(2,32,8,2,contact); r(8,31,6,2,cast); r(14,30,4,2,cast);
      r(1,2,4,30,edge);r(2,3,2,27,white);r(4,3,1,27,zinc);
      r(0,27,6,6,edge);r(1,27,3,5,white);r(4,27,1,5,zinc);
      r(0,32,7,2,dark);r(1,32,4,1,zinc);
      r(2,3,2,2,zinc);
    });
    const phase=Math.round(timeSeconds*15)%32;
    sprite(c,'rotor'+phase,x,y,33,33,16,47,r=>{
      for(let i=0;i<3;i++) {
        const angle=(i+phase/32)*Math.PI*2/3-Math.PI/2;
        const a=Math.cos(angle),b=Math.sin(angle);
        for(let u=-15;u<=15;u++)for(let v=-15;v<=15;v++){
          const len=a*u+b*v, side=a*v-b*u;
          if(len<1||len>15.5)continue;
          const width=len<4?.9+len*.17:1.62-(len-4)*.09;
          const dist=side+(len-7)*.075;
          if(Math.abs(dist)<width+.28)r(16+u,16+v,1,1,dist>width-.45?'#9db9c4':white);
        }
      }
      r(15,14,3,5,edge);r(14,15,5,3,edge);r(15,15,3,3,white);r(16,16,1,1,glass);
    });
  }
  function drone(c,x,y,timeSeconds=0) {
    const fast=Math.floor(timeSeconds*12)%2;
    sprite(c,'drone'+fast,x,y,14,10,7,5,(r)=>{
      r(1,3,12,2,ink);r(3,6,1,3,ink);r(10,6,1,3,ink);
      r(4,2,6,5,ink);r(5,2,4,2,zinc);r(5,2,3,1,white);
      r(5,5,4,2,pane);r(6,5,2,1,'#6bf8cb');
      for(const i of [0,9]) {
        r(i+2,0,1,4,dark); r(i,1,5,1,fast?white:zinc);r(i+1,3,2,1,orange);
        if(!fast)r(i+1,0,2,1,glint);
      }
    });
  }
  return {factory,cottage,wind,solar,drone};
})();
