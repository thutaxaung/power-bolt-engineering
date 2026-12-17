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
  if (small.addEventListener) small.addEventListener('change',()=>toggle(false));
  else small.addListener(()=>toggle(false));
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

  // Keep the finished artwork as the default. Play only when the visitor can see it.
  if ('IntersectionObserver' in window) {
    const hero = $('.district');
    const street = $('.street', hero);
    const scenes = $$('[data-scene]:not(.district),[data-rise],[data-stagger] > *');
    const targets = [street, ...scenes];
    const active = new Map();
    const revealed = new WeakSet();
    const running = new Set();
    let observer;

    function leave(node) {
      const item = node === street ? hero : node;
      const pending = active.get(node);
      if (!pending) return;
      active.delete(node);
      if (pending.cancel) pending.cancel();
      if (item.hasAttribute('data-scene')) item.classList.remove('in-frame');
      item.classList.remove('step-visible');
    }

    function enter(node, index) {
      const item = node === street ? hero : node;
      const group = item.parentElement;
      const step = group.classList.contains('sequence');
      const scene = item.hasAttribute('data-scene');
      // Text is a one-time entrance. Illustrations and process lines replay only
      // after fully leaving the viewport, so small scrolls never reset a scene.
      if (active.has(node) || (!step && !scene && revealed.has(item))) return;
      const ticket = {};
      active.set(node, ticket);
      function play() {
        if (active.get(node) !== ticket || motion.matches || document.hidden) return;
        if (scene) {
          item.classList.add('in-frame');
          return;
        }
        const delay = Math.min(index, 3) * 40;
        if (step) {
          item.style.setProperty('--start', delay + 'ms');
          item.classList.add('step-visible');
        }
        if (revealed.has(item) || item.matches(':focus-within') || !item.animate) return;
        const animation = item.animate(
          [{opacity: .72, transform: 'translateY(9px)'}, {opacity: 1, transform: 'none'}],
          {duration: 440, delay, easing: 'cubic-bezier(.22,.8,.25,1)', fill: 'backwards'}
        );
        running.add(animation);
        animation.onfinish = () => { running.delete(animation); revealed.add(item); };
        animation.oncancel = () => running.delete(animation);
      }
      // On the hosted page lazy photos may still be in transit at the first
      // intersection. Never hide content or block navigation waiting for them.
      const photos = $$('img', item).filter(img => !img.complete);
      if (!photos.length) { play(); return; }
      let remaining = photos.length;
      const timer = setTimeout(finish, 1800);
      function cleanup() {
        clearTimeout(timer);
        for (const img of photos) {
          img.removeEventListener('load', ready);
          img.removeEventListener('error', ready);
        }
      }
      function ready() { if (--remaining === 0) finish(); }
      function finish() { cleanup(); ticket.cancel = null; play(); }
      ticket.cancel = cleanup;
      for (const img of photos) {
        img.addEventListener('load', ready, {once:true});
        img.addEventListener('error', ready, {once:true});
      }
    }

    function refresh() {
      if (observer) observer.disconnect();
      observer = null;
      for (const node of active.keys()) leave(node);
      for (const animation of running) animation.cancel();
      running.clear();
      if (motion.matches || document.hidden) return;
      // A tiny intersection should not spend the entrance while scrolling past.
      observer = new IntersectionObserver((entries, source) => {
        if (observer !== source || document.hidden || motion.matches) return;
        const batches = new Map();
        for (const entry of entries) {
          const node = entry.target;
          if (!entry.isIntersecting) { leave(node); continue; }
          const threshold = node === street || node.hasAttribute('data-scene') ? .4 : .16;
          if (entry.intersectionRatio < threshold &&
              entry.intersectionRect.height < innerHeight * .55) continue;
          const group = node.parentElement;
          const index = group.hasAttribute('data-stagger') ? batches.get(group) || 0 : 0;
          batches.set(group, index + 1);
          enter(node, index);
        }
      }, {threshold:[0,.08,.16,.4,.6], rootMargin:'-' + header.offsetHeight + 'px 0px 0px'});
      targets.forEach(node => observer.observe(node));
    }
    let hidden = document.hidden;
    document.addEventListener('visibilitychange', () => {
      if (hidden === document.hidden) return;
      hidden = document.hidden;
      refresh();
    });
    addEventListener('pageshow', e => { if (e.persisted) refresh(); });
    if (motion.addEventListener) motion.addEventListener('change', refresh);
    else motion.addListener(refresh);
    refresh();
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

})();
