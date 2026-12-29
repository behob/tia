// Progressive enhancement: the first slide and heading render in HTML/CSS.
(() => {
  const element = document.querySelector('.antra-slider');
  if (!element || typeof Swiper === 'undefined') return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // Both home script bundles load this file. Fade slides overlap, so use
  // Swiper's logical range instead of measuring animated bounding boxes.
  function track(swiper, speed) {
    function sync() {
      const first = swiper.activeIndex;
      const last = first + swiper.params.slidesPerView;
      swiper.slides.forEach((slide, i) => {
        const hidden = i < first || i >= last;
        slide.inert = hidden;
        slide.setAttribute('aria-hidden', String(hidden));
      });
    }
    swiper.on('slideChange transitionEnd resize breakpoint update', sync);
    motion.addEventListener('change', () => {
      swiper.params.speed = motion.matches ? 0 : speed;
    });
    sync();
  }

  const projects = document.querySelector('.project-carousel');
  if (projects) {
    const slider = new Swiper(projects, {
      speed: motion.matches ? 0 : 400,
      spaceBetween: 24,
      slidesPerView: 1,
      breakpoints: { 767: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
    });
    track(slider, 400);
    const controls = document.querySelector('.project-controls');
    controls.hidden = false;
    controls.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const speed = event.detail ? slider.params.speed : 0;
      const positions = slider.slides.length - slider.params.slidesPerView + 1;
      const step = button.hasAttribute('data-next') ? 1 : -1;
      slider.slideTo((slider.activeIndex + step + positions) % positions, speed);
    });
  }

  const start = () => {
    window.mainSlider = new Swiper(element, {
      speed: motion.matches ? 0 : 600,
      loop: false,
      effect: 'fade',
      fadeEffect: { crossFade: true },
      grabCursor: true,
      autoplay: false,
      a11y: { enabled: true },
      pagination: { el: '.antra-swiper-pagination', clickable: true },
      navigation: { addIcons: false, nextEl: '.slider-navigation .swiper-next', prevEl: '.slider-navigation .swiper-prev' },
    });
    track(window.mainSlider, 600);
    element.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const hero = window.mainSlider;
      if (event.key === 'ArrowRight') hero.slideNext(0);
      else hero.slidePrev(0);
      // Let the browser apply the new inert range before moving focus.
      requestAnimationFrame(() => {
        if (document.activeElement === document.body || element.contains(document.activeElement))
          hero.slides[hero.activeIndex].querySelector('a')?.focus();
      });
    });
    element.closest('.slider-section')?.classList.add('slider-ready');
  };

  if (window.location.pathname === '/' && window.matchMedia('(max-width: 767px)').matches) {
    const firstImage = element.querySelector('.swiper-slide img');
    if (firstImage?.decode) {
      firstImage
        .decode()
        .catch(() => {})
        .finally(() => {
          requestAnimationFrame(() => requestAnimationFrame(start));
        });
      return;
    }
  }

  start();
})();
