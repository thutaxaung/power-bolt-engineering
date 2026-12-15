(() => {
  'use strict';
  const $ = (query, root=document) => root.querySelector(query);
  const $$ = (query, root=document) => Array.from(root.querySelectorAll(query));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width:930px)');
  const header = $('header'), menu = $('nav'), menuBtn = $('.menu-btn');
  const links = [...$$('nav a'), $('.contact-us')];
  const stops = links.map(link => $(link.hash));
  function toggle(open) {
    const active = small.matches && open;
    header.classList.toggle('open',active);
    menu.hidden = small.matches && !active;
    menuBtn.setAttribute('aria-expanded',String(active));
    menuBtn.setAttribute('aria-label',active ? 'Close menu' : 'Open menu');
  }
  menuBtn.hidden = false;
  toggle(false);
  menuBtn.addEventListener('click',e => {
    toggle(menu.hidden);
    if(!menu.hidden && !e.detail) links[0].focus();
  });
  small.addEventListener('change',()=>toggle(false));
  document.addEventListener('click',e => {
    if(small.matches && !menu.hidden && !menuBtn.contains(e.target)) toggle(false);
  });
  header.addEventListener('focusout',e=>{
    if(e.relatedTarget && !header.contains(e.relatedTarget)) toggle(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && small.matches && !menu.hidden){toggle(false);menuBtn.focus()}
  });
  let marker=-2, waiting=false;
  function renderScroll(){
    waiting=false;
    const max = document.documentElement.scrollHeight-innerHeight;
    const point=header.offsetHeight+66;
    let active=-1;
    stops.forEach((stop,i)=>{if(stop.getBoundingClientRect().top<=point)active=i});
    if(scrollY>=max-4)active=links.length-1;
    if(marker!==active){
      links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
      marker=active;
    }
    header.classList.toggle('solid',scrollY>16);
    header.style.setProperty('--progress',Math.min(1,Math.max(0,scrollY/(max||1))));
  }
  function sync(){
    if(!waiting){waiting=true;requestAnimationFrame(renderScroll)}
  }
  ['scroll','resize','pageshow','load'].forEach(name=>addEventListener(name,sync,{passive:true}));
  sync();

  // Only the email button uses the clipboard. All links use native navigation.
  const email=$('.contact-email');
  if(email){
    const status=$('.copy-feedback span');
    const field=$('.copy-feedback input');
    let currentCopy=0, clearMessage;
    function resetFeedback(){
      status.textContent='';
      field.hidden=true;
      email.classList.remove('copied');
    }
    email.addEventListener('click',async()=>{
      const request=++currentCopy;
      const value=$('b',email).textContent.trim();
      clearTimeout(clearMessage);
      resetFeedback();
      try{
        await navigator.clipboard.writeText(value);
      }catch{
        if(request!==currentCopy)return;
        field.value=value;
        field.setAttribute('aria-label','Email address');
        field.hidden=false;
        field.focus({preventScroll:true});
        field.select();
        let copied=false;
        try{copied=document.execCommand('copy')}catch{}
        if(!copied){
          status.textContent='Select and copy the email address below.';
          field.scrollIntoView({block:'nearest'});
          return;
        }
        field.hidden=true;
        email.focus({preventScroll:true});
      }
      if(request!==currentCopy)return;
      status.textContent='Email address copied.';
      email.classList.add('copied');
      clearMessage=setTimeout(resetFeedback,3600);
    });
  }

  // Content is visible without JS. Only animate small groups as they enter.
  function once(node,fn,threshold=.06) {
    if(!node || motion.matches || !('IntersectionObserver' in window)) return;
    const io=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){io.disconnect();if(!motion.matches)fn(node)}
    },{threshold});
    io.observe(node);
  }
  if('animate' in Element.prototype){
    $$('[data-rise],[data-stagger]').forEach(group=>once(group,el=>{
      const items=el.hasAttribute('data-stagger')?Array.from(el.children):[el];
      items.forEach((item,i)=>item.animate([{transform:'var(--entry,translateY(13px))',opacity:.52},{transform:'none',opacity:1}],
        {duration:490,delay:Math.min(i,4)*47,easing:'cubic-bezier(.18,.77,.25,1)',fill:'backwards'}));
    }));
    once($('.sequence'),el=>{
      $$('li',el).forEach((step,i)=>step.style.setProperty('--start',i*260+'ms'));
      el.classList.add('tracing');
    });
  }
  // Finite scenes replay on a fresh entrance. No polling or scroll capture.
  if ('IntersectionObserver' in window) {
    const screens=$$('[data-scene]'),inView=new Set();
    const show=node=>node.classList.toggle('in-frame',inView.has(node)&&!motion.matches&&!document.hidden);
    const update=()=>screens.forEach(show);
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)inView.delete(entry.target);
        else if(entry.intersectionRatio>=.08)inView.add(entry.target);
        show(entry.target);
      }
    },{threshold:[0,.08]});
    screens.forEach(node=>observer.observe(node));
    motion.addEventListener('change',update);
    document.addEventListener('visibilitychange',update);
  }

  const dialog=$('dialog');
  let returnTo;
  $$('.award-photo').forEach(photo=>photo.addEventListener('click',e=>{
    if(!dialog.showModal)return;
    e.preventDefault();
    returnTo=photo;
    const img=$('img',photo);
    $('img',dialog).src=img.src;
    $('img',dialog).alt=img.alt;
    $('#caption').textContent=$('h3',photo.parentElement).textContent+' · 2026';
    dialog.showModal();
  }));
  $('button',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>returnTo?.focus({preventScroll:true}));

  // Only the product and photographic sequences need a timer.
  const stage=$('.motion-stage'), play=$('.play');
  // Relay and Aperture only use finite viewport animations.
  if(!stage)return;
  const items=$$('.moment',stage);
  const label=stage.dataset.label;
  // Each new direction also has a different, one-time reveal below the fold.
  const highlights=items.length===0?'.milestones':$('.tour')?'.catalog>div':'.sequence li';
  $$(highlights).forEach(group=>once(group,node=>node.classList.add('entered'),.18));
  let allowed=!motion.matches, visible=!('IntersectionObserver' in window);
  let timer, index=0, turns=0;
  function advance(){
    index=(index+1)%items.length;
    stage.setAttribute('data-step',String(index));
    if($('.shift'))stage.style.setProperty('--angle',(-120 * ++turns)+'deg');
    items.forEach((item,i)=>item.classList.toggle('active',i===index));
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    const on=allowed && visible && !document.hidden && !motion.matches;
    stage.classList.toggle('playing',on);
    if(on && items.length)timer=setTimeout(advance,Number(stage.dataset.interval));
  }
  function enable(on){
    allowed=on && !motion.matches;
    stage.classList.toggle('enhanced',!motion.matches);
    play.hidden=motion.matches;
    play.setAttribute('aria-label',(allowed?'Pause ':'Play ')+label);
    $('use',play).setAttribute('href',allowed?'#pause':'#play');
    schedule();
  }
  stage.addEventListener('focusin',event=>{
    if(!play.contains(event.target))enable(false);
  });
  play.addEventListener('click',()=>enable(!allowed));
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>enable(false));
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting && entry.intersectionRatio>=.12;
      schedule();
    },{threshold:.12}).observe(stage);
  }
  enable(allowed);

})();
