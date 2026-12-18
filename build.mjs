// Run with Node 18 or newer. All inputs are local. No install step.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {wave,district,trace} from './templates/objects.mjs';
import {artwork} from './templates/marks.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>fs.readFileSync(p,'utf8'),tpl=n=>read('templates/'+n+'.html');
const write=(p,s)=>fs.writeFileSync(p,s,'utf8');
const out='website/',portable='previews/';
for(const p of [out,out+'assets',portable])fs.mkdirSync(p,{recursive:true});
const css=read('site.css'),js=read('site.js'),license=read('assets/OFL.txt');
const boundary=js.indexOf('  // One timer per page.');
if(boundary<0)throw Error('Missing shared runtime boundary');
const showcase=js.slice(0,boundary)+read('templates/motion.js')+'\n})();\n';
write(out+'showcase.js',showcase);
// District shares navigation, contact and the photo viewer, with its own finite entrances.
const motionStart=js.indexOf('  // Content is visible without JS.');
const dialogStart=js.indexOf("  const dialog=$('dialog');");
if(motionStart<0 || dialogStart<=motionStart || dialogStart>=boundary)throw Error('Missing District runtime boundary');
const scrollStart=js.indexOf('  let marker='), scrollEnd=js.indexOf('  // Only the email button');
if(scrollStart<0 || scrollEnd<=scrollStart || scrollEnd>=motionStart)throw Error('Missing navigation boundary');
const districtBase=(js.slice(0,scrollStart)+js.slice(scrollEnd,motionStart)).replace("  small.addEventListener('change',()=>toggle(false));",
  "  if (small.addEventListener) small.addEventListener('change',()=>toggle(false));\n  else small.addListener(()=>toggle(false));");
const districtScript=districtBase+read('templates/district-motion.js')+js.slice(dialogStart,boundary)+'})();\n';
write(out+'district.js',districtScript);
const version = text => createHash('sha256').update(text).digest('hex').slice(0,12);
const logos={
  panels:[['jinko','JinkoSolar'],['prime','Prime']],
  inverters:[['growatt','Growatt'],['deye','Deye'],['must','MUST'],['huawei','Huawei'],['auxsol','AUXSOL'],['roman','Roman']],
  batteries:[['okaya','Okaya'],['solevo','SOLEVO']],
  clients:[['swisscontact','Swisscontact'],['unhabitat','UN-Habitat'],['drface','Dr.Face'],['medicare','Medicare'],['mam','Medical Action Myanmar'],['malteser','Malteser International']]
};
const awards=[
  ['sme','Asia Best Choice SME of the Year','Asia SME 100','The plaque recognises business excellence and growth in the region.'],
  ['enterprise','Asia Enterprise Excellence Brand of the Year','Asia SME 100','Brand recognition at the Business Excellence Summit.'],
  ['rising','Asia Rising Star Business of the Year','Regional recognition','A trophy recognising the growth of Power Bolt and the work of its team.'],
  ['visionary','ASEAN Outstanding Visionary Leader of the Year','Phnom Penh','Recognition for director Ye Htet Zaw’s leadership and innovation in engineering.']
];
// The selected homepage uses the original photographs for both the card and the full view.
const districtAwards={
  sme:{
    file:'asia-sme-plaque-2026.jpg',width:960,height:1280,
    alt:'Asia Best Choice SME of the Year 2026 plaque presented to Ye Htet Zaw'
  },
  enterprise:{
    file:'asia-enterprise-brand-2026.jpg',width:1280,height:720,poster:true,
    alt:'Asia SME 100 poster for Ye Htet Zaw, Asia Enterprise Excellence Brand of the Year 2026'
  },
  visionary:{
    file:'asean-visionary-leader-2026.jpg',width:1280,height:720,poster:true,
    alt:'ASEAN Outstanding Visionary Leader of the Year 2026 poster featuring Ye Htet Zaw'
  },
  rising:{
    file:'asean-leader-trophy-2026.jpg',width:1280,height:1280,
    alt:'ASEAN Outstanding Visionary Leader of the Year 2026 certificate and Power Bolt trophy'
  }
};
function renderAwards(theme){
  return awards.map(([id,title,series,description])=>{
    const detail=theme==='district'?districtAwards[id]??{}:{};
    const {file=id+'.webp',width=280,height=180,name=title,event=series,copy=description,alt=name+' 2026'}=detail;
    // The lightbox copies src. A local fragment identifies posters in both file and data URLs.
    const src='assets/'+file+(detail.poster?'#award-poster':'');
    return '<article><a class="award-photo" href="'+src+'" aria-label="View '+name+'"><img loading="lazy" width="'+width+'" height="'+height+'" alt="'+alt+'" src="'+src+'">@expand</a><small>'+event+' · 2026</small><h3>'+name+'</h3><p>'+copy+'</p></article>';
  }).join('\n');
}
const data={wave,district,trace,
  services:tpl('services'),company:tpl('company'),organization:tpl('organization'),
  projectIntro:'Our teams work across Myanmar on residential, commercial, industrial, NGO and institutional projects.',
  references:tpl('projects/references'),
  circuit:read('templates/projects/circuit.svg'),villa:read('templates/projects/villa.svg'),
  install:'<img src="assets/installation.webp" alt="Power Bolt installers positioning panels on a blue roof" loading="lazy" width="623" height="467">',
  lowRoof:'<img src="assets/business.webp" alt="Solar panels above a single-storey building" loading="lazy" width="336" height="189">',
  steelRoof:'<img src="assets/roof.webp" alt="Solar array raised on a steel frame" loading="lazy" width="396" height="198">',
  greenRoof:'<img src="assets/greenroof.webp" alt="Panels on both sides of a pitched green roof" loading="lazy" width="492" height="492">',
  module:read('templates/module.svg'),
  landscape:read('templates/landscape.svg'),valley:read('templates/valley.svg'),
  rays:Array.from({length:24},(_,i)=>'<path d="M-4 -79H4L2 -24H-2Z" transform="rotate('+i*15+')"/>').join('')+'<circle r="26"/>'
};
for(const [key,values] of Object.entries(logos))
  data[key]=values.map(([id,title])=>'<div><img class="'+id+'" alt="" src="assets/'+id+'.png" loading="lazy" width="114" height="58"><span>'+title+'</span></div>').join('\n');
const sectionMap={};
for(const entry of [tpl('profile'),tpl('portfolio'),tpl('strengths'),...tpl('sections').match(/<section\b[\s\S]*?<\/section>/g)])
  sectionMap[entry.match(/id="([^"]+)"/)[1]]=entry;
const variants=[
  ['horizon','#242424','figures profile solutions process projects portfolio technology about awards strengths contact'],
  ['daylight','#ffffff','figures profile about projects solutions process portfolio technology awards strengths contact'],
  ['current','#242424','figures profile portfolio technology solutions process projects about awards strengths contact'],
  ['solstice','#242424','figures profile about awards projects solutions process technology portfolio strengths contact'],
  ['orbit','#ffffff','profile portfolio technology solutions figures projects process about strengths awards contact'],
  ['fieldwork','#ff7624','figures profile projects process solutions portfolio about awards technology strengths contact'],
  ['relay','#ececec','figures profile projects process solutions portfolio technology about strengths awards contact'],
  ['aperture','#ffffff','about figures profile awards projects solutions process technology portfolio strengths contact'],
  ['shift','#303030','solutions process projects figures profile portfolio technology about strengths awards contact'],
  ['eclipse','#1e1e1e','figures awards profile projects solutions process strengths technology portfolio about contact'],
  ['scale','#ffffff','figures solutions process profile projects technology portfolio strengths awards about contact'],
  ['mosaic','#ffffff','figures about projects profile solutions process portfolio technology strengths awards contact'],
  ['surge','#ffffff','figures profile solutions projects technology portfolio process strengths about awards contact'],
  ['reserve','#202020','figures portfolio technology solutions profile process projects strengths awards about contact'],
  ['folio','#ffffff','profile projects figures about awards portfolio technology solutions process strengths contact'],
  ['district','#f4f4f4','solutions figures projects process profile about portfolio technology awards strengths contact']
];
const navNames={profile:'Overview',solutions:'Solutions',projects:'Projects',technology:'Brands',about:'Company',awards:'Awards'};
const replace=(src,fields)=>src.replace(/\{\{(\w+)\}\}/g,(_,key)=>{if(!(key in fields))throw Error(key);return fields[key]});
const inlineMap={},pages=[],files=/assets\/[\w.-]+\.(?:jpg|png|webp|woff)/g;
const manifest={};
for(const [index,[theme,color,sequence]] of variants.entries()){
  const order=sequence.split(' ');
  if(new Set(order).size!==Object.keys(sectionMap).length||order.some(id=>!sectionMap[id]))throw Error('Missing sections '+theme);
  const nav=order.filter(k=>navNames[k]).map(k=>'<a href="#'+k+'">'+navNames[k]+'</a>').join('\n');
  let hero=tpl(theme).replace(/<img src="(assets\/[^"]+)"([^>]+)fetchpriority="low"/g,'<img data-src="$1"$2fetchpriority="low"');
  const scene=tpl('projects/'+theme);
  const sections=order.map(id=>id==='projects'?sectionMap[id].replace('{{projectScene}}',()=>scene):sectionMap[id]).join('\n');
  const history=tpl(theme==='solstice'?'milestones':'history').trimEnd();
  const profileImage=theme==='orbit'||theme==='mosaic'
    ? '<img src="assets/crew.webp" alt="Power Bolt engineers outside the office" width="839" height="630" loading="lazy">'
    : '<img src="assets/products.webp" alt="SOLEVO lithium battery, solar panel and Growatt inverter" width="1005" height="670" loading="lazy">';
  const footerBrand=theme==='district'?'':'  <a class="brand" href="#home"><img src="assets/power-bolt.png" alt="Power Bolt Engineering home" width="740" height="120" loading="lazy"></a>\n';
  let html=replace(replace(tpl('shell'),{theme,color,hero,sections,nav,footerBrand}),{...data,history,profileImage,awards:renderAwards(theme)});
  if(theme==='district'){
    // Arm the first frame before paint, even on a slow connection. Leave the
    // entire page readable if scripting is blocked or the external file fails.
    const boot=`<script>
  (() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    root.dataset.motion = 'pending';
    setTimeout(() => { if (root.dataset.motion === 'pending') delete root.dataset.motion; }, 3000);
  })();
  </script>`;
    html=html.replace('<link rel="stylesheet"',boot+'\n  <link rel="stylesheet"');
    html=html.replace('<meta name="theme-color"', '<meta name="color-scheme" content="only light">\n  <meta name="theme-color"');
    html=html.replace('</defs>',()=>read('templates/award-detail.svg')+'  </defs>');
    html=html.replace(/<img src="assets\/support\.webp"[^>]*>/,'<div class="support-frame">$&</div>');
  }
  html=artwork(html);
  const extended=index>=3;
  const artDirection=(extended?read('templates/'+theme+'.css')+'\n':'')+read('templates/projects/'+theme+'.css')+'\n'+read('templates/profile.css')+'\n'+read('templates/details/'+theme+'.css');
  html=html.replace('</head>',()=>'<style>\n'+artDirection+'\n</style>\n</head>');
  html=html.replace(/@(sun|pause|play|pin|expand|close|layers|phone|house|plant|shop|medal|envelope|duplicate|facebook)\b/g,
    (_,id)=>'<svg class="ico" aria-hidden="true"><use href="#'+id+'"/></svg>');
  let site=html.replace('<img src="assets/solar-1920.webp"','<img srcset="assets/solar-1200.webp 1200w, assets/solar-1920.webp 1920w" sizes="100vw" src="assets/solar-1920.webp"');
  const runtime=theme==='district'?'district':extended?'showcase':'site';
  site=site.replace('src="site.js"',`src="${runtime}.js"`);
  if(theme==='district'){
    site=site.replace('<link rel="stylesheet"', '<link rel="preload" as="font" type="font/woff" href="assets/dm-sans.woff" crossorigin>\n  <link rel="stylesheet"');
    site=site.replace('src="district.js"', 'src="district.js?v='+version(districtScript)+'"')
             .replace('href="site.css"', 'href="site.css?v='+version(css)+'"');
  }
  const name=String.fromCharCode(65+index)+'-'+theme[0].toUpperCase()+theme.slice(1);
  write(out+theme+'.html',site);
  let embedded=html.replace('<link rel="stylesheet" href="site.css">',()=>'<style>\n'+css+'\n</style>')
    .replace('<script src="site.js" defer></script>','')
    .replace('</body>',()=>'<script>\n'+({district:districtScript,showcase,site:js})[runtime]+'\n</script>\n<!-- DM Sans license\n'+license+'\n--></body>');
  const list=[...new Set((site+css).match(files))];
  for(const f of list) {
    const mime={woff:'font/woff',jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[f.split('.').pop()];
    inlineMap[f]='data:'+mime+';base64,'+fs.readFileSync(f).toString('base64');
    fs.copyFileSync(f,out+f);
  }
  manifest[theme]=list;
  pages.push(embedded);
  write(portable+name+'.html',embedded.replace(files,f=>inlineMap[f]));
  console.log(name, list.length,'assets',Buffer.byteLength(site),'HTML bytes');
}
for(const file of ['assets/OFL.txt','site.js','site.css'])fs.copyFileSync(file,out+file);
write(out+'index.html',read(out+'district.html'));
write(out+'.nojekyll','\n');
const encode=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const choices=variants.map(([key],i)=>({letter:String.fromCharCode(65+i),name:key[0].toUpperCase()+key.slice(1)}));
const tabs=choices.map(({letter,name})=>'<button title="'+name+'" aria-label="'+letter+' '+name+'"><i>'+letter+'</i> <span>'+name+'</span></button>').join('\n');
const pairs=choices.map(({letter,name},i)=>'<option value="'+i+'"'+(name==='Reserve'?' selected':'')+'>'+letter+' · '+name+'</option>').join('');
write(portable+'PowerBolt-Compare.html',replace(tpl('review'),{tabs,pairs,pages:encode(pages),files:encode(inlineMap)}));
write('assets-by-page.json',JSON.stringify(manifest,null,2)+'\n');
