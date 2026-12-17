// Run with node templates/check-palette.mjs after building the sixteen designs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=p=>fs.readFileSync(p,'utf8');
const colors=new Set();
function check(text,label){
  for(const m of text.matchAll(/#([\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/gi)){
    const hex=m[1].length<5?[...m[1]].map(x=>x+x).join(''):m[1];
    const [r,g,b]=Buffer.from(hex,'hex');
    if(r!==g||g!==b){
      const hue=(g-b)/(r-b)*60;
      assert(r>g && g>b && hue>=19 && hue<=30,label+' outside brand palette '+m[0]);
    }
    colors.add(hex.slice(0,6));
  }
  assert(!/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|hue-rotate|sepia)\(/i.test(text),label+' uses an unverified colour function');
  for(const m of text.matchAll(/(?:\b(?:color|background|fill|stroke|border-color|outline-color|stop-color):\s*|(?:fill|stroke|color|stop-color)=")([a-zA-Z]+)\b(?![-(])/g)){
    assert(['none','white','black','transparent','inherit','currentColor'].includes(m[1]),label+' named colour '+m[1]);
  }
}
// Brand rules cover the interface. Content scenes and supplied media retain colour.
function checkMedia(text,label){
  assert.doesNotMatch(text,/\b(?:grayscale|sepia|saturate|hue-rotate)\s*\(/i,label+' applies a colour filter');
  assert.doesNotMatch(text,/mix-blend-mode:\s*(?:luminosity|color|saturation)\b/i,label+' changes image colours');
}
const css=read('website/site.css');
check(css,'Shared styles');
checkMedia(css,'Shared styles');
checkMedia(read('website/showcase.js'),'Motion');
checkMedia(read('website/district.js'),'District motion');
for(const file of ['website/site.js','website/showcase.js','website/district.js','templates/review.html']){
  assert.doesNotMatch(read(file),/facebook-link|copy-social|Copy Facebook link|facebook\.hidden/i,file+' must leave the Facebook anchor alone');
}
checkMedia(read('previews/PowerBolt-Compare.html'),'Comparison');
check(read('templates/review.html'),'Comparison controls');
function checkControls(markup, name){
  assert.doesNotMatch(markup, /[\u2190-\u21ff\u2794-\u27bf]|(?:id="|href="#|@)(?:arr|ne)\b|&(?:[a-z]*arr|rsaquo|lsaquo);/i, name+' has arrow artwork');
  for (const [,content] of markup.matchAll(/<(?:a|button)\b[^>]*>([\s\S]*?)<\/(?:a|button)>/g)){
    assert(content.replace(/<!--[\s\S]*?-->/g,'').trim(),name+' has an empty control');
  }
}
checkControls(read('templates/review.html'),'Comparison');
checkControls(read('website/index.html'),'Home');
assert.doesNotMatch(css,/\.brand[^{}]*\{[^}]*?(?:shadow|mix-blend-mode)/,'Logo backing');
const variants=Object.keys(JSON.parse(read('assets-by-page.json')));
assert.equal(variants.length,16);
for(const name of variants){
  const src=read('website/'+name+'.html');
  checkControls(src,name);
  const mark=src.match(/<filter id="white-mark"[^>]*>[\s\S]*?<feColorMatrix[^>]* values="([^"]+)"/);
  assert(mark && mark[1].trim().split(/\s+/).length===20 && Number(mark[1].trim().split(/\s+/)[19])===0,name+' should preserve transparent pixels');
  assert.doesNotMatch(src,/\.brand[^{}]*\{[^}]*?(?:shadow|mix-blend-mode)/,name+' logo backing');
  checkMedia(src,name);
  const contact=src.split('id="contact"')[1].split('</section>')[0];
  assert(!src.includes('mailto:') && contact.includes('data-copy="email"') && contact.includes('<b>powerboltengineering@gmail.com</b>'),name+' needs a copy email button');
  assert.match(contact,/<a class="contact-action facebook-link" [^>]+target="_blank" rel="noopener noreferrer"[^>]*>[\s\S]*?Visit Facebook[\s\S]*?<\/a>/,name+' needs a direct Facebook link');
  assert.deepEqual(Array.from(contact.matchAll(/data-copy="([^"]+)"/g),m=>m[1]),['email'],name+' only email may use copy');
  assert.doesNotMatch(contact,/copy-social|Copy Facebook link/i);
  assert.equal((contact.match(/href="https:\/\/www\.facebook\.com\/powerboltengineer\/"/g)||[]).length,1,name+' Facebook URL');
  assert(contact.includes('href="tel:+959782405066"'),name+' phone number');
  const ui=src.replace(/<svg data-artwork="scene" [^>]*>[\s\S]*?<\/svg>/g,scene=>{
    assert.match(scene,/#(?:173c4b|4d8f91|244fa2|386f9a|234954|234964)/i,name+' missing scene colour');
    return '';
  });
  check(ui,name);
  const intro=src.split('id="profile"')[1].split('</section>')[0];
  assert.doesNotMatch(intro,/<(?:nav|a|button)\b|role="link"|class="index"/i,name+' should have a link-free introduction');
  assert.equal((intro.match(/<img\b/g)||[]).length,1,name+' needs one profile image');
  for(const phrase of ['Myanmar','multi-megawatt','solar power','battery storage','mechanical and electrical engineering'])
    assert(intro.includes(phrase),name+' missing company scope: '+phrase);
  const chart=src.split('id="organization"')[1].split('</section>')[0];
  const labels=Array.from(chart.matchAll(/<strong>([^<]*)<\/strong>/g),m=>m[1]);
  assert.deepEqual(labels,['21','Managing Director','Director','Chief Executive Officer (CEO)']);
  assert.equal((chart.match(/<li>/g)||[]).length,6);
  assert.equal((src.match(/class="leaders"/g)||[]).length,1);
  const names=Array.from(src.split('class="leaders"')[1].split('id="organization"')[0].matchAll(/<figcaption><strong>([^<]+)<\/strong>/g),m=>m[1]);
  assert.equal(names.length,3);
  for(const person of names)assert(!chart.includes(person));
}
function luminance(hex){
  const [r,g,b]=Array.from(Buffer.from(hex,'hex'),v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const value=name=>css.match(new RegExp('--'+name+':#([a-f0-9]{6})\\b'))[1];
const pairs=[
  [value('graphite'),'ffffff'],[value('muted'),'e9e9e9'],[value('bolt-ink'),'e9e9e9'],
  [value('bolt-ink'),'ffffff'],[value('bolt-light'),value('panel')],
  ['101010',value('bolt')],['171717',value('bolt')],[value('graphite'),value('bolt')],
  ['ffffff',value('depth')],['e1e1e1',value('panel')],['ffffff',value('charcoal')],
  ['cecece','303030'],['cacaca',value('panel')],['ff9855','424242'],['ffffff','3b3b3b']
];
for(const [ink,paper] of pairs){
  const a=luminance(ink),b=luminance(paper);
  const contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  assert(contrast>=4.5,ink+' on '+paper);
  console.log(ink+' on '+paper+'  '+contrast.toFixed(2));
}
console.log('Checked '+colors.size+' colour values, 16 role-only charts and 16 leadership groups.');
