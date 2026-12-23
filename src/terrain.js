// Spatial noise is stateless. Generating scenery never draws from the simulation.
function noiseAt(x,y,s=0){
 let n=Math.imul(x|0,1597334677)^Math.imul(y|0,3812015801)^Math.imul(s|0,2246822519);
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function riverX(y){return 16.8 + 2.45*Math.cos(y*.54+.1)-.14*y;}
function initialTerrain(x,y,seed=4281){
 const n=(k=0)=>noiseAt(x,y,seed+k);
 const phase=seed===4281?0:(noiseAt(1,2,seed)-.5)*4;
 const coast=16.6+1.35*Math.sin(x*.44+1.4+phase)+.76*Math.sin(x*.88+.8)+.5*n();
 const river=Math.abs(x-riverX(y)-phase);
 let sea=(y>coast || river < 1.27 + .42*n(2) + Math.max(0,y-10)*.22 || (x-15)**2/24+(y-16)**2/8 < 1);
 if((x-25)**2/5+(y-18)**2/2<1)sea=false;
 if(sea) return 'water';
 if((x===26&&y===7)||(x===29&&y===8)||(x===27&&y===10))return 'industry';
 if((x===6&&y===7)||(x===10&&y===8)||(x===8&&y===6)||(x===23&&y===12))return 'renewable';
 let shoreline=(river<2.75+Math.max(0,y-10)*.24 || y>=coast-1);
 if(shoreline && n(3)<.22)return 'wetland';
 const open=(Math.abs(x-8)<4&&Math.abs(y-7)<2) || (x>=25&&x<=30&&y>=6&&y<=10) || (Math.abs(x-8)<3&&Math.abs(y-11)<2)||(x>=20&&x<=23&&y>=8&&y<=10);
 if(!open){
   const hills=Math.sin(.62*x+.39*y+phase)*.68+Math.cos(y*.85-x*.2+phase)*.53+.6*Math.cos(x*.75+y*.37);
   const grove=(x<4||x>30||y<5)?.36:.19;
   if(n(4)<grove+hills*.24)return 'forest';
   if(n(8)<.11)return 'restored';
 }
 return n(14)<.05?'restored':'land';
}
if(typeof module!=='undefined')module.exports={initialTerrain,noiseAt};
