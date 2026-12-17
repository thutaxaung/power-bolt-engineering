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
