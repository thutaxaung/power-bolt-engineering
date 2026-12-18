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

  // Keep real links for sharing, opening in a new tab and browsing without JS.
  // Normal clicks use the same scroll padding and motion settings as native links.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });

  // Let the browser land on an incoming section link before clearing its
  // fragment. Preserve the current path, query string and history state.
  function cleanSectionURL() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target && (target === document.body || target.closest('main'))) {
      history.replaceState(history.state, '', location.href.split('#')[0]);
    }
  }
  addEventListener('pageshow', () => requestAnimationFrame(cleanSectionURL));
  addEventListener('hashchange', cleanSectionURL);

  // Cache the section boundaries when the layout changes. A scroll frame
  // only needs the scroll position and an update to the small progress bar.
  const root = document.documentElement;
  const bar = $('.read-progress', header);
  let boundaries = [], limit = 1, marker = -2, waiting = false, dirty = true;
  function paintScroll() {
    waiting = false;
    const y = window.scrollY;
    if (dirty) {
      const offset = header.offsetHeight + 66;
      boundaries = stops.map(stop => stop.getBoundingClientRect().top + y - offset);
      limit = Math.max(1, root.scrollHeight - innerHeight);
      dirty = false;
    }
    let active = -1;
    for (let i = 0; i < boundaries.length; i++) if (boundaries[i] <= y) active = i;
    if (y >= limit - 4) active = links.length - 1;
    if (marker !== active) {
      if (marker >= 0) links[marker].removeAttribute('aria-current');
      if (active >= 0) links[active].setAttribute('aria-current', 'location');
      marker = active;
    }
    header.classList.toggle('solid', y > 16);
    bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, y / limit)) + ')';
  }
  function sync() {
    if (!waiting) { waiting = true; requestAnimationFrame(paintScroll); }
  }
  function measure() { dirty = true; sync(); }
  addEventListener('scroll', sync, {passive:true});
  for (const event of ['resize','load','pageshow']) addEventListener(event, measure);
  if ('ResizeObserver' in window) {
    const layout = new ResizeObserver(measure);
    for (const node of [header, document.body, ...$$('main > section')]) layout.observe(node);
  }
  sync();

  if ('IntersectionObserver' in window) {
    const hero = $('.district'), street = $('.street'), city = $('.city');
    const targets = [street, ...$$('.street-copy,[data-scene]:not(.district),.solar-route figure,[data-rise],[data-stagger] > *')];
    const playing = new Set();
    let enter, exit;

    // Give each nearby image a decoding head start. A slow or failed image
    // must never hold its neighbours back, or restart a scene after a timeout.
    const images = new IntersectionObserver(entries => {
      for (const {isIntersecting, target:img} of entries) {
        if (!isIntersecting) continue;
        images.unobserve(img);
        if (!img.complete) img.loading = 'eager';
        if (img.decode) img.decode().catch(() => {});
      }
    }, {rootMargin:'420px 0px'});
    for (const img of $$('main img[loading="lazy"]')) images.observe(img);

    function play(node, order) {
      if (playing.has(node)) return;
      const item = node === street ? hero : node;
      const group = item.parentElement;
      const step = group.classList.contains('sequence');
      const roof = group.classList.contains('solar-route');
      const scene = item.hasAttribute('data-scene');
      if (node === street) {
        // Start just outside the visible road. Use the same distance for
        // both tyres, even when the street illustration is cropped on mobile.
        const width = city.clientWidth;
        if (width) street.style.setProperty('--travel', (108 + 800 * street.clientWidth / width).toFixed(2));
      }
      if (roof || step || group.hasAttribute('data-stagger')) {
        const i = order.get(group) || 0;
        item.style.setProperty('--start', Math.min(i, 4) * (roof ? 115 : step ? 92 : 60) + 'ms');
        order.set(group, i + 1);
      }
      if (scene) item.classList.add('in-frame');
      else if (roof) item.classList.add('roof-visible');
      else {
        item.classList.add('rise-visible');
        if (step) item.classList.add('step-visible');
      }
      if (!scene && !step && !roof && !item.classList.contains('street-copy')) {
        enter.unobserve(node);
        return;
      }
      playing.add(node);
      exit.observe(node);
    }

    function start() {
      if (enter) enter.disconnect();
      if (exit) exit.disconnect();
      playing.clear();
      if (motion.matches) {
        delete root.dataset.motion;
        for (const item of [hero, ...targets]) {
          item.classList.remove('in-frame','step-visible','rise-visible','roof-visible');
        }
        return;
      }
      // Start near the leading edge. Reset only after travelling clear of
      // the viewport. The gap keeps bouncing scroll and small reversals stable.
      exit = new IntersectionObserver((entries, observer) => {
        if (observer !== exit || motion.matches) return;
        for (const {target:node, isIntersecting} of entries) {
          if (isIntersecting || !playing.delete(node)) continue;
          observer.unobserve(node);
          const item = node === street ? hero : node;
          item.classList.remove('in-frame','step-visible','roof-visible');
          if (item.classList.contains('street-copy')) item.classList.remove('rise-visible');
        }
      }, {rootMargin:'96px 0px'});
      enter = new IntersectionObserver((entries, observer) => {
        if (observer !== enter || motion.matches) return;
        const order = new Map();
        for (const entry of entries) if (entry.isIntersecting) play(entry.target, order);
      }, {rootMargin:'-54px 0px -6px'});
      root.dataset.motion = 'ready';
      for (const node of targets) enter.observe(node);
    }
    function visibility() {
      root.toggleAttribute('data-paused', document.hidden);
    }
    document.addEventListener('visibilitychange', visibility);
    addEventListener('pageshow', visibility);
    if (motion.addEventListener) motion.addEventListener('change', start);
    else motion.addListener(start);
    visibility();
    start();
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
