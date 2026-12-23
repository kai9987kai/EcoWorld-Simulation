const paths={
 wind:'M3 8h9a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M4 16h10a3 3 0 1 1-3 3',
 drop:'M12 2C10 6 5 10.5 5 15a7 7 0 0 0 14 0C19 10.5 14 6 12 2Z M8.5 14.5a3.4 3.4 0 0 0 2 3',
 leaf:'M20 3C14 7 3 3 4 14a7 7 0 0 0 9 5Q22 17 20 3ZM3 21l12-11',
 butterfly:'M12 13C10 10 4 2 2 6Q1 12 6 14C1 16 5 23 9 19Q11 17 12 14Q14 18 15 19C19 23 23 16 18 14Q23 12 22 6C20 2 14 10 12 13ZM10 5l2 4 2-4M12 9v9',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5ZM8.5 11.5l2.5 2.5 4.8-5',
 sprout:'M12 21v-6Q11 8 3 9q0 7 9 7M12 13Q12 3 21 3q0 9-9 10M5 21h14',
 world:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM6 4l5 4-2 4-5 1-2-2M19 5l-3 3 1 3 5 1M14 21l-3-6 4-2 4 3-3 5',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M6 18L18 6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 pause:'M6.5 5h3v14h-3zm8 0h3v14h-3z',play:'M7 4l12 8-12 8z', step:'M5 5l10 7-10 7zM19 5v14',
 save:'M5 3h11l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2ZM7 3v6h9V3M7 21v-8h10v8',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17v.3',
 layers:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 undo:'M8 4 3 9l5 5M3 9h11q7 0 7 6t-7 6h-3',redo:'M16 4l5 5-5 5M21 9H10q-7 0-7 6t7 6h3',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',collapse:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
 sliders:'M3 6h4m4 0h10M3 18h9m4 0h5M3 12h12m4 0h2M7 4v4h4V4zM15 10v4h4v-4zM12 16v4h4v-4z',
 chart:'M4 4v16h17M8 15v-4m5 4V6m5 9V9',
 flask:'M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 heart:'M12 21 4 13C-2 6 7-1 12 7c5-8 14-1 8 6Z',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 grid:'M3 3h18v18H3zM3 9h18m-18 6h18M9 3v18m6 0V3',
 hand:'M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 1 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 1 1 3 0v7q0 7-7 7-4 0-6-3l-4-6q-1-4 3-2z',
 check:'M4 12l5 5L20 6', download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 swap:'M3 8h17l-4-4M21 16H4l4 4',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.25',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v4m0 12v4M2 12h4m12 0h4M12 12h.1',
 cloud:'M7 18a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8Z',
 spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4'
};
const icon=(k,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="'+(['pause','play','step'].includes(k)?'currentColor':'none')+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const art=(k,size=32)=>'<canvas data-art="'+k+'" width="48" height="48" class="pixel" style="width:'+size+'px;height:'+size+'px" aria-hidden="true"></canvas>';
function drawArt(c){
 const k=c.dataset.art,g=c.getContext('2d'),b=Flora.paint(g);
 g.imageSmoothingEnabled=false;
 function scale(f){g.translate(24,24);g.scale(f,f);g.translate(-24,-24)}
 function island(){
   for(let j=0;j<7;j++)Flora.shade(g,24,38-j,21-(j===0?3:0),6,j<1?'#754a32':j<5?'#b77b41':'#6caa36');
   Flora.shade(g,24,30,21,6,'#b6e45b');
   b('#4f8c34',9,36,8,2);b('#5f9b38',31,36,4,3);b('#ebbd68',21,40,4,2);
 }
 if(k==='logo'){island();Flora.tree(g,33,31,161,1);Flora.tree(g,18,33,420,1.03);Flora.flowers(g,26,34,1,3)}
 if(k==='tree'){scale(1.3);Flora.tree(g,24,38,422,1.28);Flora.flowers(g,30,36,9,2)}
 if(k==='factory')Structures.factory(g,22,42,false);
 if(k==='renewable'){
  Flora.shade(g,24,24,21,20,'#c9eaf5');
  Flora.shade(g,24,35,17,7,'#85c464');
  Structures.wind(g,29,46,.38);Structures.solar(g,15,41)
 }
 if(k==='cleanup'){scale(2.7);Structures.drone(g,24,24,.15);b('#48cdd2',19,30,11);b('#75e0e2',22,32,6)}
 if(k==='wetland'){scale(1.95);Flora.shade(g,24,29,11,5,'#2497af');Flora.shade(g,24,28,11,5,'#59cfda');Flora.reeds(g,23,28,991);b('#ddfff4',24,31,5);b('#efffc0',17,29,4)}
 if(k==='fish'){scale(3.2);Landscape.fish(g,24,24,-1);b('#36bfe5',18,21,1);b('#97d4ec',19,19,1)}
 if(k==='restore'){scale(2);Flora.shade(g,24,31,8,2,'#bc8547');b('#277c43',23,21,2,10);for(let i=0;i<8;i++){b('#219855',24+i,22-i,2,5);b('#72c03a',24+i,20-i,2,4);b('#9bda40',16+i,17+i,2,4);b('#3ca052',16+i,20+i,2,2)}}
 if(k==='water'){scale(2);for(let i=0;i<15;i++){let r=Math.round(i<10?i*.68:Math.sqrt(40-(i-9)**2));b('#2378ae',24-r,16+i,r*2+1,2);b('#3fbdee',24-r+1,16+i,r*2-1,1)}b('#bbedff',20,24,2,4);b('#efffff',21,23,2,2)}
 if(k==='inspect'){scale(2);for(let i=0;i<7;i++){b('#393e38',25+i,25+i,4,4);b('#c27a3a',26+i,26+i,2,2)}Flora.shade(g,21,21,7,7,'#324c57');Flora.shade(g,21,21,6,6,'#799fa2');Flora.shade(g,21,21,5,5,'#bbf2fc');b('#fffffe',18,19,2,4);b('#fff',19,18,3,2)}
 if(k==='erase'){scale(2);for(let i=0;i<11;i++){b('#724d58',15+i,24-i,9,9)}
 for(let i=0;i<11;i++){b(i<5?'#eb8794':'#6696bc',16+i,25-i,7,7);b(i<5?'#ffbdad':'#bcdeed',16+i,25-i,5,6)}
 b('#644657',25,32,9);b('#ac8288',28,29,2);b('#914748',25,30,1)}
 if(k==='coins'){scale(1.7);for(const [x,y,m] of [[19,31,4],[28,34,2]])for(let i=0;i<m;i++){let v=y-i*4;Flora.shade(g,x,v,7,3,'#a65d12');Flora.shade(g,x,v-1,6,3,'#e89a15');Flora.shade(g,x,v-2,6,2,'#ffdd4f');Flora.shade(g,x,v-2,4,1,'#ffb31b');b('#fffeb5',x-5,v-3,3,1);b('#ffe673',x-3,v+1,2,2)}}
 if(k==='grove'){
  c.width=100;c.height=46;
  for(let i=0;i<50;i++){Flora.shade(g,i*2,48,12,Math.round(i*.48+5*Math.sin(i*.28)),'#bce3ae')}
  for(let i of [32,44,58,71,87,96])Flora.tree(g,i,44,20+i,.83+i%5*.11);
  Flora.tree(g,66,47,35,1.45);Flora.tree(g,85,49,514,1.41);
  Flora.flowers(g,47,44,50);Flora.flowers(g,78,45,12);
 }
}
