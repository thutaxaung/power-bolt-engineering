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
