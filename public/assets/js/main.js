(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (navigator.userAgent.includes('Firefox')) document.body.classList.add('firefox');
  if (typeof VenoBox !== 'undefined')
    new VenoBox({
      selector: '.video-popup, .img-popup, .venobox',
      bgcolor: 'transparent',
      numeration: true,
      infinigall: true,
      spinner: 'plane',
    });
  for (const element of document.querySelectorAll('[data-background]:not([style*="--bg-desktop"])')) {
    const url = (innerWidth <= 767 && element.dataset.backgroundMobile) || element.dataset.background;
    if (url) element.style.backgroundImage = 'url(' + url + ')';
  }
  if (!reducedMotion && matchMedia('(pointer: fine)').matches) {
    const cursor = document.createElement('div');
    const view = document.createElement('div');
    cursor.className = 'mt-cursor';
    view.className = 'mt-cursor-view';
    document.body.append(cursor, view);
    let x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      frame = 0,
      mouseX = 0,
      mouseY = 0;
    function animate() {
      x += (mouseX - x) * 0.35;
      y += (mouseY - y) * 0.35;
      vx += (mouseX - vx) * 0.18;
      vy += (mouseY - vy) * 0.18;
      cursor.style.setProperty('--tl-cx', x + 'px');
      cursor.style.setProperty('--tl-cy', y + 'px');
      view.style.setProperty('--tl-vx', vx + 'px');
      view.style.setProperty('--tl-vy', vy + 'px');
      frame = Math.abs(vx - mouseX) + Math.abs(vy - mouseY) > 0.1 ? requestAnimationFrame(animate) : 0;
    }
    window.addEventListener('mousemove', (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!frame) frame = requestAnimationFrame(animate);
    });
    document.addEventListener('mouseover', (event) => {
      const preview = !!event.target.closest('.antra-hover-view');
      view.classList.toggle('active', preview);
      cursor.style.opacity = preview ? '0' : '1';
      const large = !!event.target.closest('.cursor-effect');
      cursor.classList.toggle('cursor-lg', large);
      cursor.classList.toggle('cursor-blend', large);
    });
  }
  if (typeof gsap === 'undefined') return;
  function featureHoverGSAP(options) {
    const settings = Object.assign(
      {
        container: '.feature-img',
        image: '.feature-img img',
        text: null,
        trigger: '.feature-item',
      },
      options,
    );

    const activeClass = 'active';
    const fadeSpeed = 0.28;

    const imgEl = document.querySelector(settings.image);
    const textEl = settings.text ? document.querySelector(settings.text) : null;
    const box = document.querySelector(settings.container);

    let lastItem = null;
    let interactionMode = null;

    const triggerItems = document.querySelectorAll(settings.trigger);

    function activate(item) {
      if (!item || item === lastItem) return;
      lastItem = item;

      const newImg = item.dataset.img;
      const newText = item.dataset.text;

      triggerItems.forEach((el) => el.classList.remove(activeClass));
      item.classList.add(activeClass);

      if (reducedMotion) {
        if (newImg && imgEl) {
          imgEl.src = newImg;
          imgEl.removeAttribute('srcset');
        }
        if (textEl && newText) textEl.textContent = newText;
        return;
      }
      gsap.killTweensOf([box, imgEl, textEl]);

      gsap.to(box, {
        opacity: 0,
        y: -8,
        scale: 0.985,
        duration: fadeSpeed,
        ease: 'power1.out',
        onComplete: () => {
          if (newImg) {
            imgEl.src = newImg;
            imgEl.removeAttribute('srcset');
          }
          gsap.fromTo(
            box,
            { opacity: 0, y: 10, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: fadeSpeed,
              ease: 'power1.out',
            },
          );

          if (textEl && newText) {
            textEl.textContent = newText;
            gsap.fromTo(textEl, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: fadeSpeed, ease: 'power1.out' });
          }
        },
      });
    }

    triggerItems.forEach((item) => {
      // Check if item should use click mode via data attribute
      const useClickMode = item.dataset.mode === 'click';

      // HOVER MODE (default behavior)
      if (!useClickMode) {
        item.addEventListener('mouseenter', () => {
          if (interactionMode === 'click') return;
          interactionMode = 'hover';
          activate(item);
        });
      }

      // CLICK MODE
      item.addEventListener('click', (e) => {
        // Only prevent default if it's a link and we're in click mode
        if (useClickMode) {
          e.preventDefault();
          interactionMode = 'click';
          activate(item);
        } else {
          // For non-click mode items, let the link work normally
          // but still activate the item if needed
          if (interactionMode !== 'hover') {
            activate(item);
          }
        }
      });
    });
  }

  featureHoverGSAP({
    container: '.feature-img',
    image: '.feature-img img',
    text: '.feature-img .img-content p',
    trigger: '.feature-item',
  });

  featureHoverGSAP({
    container: '.team-img',
    image: '.team-img img',
    trigger: '.team-item',
  });

  featureHoverGSAP({
    container: '.award-img',
    image: '.award-img img',
    trigger: '.award-item',
  });

  featureHoverGSAP({
    container: '.service-img-7',
    image: '.service-img-7 img',
    trigger: '.service-item-7',
  });

  function gallaryScroll() {
    gsap.config({
      force3D: true,
    });
    document.querySelectorAll('.gallary-wrap').forEach((section) => {
      const images = section.querySelector('.gallery-scroll-wrap');
      if (!images) return;
      let scrollDistance = -innerWidth / 3;
      for (const child of [...images.children]) {
        const copy = child.cloneNode(true);
        copy.inert = true;
        copy.setAttribute('aria-hidden', 'true');
        images.append(copy);
      }
      if (section.classList.contains('gallery-scroll-direction-ltr')) {
        scrollDistance = scrollDistance * -1;
      }

      gsap.to(images, {
        x: scrollDistance,
        ease: 'sine.out',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.5,
          markers: false,
          anticipatePin: 1,
        },
      });
    });
  }
  if (!reducedMotion) gallaryScroll();
  if (reducedMotion) return;
  // hover reveal start
  const hoverItems = document.querySelectorAll('.service-hover-reveal-item');

  const OFFSET_X = 120;
  const OFFSET_Y = 0;

  hoverItems.forEach((item) => {
    const img = item.querySelector('.hover-img');
    if (!img) return;

    let tl = gsap.timeline({ paused: true });

    item.addEventListener('mouseenter', () => {
      const rect = item.getBoundingClientRect();
      const x = rect.width + OFFSET_X;
      const y = rect.height / 2 + OFFSET_Y;

      gsap.set(img, { x, y });

      tl.clear()
        .to(img, {
          opacity: 1,
          scale: 1,
          duration: 0.6,
          ease: 'power3.out',
        })
        .from(
          img,
          {
            x: x + 40,
            duration: 0.6,
            ease: 'power3.out',
          },
          0,
        );

      tl.play();
    });

    item.addEventListener('mouseleave', () => {
      gsap.to(img, {
        opacity: 0,
        scale: 0.95,
        x: '+=20',
        duration: 0.4,
        ease: 'power2.inOut',
      });
    });
  });
  // hover reveal end

  // Hover Effect Project
  function activateOnHover(selector, activeClass = 'active') {
    const elements = document.querySelectorAll(selector);
    let lastActiveElement = null;
    elements.forEach((element) => {
      element.addEventListener('mouseenter', () => {
        elements.forEach((el) => el.classList.remove(activeClass));
        element.classList.add(activeClass);
        lastActiveElement = element;
      });
    });
    if (lastActiveElement) {
      lastActiveElement.classList.add(activeClass);
    }
  }
  // Card Hover
  activateOnHover('.project-accordian .project-card', 'active');

  // Project Home 9

  const trigger = document.querySelector('.project-wrap-9');

  if (trigger) {
    const items = trigger.querySelectorAll('.project-item-3');

    items[0].classList.add('active');

    items.forEach((item) => {
      item.addEventListener('mouseenter', function () {
        items.forEach((el) => el.classList.remove('active'));
        this.classList.add('active');
      });
    });
  }

  //Running Animated Text
  const scrollers = document.querySelectorAll('.scroller');

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addAnimation();
  }

  function addAnimation() {
    scrollers.forEach((scroller) => {
      scroller.setAttribute('data-animated', true);

      const scrollerInner = scroller.querySelector('.scroller__inner');
      const scrollerContent = Array.from(scrollerInner.children);

      scrollerContent.forEach((item) => {
        const duplicatedItem = item.cloneNode(true);
        duplicatedItem.setAttribute('aria-hidden', true);
        scrollerInner.appendChild(duplicatedItem);
      });
    });
  }

  // BG Image Animation
  (function () {
    const parallaxArea = document.querySelector('.parallax-area');
    const parallaxImg = document.querySelector('.bg-img-parallax');

    // stop silently if elements don't exist
    if (!parallaxArea || !parallaxImg) return;

    gsap.to(parallaxImg, {
      yPercent: -20,
      ease: 'none',
      scrollTrigger: {
        trigger: parallaxArea,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
  })();

  gsap.registerPlugin(ScrollTrigger);

  // Home 2 project stack: `pin` + scrub on small viewports causes layout overflow (horizontal scroll)
  const mmHome2Projects = gsap.matchMedia();
  mmHome2Projects.add('(min-width: 992px)', () => {
    gsap.utils.toArray('.project-item-wrap-2 .project-item-2').forEach((element, index, array) => {
      if (index === array.length - 1) return;

      const delay = parseFloat(element.getAttribute('data-ani-delay')) || 0;
      gsap.to(element, {
        scale: 0.6,
        opacity: 0,
        duration: 2,
        delay: delay,
        scrollTrigger: {
          trigger: element,
          start: 'top 15%',
          end: 'bottom 15%',
          scrub: 2,
          pin: true,
          pinSpacing: false,
          markers: false,
        },
      });
    });
  });

  //

  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  mm.add('(min-width: 1024px)', () => {
    const scrollArea = document.querySelector('.scroll-area');
    const scrollImg = document.querySelector('.scroll-img');

    // ✅ Run only if elements exist
    if (!scrollArea || !scrollImg) return;

    gsap.to(scrollImg, {
      x: -400,
      ease: 'none',
      scrollTrigger: {
        trigger: scrollArea,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 2.5,
        invalidateOnRefresh: true,
      },
    });

    // cleanup
    return () => {
      ScrollTrigger.getAll().forEach((st) => st.kill());
      gsap.set(scrollImg, { x: 0 });
    };
  });

  // Sticky Element

  gsap.registerPlugin(ScrollTrigger);
  const localMM = gsap.matchMedia();

  localMM.add('(min-width: 1024px)', () => {
    const pinInner = document.querySelector('.pin-inner');
    const pinBox = document.querySelector('.pin-box');
    const scrollContent = document.querySelector('.scroll-content');

    if (!pinInner || !pinBox || !scrollContent) return;

    const trigger = ScrollTrigger.create({
      trigger: pinInner,
      start: '-150px top',
      endTrigger: scrollContent,
      end: 'bottom bottom',
      pin: pinBox,
    });

    return () => trigger.kill();
  });

  const simplifyMobileHomeMotion =
    window.location.pathname === '/' && (reducedMotion || window.matchMedia('(max-width: 767px)').matches);

  if (simplifyMobileHomeMotion) {
    gsap.set('.reveal, .img-reveal, [data-text-animation], .fade-top, .slide-anim, .text-animation-effect', {
      autoAlpha: 1,
      clearProps: 'transform',
    });
    const overlays = document.querySelectorAll('.img-reveal .img-overlay');
    const scaleTargets = document.querySelectorAll('.scale, .scale img');
    if (overlays.length) gsap.set(overlays, { width: 0 });
    if (scaleTargets.length) gsap.set(scaleTargets, { scale: 1 });
  }

  // Image Reveal

  gsap.registerPlugin(ScrollTrigger);

  let revealContainers = simplifyMobileHomeMotion ? [] : document.querySelectorAll('.reveal');

  revealContainers.forEach((container) => {
    let image = container.querySelector('img');
    let tl = gsap.timeline({
      scrollTrigger: {
        trigger: container,
        toggleActions: 'restart none none reset',
      },
    });

    tl.set(container, { autoAlpha: 1 });
    tl.from(container, 1.5, {
      xPercent: -100,
      ease: Power2.out,
    });
    tl.from(image, 1.5, {
      xPercent: 100,
      scale: 1.3,
      delay: -1.5,
      ease: Power2.out,
    });
  });

  const images = simplifyMobileHomeMotion ? [] : document.querySelectorAll('.img-reveal');

  const removeOverlay = (overlay) => {
    let tl = gsap.timeline();

    tl.to(overlay, {
      duration: 1.4,
      ease: 'Power2.easeInOut',
      width: '0%',
    });

    return tl;
  };

  const scaleInImage = (image) => {
    let tl = gsap.timeline();

    tl.from(image, {
      duration: 1.4,
      scale: 1.4,
      ease: 'Power2.easeInOut',
    });

    return tl;
  };

  images.forEach((image) => {
    gsap.set(image, {
      visibility: 'visible',
    });

    const overlay = image.querySelector('.img-overlay');
    const img = image.querySelector('img');

    const masterTL = gsap.timeline({ paused: true });
    masterTL.add(removeOverlay(overlay)).add(scaleInImage(img), '-=1.4');

    let options = {
      threshold: 0,
    };

    const io = new IntersectionObserver((entries, options) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          masterTL.play();
        } else {
          masterTL.progress(0).pause();
        }
      });
    }, options);

    io.observe(image);
  });

  // Prepare lower sections early enough for their existing scroll triggers.
  const deferSections = /^\/(?:spaces\/|about\/?$)/.test(location.pathname) && 'IntersectionObserver' in window;
  function prepareAnimations(elements, setup) {
    if (!deferSections) return elements.forEach(setup);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          setup(target);
        }
      },
      { rootMargin: '900px 0px' },
    );
    elements.forEach((element) => observer.observe(element));
  }

  const textAnimations = simplifyMobileHomeMotion ? [] : document.querySelectorAll('[data-text-animation]');
  const splitOptions = { types: 'lines,words, chars', className: 'line' };
  if (!deferSections && textAnimations.length) new SplitType('[data-text-animation]', splitOptions);
  function createScrollTrigger(triggerElement, timeline) {
    // Play tl when scrolled into view (60% from top of screen)
    ScrollTrigger.create({
      trigger: triggerElement,
      start: 'top 80%',
      onEnter: () => timeline.play(),
      toggleClass: { targets: triggerElement, className: 'active' },
    });
  }

  prepareAnimations(textAnimations, (animation) => {
    if (deferSections) new SplitType(animation, splitOptions);
    let type = 'slide-up',
      duration = 0.75,
      offset = 80,
      stagger = 0.6,
      delay = 0,
      scroll = 1,
      split = 'line',
      ease = 'power2.out';
    // Set attribute
    if (animation.getAttribute('data-stagger')) {
      stagger = animation.getAttribute('data-stagger');
    }
    if (animation.getAttribute('data-duration')) {
      duration = animation.getAttribute('data-duration');
    }
    if (animation.getAttribute('data-text-animation')) {
      type = animation.getAttribute('data-text-animation');
    }
    if (animation.getAttribute('data-delay')) {
      delay = animation.getAttribute('data-delay');
    }
    if (animation.getAttribute('data-ease')) {
      ease = animation.getAttribute('data-ease');
    }
    if (animation.getAttribute('data-scroll')) {
      scroll = animation.getAttribute('data-scroll');
    }
    if (animation.getAttribute('data-offset')) {
      offset = animation.getAttribute('data-offset');
    }
    if (animation.getAttribute('data-split')) {
      split = animation.getAttribute('data-split');
    }
    if (scroll == 1) {
      if (type == 'slide-up') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          yPercent: offset,
          duration,
          ease,
          opacity: 0,
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'slide-down') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          yPercent: -offset,
          duration,
          ease,
          opacity: 0,
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'rotate-in') {
        let tl = gsap.timeline({ paused: true });
        tl.set(animation.querySelectorAll(`.${split}`), {
          transformPerspective: 400,
        });
        tl.from(animation.querySelectorAll(`.${split}`), {
          rotationX: -offset,
          duration,
          ease,
          force3D: true,
          opacity: 0,
          transformOrigin: 'top center -50',
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'slide-from-left') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          xPercent: -offset,
          duration,
          opacity: 0,
          ease,
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'slide-from-right') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          xPercent: offset,
          duration,
          opacity: 0,
          ease,
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'fade-in') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          duration,
          ease,
          opacity: 0,
          stagger: { amount: stagger },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'fade-in-right') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          x: 100,
          autoAlpha: 0,
          duration,
          stagger: stagger,
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'fade-in-bottom-line') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          autoAlpha: 0,
          rotationX: -80,
          force3D: true,
          transformOrigin: 'top center -50',
          delay: 0.3,
          duration,
          stagger: stagger,
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'fade-in-random') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          duration,
          ease,
          opacity: 0,
          stagger: { amount: stagger, from: 'random' },
        });
        createScrollTrigger(animation, tl);
      }
      if (type == 'scrub') {
        let tl = gsap.timeline({
          scrollTrigger: {
            trigger: animation,
            start: 'top 90%',
            end: 'top center',
            scrub: true,
          },
        });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0.2,
          duration,
          ease,
          stagger: { amount: stagger },
        });
      }

      // Avoid flash of unstyled content
      gsap.set(animation, { opacity: 1 });
    } else {
      if (type == 'slide-up') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          yPercent: offset,
          duration,
          ease,
          opacity: 0,
        });
      }
      if (type == 'slide-down') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          yPercent: -offset,
          duration,
          ease,
          opacity: 0,
        });
      }
      if (type == 'rotate-in') {
        let tl = gsap.timeline({ paused: true });
        tl.set(animation.querySelectorAll(`.${split}`), {
          transformPerspective: 400,
        });
        tl.from(animation.querySelectorAll(`.${split}`), {
          rotationX: -offset,
          duration,
          ease,
          force3D: true,
          opacity: 0,
          transformOrigin: 'top center -50',
        });
      }
      if (type == 'slide-from-right') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          xPercent: offset,
          duration,
          opacity: 0,
          ease,
        });
      }
      if (type == 'fade-in') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          duration,
          ease,
          opacity: 0,
        });
      }
      if (type == 'fade-in-random') {
        let tl = gsap.timeline({ paused: true });
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0,
          duration,
          ease,
          opacity: 0,
          stagger: { amount: stagger, from: 'random' },
        });
      }
      if (type == 'scrub') {
        tl.from(animation.querySelectorAll(`.${split}`), {
          opacity: 0.2,
          duration,
          ease,
        });
      }
    }
  });

  if (!simplifyMobileHomeMotion) {
    prepareAnimations(document.querySelectorAll('.fade-wrapper'), (section) => {
      section.querySelectorAll('.fade-top').forEach((element, index) => {
        var delay = index * 0.1;

        gsap.set(element, {
          opacity: 0,
          y: 100,
        });

        ScrollTrigger.create({
          trigger: element,
          start: 'top 100%',
          end: 'bottom 20%',
          scrub: 0.5,
          onEnter: function () {
            gsap.to(element, {
              opacity: 1,
              y: 0,
              duration: 1,
              delay: delay,
            });
          },
          once: true,
        });
      });
    });
  }

  let fadeArray_items = simplifyMobileHomeMotion ? [] : document.querySelectorAll('.slide-anim');
  if (fadeArray_items.length > 0) {
    const fadeArray = gsap.utils.toArray('.slide-anim');
    fadeArray.forEach((item, i) => {
      var fade_direction = 'bottom';
      var onscroll_value = 1;
      var duration_value = 1.15;
      var fade_offset = 50;
      var delay_value = 0.15;
      var ease_value = 'power2.out';
      if (item.getAttribute('data-offset')) {
        fade_offset = item.getAttribute('data-offset');
      }
      if (item.getAttribute('data-duration')) {
        duration_value = item.getAttribute('data-duration');
      }
      if (item.getAttribute('data-direction')) {
        fade_direction = item.getAttribute('data-direction');
      }
      if (item.getAttribute('data-on-scroll')) {
        onscroll_value = item.getAttribute('data-on-scroll');
      }
      if (item.getAttribute('data-delay')) {
        delay_value = item.getAttribute('data-delay');
      }
      if (item.getAttribute('data-ease')) {
        ease_value = item.getAttribute('data-ease');
      }
      let animation_settings = {
        opacity: 0,
        ease: ease_value,
        duration: duration_value,
        delay: delay_value,
      };
      if (fade_direction == 'top') {
        animation_settings['y'] = -fade_offset;
      }
      if (fade_direction == 'left') {
        animation_settings['x'] = -fade_offset;
      }
      if (fade_direction == 'bottom') {
        animation_settings['y'] = fade_offset;
      }
      if (fade_direction == 'right') {
        animation_settings['x'] = fade_offset;
      }
      if (onscroll_value == 1) {
        animation_settings['scrollTrigger'] = {
          trigger: item,
          start: 'top 85%',
        };
      }
      gsap.from(item, animation_settings);
    });
  }

  window.addEventListener('load', (event) => {
    if (simplifyMobileHomeMotion || !document.querySelector('.text-animation-effect')) return;
    setTimeout(() => {
      function textAnimationEffect() {
        let TextAnim = gsap.timeline();
        let splitText = new SplitType('.text-animation-effect', {
          types: 'chars',
        });
        if (document.querySelector('.text-animation-effect .char')) {
          TextAnim.from('.text-animation-effect .char', { duration: 1, x: 50, autoAlpha: 0, stagger: 0.1 }, '-=1');
        }
      }
      textAnimationEffect();
    }, 200);
  });

  // scale animation
  var scale = simplifyMobileHomeMotion ? [] : document.querySelectorAll('.scale');
  var image = simplifyMobileHomeMotion ? [] : document.querySelectorAll('.scale img');
  scale.forEach((item) => {
    gsap.to(item, {
      scale: 1,
      duration: 1,
      ease: 'power1.out',
      scrollTrigger: {
        trigger: item,
        start: 'top bottom',
        end: 'bottom top',
        toggleActions: 'play reverse play reverse',
      },
    });
  });
  image.forEach((image) => {
    gsap.set(image, {
      scale: 1.3,
    });
    gsap.to(image, {
      scale: 1,
      duration: 1,
      scrollTrigger: {
        trigger: image,
        start: 'top bottom',
        end: 'bottom top',
        toggleActions: 'play reverse play reverse',
      },
    });
  });
})();
