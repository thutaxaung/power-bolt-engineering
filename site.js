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

  // One timer per page. Manual choices take priority over the demonstration.
  const film=$('.horizon'), album=$('.album'), model=$('.model');
  const stage=film||album||$('.instrument'), play=$('.play');
  const label=film?'slides':album?'photos':'panel animation';
  const captions=album?$('.album-nav p'):$('.headlines');
  let running=!motion.matches, visible=!('IntersectionObserver' in window);
  let timer, version=0, advance, delay;
  function schedule(){
    clearTimeout(timer);
    if(running)version++;
    const on=running&&visible&&!document.hidden&&!motion.matches;
    stage.classList.toggle('playing',on);
    if(on)timer=setTimeout(advance,delay());
  }
  function enable(on){
    version++;
    running=on&&!motion.matches;
    if(!running&&stage.getAnimations){
      for(const effect of stage.getAnimations({subtree:true})){
        if(effect.playState==='running'&&effect.finish)effect.finish();
      }
    }
    play.hidden=motion.matches;
    play.setAttribute('aria-label',(running?'Pause ':'Play ')+label);
    $('use',play).setAttribute('href',running?'#pause':'#play');
    if(captions)captions.setAttribute('aria-live',running?'off':'polite');
    schedule();
  }
  function pause(){if(running)enable(false)}
  if(film||album){
    const photos=$$(film?'.views img':'.framed img');
    const slides=$$('.slide'), buttons=$$('.tracks button');
    const names=['Rooftop installation','Our field team','Completed solar array'];
    let current=0;
    delay=()=>film?6800:5200;
    stage.style.setProperty('--duration',delay()+'ms');
    function go(n,manual=false){
      if(manual)pause();
      const ticket=++version;
      const target=(n+photos.length)%photos.length, next=photos[target];
      function show(){
        if(ticket!==version)return;
        current=target;
        photos.forEach((img,i)=>{
          img.classList.toggle('selected',i===current);
          img.setAttribute('aria-hidden',String(i!==current));
          if(film){
            slides[i].classList.toggle('selected',i===current);
            slides[i].setAttribute('aria-hidden',String(i!==current));
            buttons[i].setAttribute('aria-pressed',String(i===current));
          }
        });
        if(album){
          $('.album-nav b').textContent='0'+(current+1)+' / 03';
          $('.album-nav span').textContent=names[current];
          if(!motion.matches&&album.animate)$('.sunwheel').animate(
            [{transform:'rotate(-42deg)'},{transform:'rotate(0deg)'}],
            {duration:1150,easing:'cubic-bezier(.16,.74,.24,1)'});
        }
        schedule();
      }
      if(next.dataset.src&&!next.hasAttribute('src'))next.src=next.dataset.src;
      // Keep the current photograph visible until the next one can be painted.
      if(next.decode&&(!next.complete||!next.naturalWidth))next.decode().then(show,()=>{
        if(version===ticket)schedule();
      });
      else show();
    }
    advance=()=>go(current+1);
    $(film?'.switches':'.album-controls').hidden=false;
    buttons.forEach((b,i)=>b.addEventListener('click',()=>go(i,true)));
    if(album){
      $('.prev').addEventListener('click',()=>go(current-1,true));
      $('.next').addEventListener('click',()=>go(current+1,true));
    }
    $(film?'.tracks':'.album-controls').addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const target=(current+(e.key==='ArrowRight'?1:-1)+photos.length)%photos.length;
      go(target,true);
      if(film)buttons[target].focus();
    });
  }else{
    const input=$('#spread');
    once(model,()=>{
      if(!running||!model.animate||document.hidden)return;
      for(const layer of $$('.frame,.glass',model)){
        layer.animate([{transform:'translateY(0)'},{}],{duration:1160,easing:'cubic-bezier(.18,.77,.25,1)'});
      }
      $$('.pointers',model).forEach(g=>g.animate([{opacity:0},{opacity:1}],{delay:600,duration:430,fill:'backwards'}));
    },.2);
    function separate(n,instant=false){
      input.value=n;
      model.classList.toggle('dragging',instant);
      model.style.setProperty('--gap',n*1.04);
      model.style.setProperty('--annotation',Math.max(0,(n-75)/25));
      input.setAttribute('aria-valuetext',n===0?'Assembled':n+'% separated');
    }
    $('.panel-control').hidden=false;
    input.addEventListener('pointerdown',pause);
    input.addEventListener('input',()=>{pause();separate(Number(input.value),true)});
    $('.assemble').addEventListener('click',()=>{pause();separate(0)});
    $('.explode').addEventListener('click',()=>{pause();separate(100)});
    delay=()=>Number(input.value)>50?4900:2850;
    advance=()=>{
      const gap=Number(input.value)>50?0:100;
      separate(gap);
      if(!gap&&model.animate)$('.shimmer').animate(
        [{transform:'translateX(0)'},{transform:'translateX(705px)'}],
        {duration:1140,delay:880,easing:'ease-in-out',fill:'none'});
      schedule();
    };
  }
  stage.addEventListener('focusin',event=>{
    if(!play.contains(event.target))pause();
  });
  play.addEventListener('click',()=>enable(!running));
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',()=>enable(false));
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting&&entry.intersectionRatio>=.12;
      schedule();
    },{threshold:.12}).observe(stage);
  }
  enable(running);
})();
