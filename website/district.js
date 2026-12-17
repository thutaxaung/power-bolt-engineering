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

  // District has no carousel. Each visible item gets at most one entrance.
  // Keep everything readable when motion or viewport observation is unavailable.
  if (!motion.matches && 'IntersectionObserver' in window) {
    const running = new Set();
    const hero = $('.district');
    if (!location.hash || location.hash === '#home') hero.classList.add('in-frame');

    const observer = new IntersectionObserver(entries => {
      const batches = new Map();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const item = entry.target;
        observer.unobserve(item);
        if (motion.matches || document.hidden || item.matches(':focus-within') ||
            entry.boundingClientRect.bottom <= header.offsetHeight) continue;
        if (item.hasAttribute('data-scene')) {
          item.classList.add('in-frame');
          continue;
        }
        // Stagger neighbours seen together, without making a later row wait.
        const group = item.parentElement;
        const count = group.hasAttribute('data-stagger') ? batches.get(group) || 0 : 0;
        batches.set(group, count + 1);
        const delay = Math.min(count, 3) * 40;
        if (group.classList.contains('sequence')) {
          item.style.setProperty('--start', delay + 'ms');
          item.classList.add('step-visible');
        }
        if (!item.animate) continue;
        const animation = item.animate(
          [{opacity: .72, transform: 'translateY(9px)'}, {opacity: 1, transform: 'none'}],
          {duration: 440, delay, easing: 'cubic-bezier(.22,.8,.25,1)', fill: 'backwards'}
        );
        running.add(animation);
        animation.onfinish = animation.oncancel = () => running.delete(animation);
      }
    });
    $$('[data-scene]:not(.district),[data-rise],[data-stagger] > *').forEach(item => observer.observe(item));
    motion.addEventListener('change', () => {
      observer.disconnect();
      running.forEach(animation => animation.cancel());
      $$('.in-frame,.step-visible').forEach(item => item.classList.remove('in-frame','step-visible'));
    }, {once:true});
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
