// Loaded only for the homepage at mobile widths. The shared hero has its own initializer.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function carousel(element, counts, autoplay = false) {
    if (!element || element.swiper) return;
    const swiper = new Swiper(element, {
      slidesPerView: counts[0],
      spaceBetween: 24,
      rewind: counts.length > 1,
      watchOverflow: true,
      autoplay: autoplay && !reduced,
      speed: reduced ? 0 : 800,
      breakpoints: Object.fromEntries(
        counts.map((slidesPerView, index) => [[320, 767, 1024, 1199][index], { slidesPerView }]),
      ),
    });

    function sync() {
      const { left, right } = element.getBoundingClientRect();
      const hidden = Array.from(swiper.slides, (slide) => {
        const bounds = slide.getBoundingClientRect();
        return bounds.right <= left + 1 || bounds.left >= right - 1;
      });
      swiper.slides.forEach((slide, index) => {
        slide.inert = hidden[index];
        slide.setAttribute('aria-hidden', String(hidden[index]));
      });
    }
    swiper.on('slideChange transitionEnd resize observerUpdate', sync);
    if (autoplay) element.addEventListener('focusin', () => swiper.autoplay.stop());
    sync();
  }

  function previews(kind) {
    const box = document.querySelector('.' + kind + '-img');
    const image = box?.querySelector('img');
    if (!image) return;
    const caption = box.querySelector('.img-content p');
    const items = document.querySelectorAll('.' + kind + '-item');
    for (const item of items) {
      function activate() {
        if (item.classList.contains('active')) return;
        items.forEach((other) => other.classList.toggle('active', other === item));
        image.removeAttribute('srcset');
        image.src = item.dataset.img;
        if (caption && item.dataset.text) caption.textContent = item.dataset.text;
        if (!reduced)
          box.animate(
            [
              { opacity: 0, transform: 'translateY(10px) scale(.985)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 280, easing: 'ease-out' },
          );
      }
      item.addEventListener('mouseenter', activate);
      item.addEventListener('focusin', activate);
      item.addEventListener('click', activate);
    }
  }

  function gallery() {
    const rows = document.querySelectorAll('.gallary-wrap');
    const animations = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting || animations.has(target)) continue;
          const strip = target.querySelector('.gallery-scroll-wrap');
          for (const child of Array.from(strip.children)) {
            const duplicate = child.cloneNode(true);
            duplicate.setAttribute('aria-hidden', 'true');
            const link = duplicate.querySelector('a');
            link.classList.remove('venobox');
            link.tabIndex = -1;
            link.addEventListener('click', (event) => {
              event.preventDefault();
              child.querySelector('a').click();
            });
            strip.append(duplicate);
          }
          const direction = target.classList.contains('gallery-scroll-direction-ltr') ? 1 : -1;
          const animation = strip.animate(
            [{ transform: 'translateX(0)' }, { transform: 'translateX(' + (direction * 100) / 3 + 'vw)' }],
            { duration: 1000, easing: 'ease-out', fill: 'both' },
          );
          animation.pause();
          animations.set(target, animation);
          observer.unobserve(target);
        }
        update();
      },
      { rootMargin: '300px' },
    );
    function update() {
      animations.forEach((animation, row) => {
        const bounds = row.getBoundingClientRect();
        animation.currentTime =
          1000 * Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
      });
    }
    rows.forEach((row) => observer.observe(row));
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
  }

  // Only the video and gallery use VenoBox. Keep native links if it cannot load.
  function prepareLightbox() {
    const selector = '.video-popup, .img-popup, .venobox';
    const links = document.querySelectorAll(selector);
    if (!links.length) return;
    let pending;
    let loading = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) load();
      },
      { rootMargin: '1200px 0px' },
    );

    function activate(event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pending = event.currentTarget;
      load();
    }

    function load() {
      if (loading) return;
      loading = true;
      observer.disconnect();
      const script = document.createElement('script');
      script.src = '/assets/js/vendor/venobox.min.js';
      script.onload = script.onerror = () => {
        for (const link of links) {
          link.removeEventListener('click', activate);
          link.removeEventListener('focus', load);
        }
        if (typeof VenoBox !== 'undefined') {
          new VenoBox({
            selector,
            bgcolor: 'transparent',
            numeration: true,
            infinigall: true,
            spinner: 'plane',
          });
        }
        pending?.click();
      };
      document.head.append(script);
    }

    for (const link of links) {
      // Off-canvas sidebar links should only load the library on focus or activation.
      const section = link.closest('section');
      if (section) observer.observe(section);
      link.addEventListener('focus', load);
      link.addEventListener('click', activate);
    }
  }

  function start() {
    if (/firefox/i.test(navigator.userAgent)) document.body.classList.add('firefox');
    previews('feature');
    previews('team');
    if (!reduced) gallery();
    prepareLightbox();
    if (typeof Swiper === 'undefined') return;
    // Observe the section itself so content-visibility can skip its descendants until needed.
    const pending = new Map();
    function prepare(section) {
      const setup = pending.get(section);
      if (!setup) return;
      pending.delete(section);
      observer.unobserve(section);
      section.removeEventListener('focusin', onFocus);
      setup();
    }
    function onFocus(event) {
      prepare(event.currentTarget);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) prepare(entry.target);
      },
      { rootMargin: '900px 0px' },
    );
    function onApproach(selector, counts, autoplay) {
      const element = document.querySelector(selector);
      const section = element?.closest('section');
      if (!section) return;
      pending.set(section, () => carousel(element, counts, autoplay));
      section.addEventListener('focusin', onFocus);
      observer.observe(section);
    }
    onApproach('.testi-carousel', [1]);
    onApproach('.sponsor-carousel', [2, 4, 4, 6]);
    onApproach('.blog-carousel', [1, 2, 3], true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
