/**
 * Canvas views for the current Eco state and Forecast.run results.
 * Supply the CSS width and height, then redraw after resize or showing a tab.
 * trend(canvas, s.history, ['air','bio',...]) uses absolute model years.
 * duel(canvas, result, 'risk') compares both branches on a shared scale.
 * web(canvas, s) and services(canvas, s) use current values. Graph links
 * illustrate habitat and feeding relationships, not measured energy flux.
 */
const Charts = (() => {
  'use strict';
  const colors = Object.freeze({air:'#119888',water:'#2988da',bio:'#61a334',resilience:'#8754d6',
    services:'#df8c25',pollution:'#d25944',base:'#758381',trial:'#128253'});
  const ink='#263f38', subtle='#60746e', rule='#e1eae5', font="'DM Sans',sans-serif";
  const names = {air:'Air',water:'Water',bio:'Biodiversity',resilience:'Resilience',services:'Services',
    pollution:'Pollution',risk:'Tipping risk',temperature:'Heat anomaly',carbon:'Carbon stored',
    budget:'Budget',fish:'Fish',connectivity:'Connectivity'};
  function surface(canvas) {
    const rect=canvas.getBoundingClientRect(), w=rect.width, h=rect.height;
    if (!(w>0 && h>0)) return null;
    const dpr=Math.max(1,Math.min(3,window.devicePixelRatio || 1));
    const width=Math.max(1,Math.round(w*dpr)), height=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==width) canvas.width=width;
    if(canvas.height!==height) canvas.height=height;
    const c=canvas.getContext('2d');
    c.setTransform(width/w,0,0,height/h,0,0);
    c.clearRect(0,0,w,h);
    c.lineCap=c.lineJoin='round';
    c.textBaseline='middle';
    c.setLineDash([]);
    canvas.setAttribute('role','img');
    return {c,w,h};
  }
  function label(c,text,x,y,align='center',color=subtle,size=11,weight=400) {
    c.textAlign=align;
    c.fillStyle=color;
    c.font=weight+' '+size+'px '+font;
    c.fillText(text,x,y);
  }
  function line(c,x1,y1,x2,y2,color,width=1) {
    c.beginPath();
    c.moveTo(x1,y1);
    c.lineTo(x2,y2);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke();
  }
  const unit = key => ({budget:'',fish:'',carbon:' t',temperature:'°C'}[key] ?? '%');
  const fmt = (value,places=1) => String(+Number(value).toFixed(places));
  function scale(key,lo,hi) {
    // Keep a minimum span, so tiny numerical differences do not fill the plot.
    const minimum=({temperature:1,budget:10,fish:8,carbon:100})[key] || 10;
    const range=Math.max(minimum,hi-lo), center=(hi+lo)/2;
    const rough=range/4, power=10**Math.floor(Math.log10(rough));
    const step=power*[1,2,2.5,5,10].find(n=>n*power>=rough);
    const floor=key==='temperature' ? -Infinity : 0;
    const ceiling=unit(key)==='%' ? 100 : Infinity;
    const a=Math.max(floor,Math.floor((center-.55*range)/step)*step);
    const b=Math.min(ceiling,Math.ceil((center+.55*range)/step)*step);
    const ticks=[];
    for(let i=0;a+i*step<=b+1e-7;i++) ticks.push(a+i*step);
    return ticks;
  }
  function plot(canvas,series,compare,shock) {
    const view=surface(canvas);
    if(!view) return;
    const {c,w,h}=view;
    const valid=series.filter(s=>s.data?.length && s.data.some(p=>Number.isFinite(p[s.key])));
    if(!valid.length) {
      const text=series.length?'No recorded samples':'Choose a metric to plot';
      label(c,text,w/2,h/2);
      canvas.setAttribute('aria-label',text);
      return;
    }
    const key=valid[0].key;
    let first=Infinity,last=-Infinity,lo=Infinity,hi=-Infinity;
    const summary=[];
    for(const s of valid) {
      let latest;
      for(const p of s.data) {
        if(!Number.isFinite(p[s.key])) continue;
        first=Math.min(first,p.tick);
        last=Math.max(last,p.tick);
        lo=Math.min(lo,p[s.key]);
        hi=Math.max(hi,p[s.key]);
        latest=p[s.key];
      }
      summary.push(s.name+' '+fmt(latest,2)+unit(s.key));
    }
    const ticks=compare?scale(key,lo,hi):[0,25,50,75,100];
    const shockVisible=Number.isFinite(shock)&&shock>=first&&shock<=last;
    const top=shockVisible?24:10, bottom=h-25, right=w-7;
    c.font='400 11px '+font;
    const left=9+Math.ceil(Math.max(...ticks.map(t=>c.measureText(fmt(t,3)+unit(key)).width)));
    const span=Math.max(1,last-first);
    const x=t=>left+(t-first)/span*(right-left);
    const y=v=>bottom-(v-ticks[0])/(ticks.at(-1)-ticks[0])*(bottom-top);
    for(const t of ticks) {
      line(c,left,y(t),right,y(t),rule);
      label(c,fmt(t,3)+unit(key),left-8,y(t),'right');
    }
    const count=Math.min(last-first,Math.max(1,Math.floor((right-left)/68)),6);
    const tickDates=Array.from({length:count+1},(_,i)=>first+Math.round(i*span/(count||1)));
    const digits=span<12 ? 2 : 1;
    for(const [i,t] of tickDates.entries()) {
      const align=i===0?'left':i===count?'right':'center';
      label(c,'Y'+fmt(t/24,digits),x(t),h-9,align);
    }
    if(shockVisible) {
      const sx=x(shock);
      c.setLineDash([3,3]);
      line(c,sx,top-4,sx,bottom,'#cc7749',1.25);
      c.setLineDash([]);
      label(c,'Stress test',Math.min(right-32,Math.max(left+30,sx)),8,'center','#a05229',10.5,700);
    }
    // Draw the dashed control last, so coincident lines still show both runs.
    for(const s of compare?[...valid].reverse():valid) {
      c.strokeStyle=c.fillStyle=s.color;
      c.lineWidth=s.dashed?1.8:2.2;
      c.setLineDash(s.dashed?[5,5]:[]);
      c.beginPath();
      let end;
      for(const p of s.data) {
        if(!Number.isFinite(p[s.key])) { end=null; continue; }
        const px=x(p.tick), py=y(p[s.key]);
        if(end) c.lineTo(px,py); else c.moveTo(px,py);
        end={px,py};
      }
      c.stroke(); c.setLineDash([]);
      if(end) {
        c.beginPath();
        c.arc(end.px,end.py,s.dashed?2:3,0,Math.PI*2);
        c.fill();
      }
    }
    canvas.setAttribute('aria-label',(compare?names[key]+' comparison':'Trends')+' from year '+fmt(first/24,2)+
      ' to '+fmt(last/24,2)+'. '+summary.join(', ')+'.'+(shockVisible?' Stress test in year '+fmt(shock/24,2)+'.':''));
  }
  function trend(canvas,history,keys=['air','water','bio','resilience','services','pollution']) {
    plot(canvas,keys.filter(key=>names[key]&&colors[key]).map(key=>({key,name:names[key],color:colors[key],data:history})),false);
  }
  function duel(canvas,result,key) {
    plot(canvas,[{key,name:'Baseline',color:colors.base,data:result?.base,dashed:true},
      {key,name:'Intervention',color:colors.trial,data:result?.trial}],true,result?.setup?.shock_tick);
  }
  // Small stroke icons drawn on a 24-unit grid.
  const paths={
    leaf:'M5 19C0 6 13 7 21 3C21 15 16 22 5 19ZM3 22L15 11',
    insect:'M12 9C5 -2 -2 8 6 13C0 20 9 22 12 13C15 22 24 20 18 13C26 8 19 -2 12 9ZM12 8V17M9 2L12 6L15 2',
    fish:'M2 7L7 10Q14 2 22 12Q14 22 7 14L2 17ZM16 11V12M10 8Q7 12 10 16',
    bird:'M2 16Q8 14 11 8Q15 1 19 7L22 9L19 10Q17 21 2 16ZM15 12Q11 16 7 15M16 8H16.1',
    paw:'M7 19Q3 16 10 11Q12 9 14 11Q21 16 17 19Q14 20 12 18Q10 20 7 19ZM3 8V10M9 4V6M15 4V6M21 8V10',
    frog:'M5 10C0 0 12 2 10 8H14C12 2 24 0 19 10C26 23 -2 23 5 10ZM7 7H7.2M17 7H17.2M8 14Q12 17 16 14',
    tree:'M12 2L5 11H8L3 18H21L16 11H19ZM12 18V22',
    flood:'M2 8Q5 5 9 8T16 8T22 8M2 13Q5 10 9 13T16 13T22 13M2 18Q5 15 9 18T16 18T22 18',
    food:'M12 21V5M12 18Q4 18 4 11Q12 11 12 18M12 14Q20 14 20 7Q12 7 12 14M12 9Q4 9 4 2Q12 2 12 9',
    cooling:'M2 8H13C20 8 16 0 12 4M2 12H19C24 12 22 6 19 8M2 16H12C18 16 15 23 11 20',
    flower:'M9 8C7 0 17 0 15 8C24 3 24 16 16 13C23 21 11 24 12 16C13 24 1 21 8 13C0 16 0 3 9 8ZM10 11A2 2 0 1 0 14 11A2 2 0 1 0 10 11'
  };
  const icons={};
  function icon(c,name,x,y,color,size=17) {
    c.save();
    c.translate(x-size/2,y-size/2);
    c.scale(size/24,size/24);
    c.lineWidth=2.15;
    c.strokeStyle=color;
    c.stroke(icons[name]??=new Path2D(paths[name]));
    c.restore();
  }
  function pill(c,x,y,w,h,color) {
    if(w<=0) return;
    c.fillStyle=color;
    c.beginPath();
    c.roundRect(x,y,w,h,Math.min(w,h)/2);
    c.fill();
  }
  function web(canvas,s) {
    const view=surface(canvas);
    if(!view) return;
    const {c,w,h}=view, p=s.species;
    const nodes=[
      ['Plants','leaf',s.nativeRichness,'#48892e'],['Pollinators','insect',p.pollinators,'#a46a13'],
      ['Birds','bird',p.birds,'#4570a8'],['Amphibians','frog',p.amphibians,'#00836c'],
      ['Fish','fish',s.fishCount,'#137bbb'],['Apex fauna','paw',p.apex,'#7951b0']
    ].map(([name,symbol,value,color],i)=>({name,symbol,value:Math.round(value),color,x:w*(i%3+.5)/3,y:h*(i<3?.27:.73)}));
    const half=Math.min(32,w/9);
    for(const [from,to] of [[0,1],[0,3],[0,4],[1,2],[4,2],[2,5],[4,5]]) {
      const a=nodes[from], b=nodes[to];
      line(c,a.x,a.y,b.x,b.y,'#a8beb5',1.5);
      const angle=Math.atan2(b.y-a.y,b.x-a.x);
      c.save();
      c.translate((a.x+b.x)/2,(a.y+b.y)/2);
      c.rotate(angle);
      line(c,-2,-3,1,0,'#64867a',1.5);
      line(c,-2,3,1,0,'#64867a',1.5);
      c.restore();
    }
    for(const {x,y,value,name,color,symbol} of nodes) {
      pill(c,x-half,y-15,half*2,30,'#fff');
      pill(c,x-half,y-15,half*2,30,color+'1c');
      icon(c,symbol,x-12,y,color,17);
      label(c,value,x+9,y+1,'center',ink,12,700);
      label(c,name,x,y+(y<h/2?-27:27),'center',ink,w<275?10.5:11.5,700);
    }
    canvas.setAttribute('aria-label','Illustrative food web. '+nodes.map(n=>n.name+' '+n.value).join(', ')+'.');
  }
  function services(canvas,s) {
    const view=surface(canvas);
    if(!view) return;
    const {c,w,h}=view;
    const rows=[
      ['Carbon storage','tree',s.services.carbon,'#4f953f'],
      ['Flood buffering','flood',s.services.flood,'#2988da'],
      ['Food supply','food',s.services.food,'#ce851c'],
      ['Cooling','cooling',s.services.cooling,'#119888'],
      ['Pollination','flower',s.services.pollination,'#8754d6']
    ];
    const start=w<280?114:128, width=w-start-44;
    rows.forEach(([name,symbol,value,color],i)=>{
      const y=h*(i+.5)/rows.length;
      icon(c,symbol,10,y,color,18);
      label(c,name,26,y+1,'left',ink,w<280?11:12,400);
      pill(c,start,y-4,width,8,'#eaf0ed');
      pill(c,start,y-4,width*Math.max(0,Math.min(100,value))/100,8,color);
      label(c,Math.round(value)+'%',w-1,y+1,'right',ink,12,700);
    });
    canvas.setAttribute('aria-label','Ecosystem services. '+rows.map(([name,,value])=>name+' '+Math.round(value)+'%').join(', ')+'.');
  }
  return Object.freeze({colors,trend,duel,web,services});
})();
