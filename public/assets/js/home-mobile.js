// Loaded only for the homepage at mobile widths. The shared hero has its own initializer.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function carousel(selector, counts, autoplay = false) {
    const element = document.querySelector(selector);
    if (!element || element.swiper) return;
    const swiper = new Swiper(element, {
      slidesPerView: counts[0],
      spaceBetween: 24,
      loop: counts.length > 1,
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

  function start() {
    if (/firefox/i.test(navigator.userAgent)) document.body.classList.add('firefox');
    previews('feature');
    previews('team');
    if (!reduced) gallery();
    if (typeof VenoBox !== 'undefined')
      new VenoBox({
        selector: '.video-popup, .img-popup, .venobox',
        bgcolor: 'transparent',
        numeration: true,
        infinigall: true,
        spinner: 'plane',
      });
    if (typeof Swiper === 'undefined') return;
    // Give the browser a paint opportunity between layout-heavy Swiper initializations.
    const tasks = [
      () => carousel('.project-carousel', [1, 2, 3]),
      () => carousel('.testi-carousel', [1]),
      () => carousel('.sponsor-carousel', [2, 4, 4, 6]),
      () => carousel('.blog-carousel', [1, 2, 3], true),
    ];
    function next() {
      tasks.shift()();
      if (tasks.length) requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
