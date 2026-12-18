// Compiled once for each build. Only the resulting SVG travels to the browser.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const round=n=>Math.round(n*10)/10;
const point=(u,v)=>[round(373+32*(u-v)),round(118+17*(u+v)-72*Math.sin((u-v)*.4+.3)+7*Math.cos((u+v)*.72))];
const polygon=points=>'M'+points.join(' ')+'Z';
const gradient=(id,a,b)=>'<linearGradient id="'+id+'" x2="0.35" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
function tile(u,v){
  const a=u+.045,b=v+.045,c=u+.955,d=v+.955;
  const p=point(a,b),q=point(c,b),r=point(c,d),s=point(a,d);
  const edge=([x,y])=>[x,y+7];
  // Interpolate on the actual edges, so the conductors follow the panel tilt.
  const between=(p,q,t)=>p.map((x,i)=>round(x*(1-t)+q[i]*t));
  const bars=repeat(4,i=>'M'+between(p,q,(i+1)/5)+'L'+between(s,r,(i+1)/5))+'M'+between(p,s,.5)+'L'+between(q,r,.5);
  const hot=v===[7,7,6,6,5,5,4,4,5,5,6][u];
  const shade=hot?'sunlit':'carbon'+Math.round(2+2*Math.cos((u-v)*.4+.3));
  return '<path fill="'+(hot?'#b34400':'#5c5c5c')+'" d="'+polygon([s,r,q,edge(q),edge(r),edge(s)])+'"/>'+
    '<path fill="'+(hot?'#d8550a':'#aaaaaa')+'" d="'+polygon([r,q,edge(q),edge(r)])+'"/>'+
    '<path fill="url(#'+shade+')" d="'+polygon([p,q,r,s])+'"/>'+
    '<path d="'+bars+'" stroke="#fff" stroke-opacity=".29" stroke-width=".65" fill="none"/>';
}
const tones=[['#909090','#636363'],['#696969','#494949'],['#4c4c4c','#303030'],['#333333','#171717'],['#1f1f1f','#111111']];
export const wave='<svg viewBox="0 0 746 600" aria-hidden="true" class="cell-wave"><defs>'+
  tones.map(([a,b],i)=>gradient('carbon'+i,a,b)).join('')+gradient('sunlit','#ff9855','#ff6812')+
  '<radialGradient id="ground"><stop stop-color="#161616" stop-opacity=".23"/><stop offset="1" stop-color="#686868" stop-opacity="0"/></radialGradient></defs>'+
  '<ellipse cx="394" cy="501" rx="344" ry="74" fill="url(#ground)"/>'+
  repeat(11,u=>'<g style="--lag:'+u*82+'ms">'+repeat(11,v=>tile(u,v))+'</g>')+'</svg>';

// Stylised alternating current, with a denser pulse in the middle.
const pulse=repeat(361,i=>{
  const x=i*4,amp=6+35*Math.exp(-(((x-830)/130)**2))+12*Math.exp(-(((x-360)/114)**2));
  return (i?'L':'M')+x+','+round(59-amp*Math.sin(x*Math.PI/60));
});
export const trace='<svg class="power-trace" aria-hidden="true" viewBox="0 0 1440 110" preserveAspectRatio="none">'+
  '<defs><path id="frequency" pathLength="1" d="'+pulse+'"/></defs>'+
  '<path stroke="#ffffff" stroke-opacity=".21" d="'+repeat(121,i=>'M'+i*12+' 104v-'+(i%10===0?10:4))+'"/>'+
  '<g fill="none" stroke-width="2"><use href="#frequency" stroke="#ffffff" opacity=".2"/><use class="live" href="#frequency" stroke="#ff7624"/></g></svg>';

// District is a streetscape illustration, not a scale drawing of a project.
const use=(id,x,y)=>'<use href="#'+id+'" x="'+x+'" y="'+y+'"/>';
const box=(x,y,w,h,fill,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
function skyline(count,step,base,scale){
  return repeat(count,i=>{
    const h=Math.round((Math.sin(i*6.89)+1.5)*scale+26+Math.cos(i*1.8)*24);
    const x=step*i-5,w=step-(i%6)*2;
    return '<g transform="translate('+x+' '+(base-h)+')">'+box(0,0,w,h,'currentColor')+
      box(7,-8,w/2,9,'currentColor')+box(10,-22,2,20,'currentColor')+
      '<path d="'+repeat(Math.floor(h/10),j=>'M6 '+(6+j*10)+'h'+(w-13))+'" stroke="#fff" opacity=".48" stroke-width="3" stroke-dasharray="5 4"/></g>';
  });
}
const solarRack=(x,y,cols)=>'<g transform="translate('+x+' '+y+') skewX(-25)">'+
  repeat(cols,i=>use('pv-grid',i*36,0))+'</g>';
// Bake one glass layer for the whole block, under the trees and streetlights.
// This avoids animating each instance of an SVG <use> independently.
const panes=[];
const shutters=(x,y,n,step,dx,dy)=>repeat(n,i=>{
  panes.push(use('lit-pane',dx+x+i*step,dy+y));
  return use('shop-window',x+i*step,y);
});
const house=(x,y)=>'<g transform="translate('+x+' '+y+')">'+
  box(0,0,168,100,'#fcfcfc')+box(127,0,41,100,'#c6c6c6')+
  '<path d="M-10 2l32-45h125l31 45Z" fill="#ff7624"/><path d="M119 2l28-45 31 45Z" fill="#c45110"/>'+
  solarRack(23,-39,3)+box(-8,2,184,5,'#3a3a3a')+shutters(10,20,3,39,x,y)+
  box(8,60,47,40,'#333333')+box(15,62,32,38,'#666666')+shutters(68,61,1,42,x,y)+box(135,38,22,62,'#727272')+
  box(0,46,126,6,'#d9d9d9')+box(0,46,126,2,'#777777')+'</g>';
const office=(x,h,cols)=>'<g transform="translate('+x+' '+(310-h)+')">'+
  box(0,0,183,h,'#ececec')+box(149,0,34,h,'#aeaeae')+box(8,-24,42,24,'#d0d0d0')+
  solarRack(66,-39,3)+box(-5,0,193,6,'#292929')+box(0,8,6,h-8,'#ff7624')+
  repeat(cols,i=>shutters(13,17+i*37,4,34,x,310-h)+box(151,17+i*37,25,22,'#656565'))+
  box(35,h-39,80,39,'#383838')+box(74,h-39,3,39,'#fff')+box(22,h-44,106,6,'#ff7624')+'</g>';
const factory='<g transform="translate(913 222)">'+box(0,0,405,88,'#e7e7e7')+
  repeat(3,i=>'<g transform="translate('+135*i+' 0)"><path d="M0 0l135-52V0Z" fill="#777777"/><path d="M28-5l100-37v37Z" fill="#f4f4f4"/>'+
      solarRack(25,-37,3)+box(0,0,135,7,'#ff7624')+shutters(18,17,3,34,913+135*i,222)+box(22,46,82,42,'#595959')+'<path d="M25 52h76m-76 7h76m-76 7h76m-76 7h76m-76 7h76" stroke="#ababab"/></g>')+'</g>';
// Dimensions below are local to the van. The cab starts at x=84.
// Fixed lengths keep the lettering on the cargo panel even during a font swap.
const wheel=x=>'<g transform="translate('+x+' 44)">'+
  '<circle r="11" fill="#202020"/><circle r="6.5" fill="#e6e6e6"/>'+
  '<g class="van-rim"><circle r="4.5" fill="none" stroke="#555" stroke-width="1.8" stroke-dasharray="2.35 2.36"/></g>'+
  '<circle r="2.25" fill="#3a3a3a"/></g>';
const truck=`<svg class="service-van" viewBox="728 270 180 84" aria-hidden="true"><g transform="translate(742.6 280.1) scale(1.18)">
  <ellipse cx="63" cy="54" rx="72" ry="4.5" fill="#141414" opacity=".44"/>
  <path d="M0 40V5Q0 0 5 0H86Q94 0 99 7L114 25L124 29Q127 30 127 34V45H0Z" fill="#fff" stroke="#303030" stroke-width="2"/>
  <path d="M1 40V5Q1 1 5 1H37L21 40Z" fill="#ff7624"/>
  <path d="M18 6H28L19 18H27L8 36L15 23H8Z" fill="#fff"/>
  <g class="van-name" fill="#212121" text-anchor="middle" style="font:900 12px DM,Arial,sans-serif;letter-spacing:0">
    <text x="58" y="19" textLength="42" lengthAdjust="spacingAndGlyphs">POWER</text>
    <text x="58" y="30" textLength="32" lengthAdjust="spacingAndGlyphs">BOLT</text>
  </g>
  <path d="M84 3V39H89M112 26V33" fill="none" stroke="#bcbcbc" stroke-width="1"/>
  <path d="M87 5H94L110 25H87Z" fill="#343434"/>
  <path d="M93 5H94L110 25H100L87 9V5Z" fill="#515151"/>
  <path d="M0 42H128" stroke="#292929" stroke-width="5"/>
  <path d="M3 26V34" stroke="#b74400" stroke-width="3"/>
  ${box(88,28,7,2,'#353535',1)}${box(118,32,8,4,'#ff7624',1)}
  ${wheel(23)}${wheel(103)}
</g></svg>`;
export const district='<div class="city" aria-hidden="true">'+
  '<svg class="morning" viewBox="657 18 320 320"><circle cx="817" cy="178" r="132" fill="#ff7624"/><circle cx="817" cy="178" r="151" stroke="#ff7624" opacity=".33" fill="none"/></svg>'+
  '<svg class="city-art" viewBox="0 0 1600 382" aria-hidden="true"><defs><clipPath id="street-block"><rect width="1600" height="382"/></clipPath>'+
  '<g id="pv-grid">'+box(0,0,35,36,'#353535')+'<path d="M0 12h35M0 24h35M12 0v36M23 0v36" stroke="#cfcfcf" stroke-width=".75"/><path d="M0 0h35L0 30Z" fill="#fff" opacity=".12"/></g>'+
  '<g id="shop-window">'+box(0,0,28,22,'#474747')+'<path d="M14 0v22M0 7h28" stroke="#474747"/></g>'+
  '<g id="lit-pane"><path d="M2 2h24v18H2Z" fill="#ff9855"/><path d="M14 0v22M0 7h28" stroke="#474747"/></g>'+
  '<g id="district-tree"><ellipse cy="-46" rx="17" ry="31" fill="#777"/><ellipse cy="-59" cx="-3" rx="14" ry="22" fill="#949494"/><path d="M0 0v-65m0 29l-9-12m9 2l9-9" stroke="#353535" stroke-width="2.5" fill="none"/></g>'+
  '<g id="streetlight"><path d="M0 0v-87q0-12 13-12h15" stroke="#414141" stroke-width="3" fill="none"/>'+box(18,-102,18,5,'#272727',2)+'</g></defs>'+
  '<g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M566 117h195m-111 10h33m210-44h180m-124-10h34"/></g>'+
  '<g id="neighbourhood" clip-path="url(#street-block)"><g color="#e6e6e6">'+skyline(33,51,300,80)+'</g><g color="#d1d1d1">'+skyline(25,68,310,59)+'</g>'+
  '<path d="M695 90l7 7 8-6m-53-19l7 5 5-7m353 36l6 7 9-7" stroke="#595959" fill="none" stroke-width="2"/>'+
  office(-37,173,3)+house(166,210)+office(365,246,5)+house(566,210)+house(736,210)+factory+office(1324,208,4)+house(1515,210)+
  '<g class="window-glow">'+panes.join('')+'</g>'+
  [10,137,165,320,357,554,583,712,742,871,904,1180,1315,1348,1490,1514,1582].map(x=>use('district-tree',x,314)).join('')+
  [112,479,764,1108,1470].map(x=>use('streetlight',x,314)).join('')+
  box(0,310,1600,10,'#aaaaaa')+box(0,320,1600,62,'#383838')+
  '<path d="M0 352H1600" stroke="#fff" stroke-dasharray="45 23" stroke-width="2" opacity=".6"/></g>'+
  '<g class="outer-blocks"><use href="#neighbourhood" x="-1600"/><use href="#neighbourhood" x="1600"/></g></svg>'+truck+'</div>';
