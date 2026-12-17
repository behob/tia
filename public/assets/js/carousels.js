(() => {
  // Project Carousel

  if (document.querySelector('.project-carousel'))
    new Swiper('.project-carousel', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });

  if (document.querySelector('.project-carousel-2'))
    new Swiper('.project-carousel-2', {
      slidesPerView: 2,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: false,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
      },
    });

  // Service Carousel
  if (document.querySelector('.service-carousel'))
    new Swiper('.service-carousel', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });

  // Service Carousel
  if (document.querySelector('.service-carousel-3'))
    new Swiper('.service-carousel-3', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
      },
    });

  // Testi Carousel (loop disabled: single-slide markup breaks loop layout and causes horizontal overflow)
  if (document.querySelector('.testi-carousel'))
    new Swiper('.testi-carousel', {
      slidesPerView: 1,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: false,
      watchOverflow: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      navigation: {
        nextEl: '.testi-top-content-wrap .swiper-prev',
        prevEl: '.testi-top-content-wrap .swiper-next',
      },
    });

  //Testi Carousel

  if (document.querySelector('.testi-carousel-3'))
    new Swiper('.testi-carousel-3', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      direction: 'vertical',
      mousewheel: {
        enabled: true,
        sensitivity: 4,
        invert: true,
      },
    });

  if (document.querySelector('.testi-carousel-5'))
    new Swiper('.testi-carousel-5', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      navigation: {
        nextEl: '.testi-top-content-wrap-5 .swiper-prev',
        prevEl: '.testi-top-content-wrap-5 .swiper-next',
      },
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });

  // Project Carousel
  if (document.querySelector('.history-carousel'))
    new Swiper('.history-carousel', {
      slidesPerView: 4,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 4,
          slidesPerGroup: 1,
        },
      },
    });

  // Sponsor Carousel
  if (document.querySelector('.sponsor-carousel'))
    new Swiper('.sponsor-carousel', {
      slidesPerView: 6,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 4,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 4,
          slidesPerGroup: 1,
        },
        1199: {
          slidesPerView: 6,
          slidesPerGroup: 1,
        },
      },
    });

  // Blog Carousel
  if (document.querySelector('.blog-carousel'))
    new Swiper('.blog-carousel', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: true,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
        1199: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });

  // Blog Carousel
  if (document.querySelector('.blog-carousel-2'))
    new Swiper('.blog-carousel-2', {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: true,
      grabcursor: true,
      speed: 800,
      centeredSlides: true,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
        1199: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });

  // Blog Carousel
  if (document.querySelector('.blog-carousel-3'))
    new Swiper('.blog-carousel-3', {
      slidesPerView: 2,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: true,
      grabcursor: true,
      speed: 800,
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1199: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
      },
    });

  function trackSlides(carousel) {
    const swiper = carousel.swiper;
    if (!swiper) return;

    const syncAccessibleSlides = () => {
      const carouselBounds = carousel.getBoundingClientRect();
      swiper.slides.forEach((slide) => {
        const slideBounds = slide.getBoundingClientRect();
        const hidden = slideBounds.right <= carouselBounds.left + 1 || slideBounds.left >= carouselBounds.right - 1;
        slide.inert = hidden;
        slide.setAttribute('aria-hidden', String(hidden));
      });
    };

    swiper.on('slideChange transitionEnd resize observerUpdate', syncAccessibleSlides);
    syncAccessibleSlides();
  }
  document.querySelectorAll('.swiper').forEach(trackSlides);

  function startGallery(gallery) {
    if (gallery.swiper) return;
    new Swiper(gallery, {
      slidesPerView: 3,
      spaceBetween: 24,
      slidesPerGroup: 1,
      loop: true,
      autoplay: false,
      grabcursor: true,
      speed: 800,
      navigation: {
        nextEl: '.gallary-carousel-wrap .swiper-prev',
        prevEl: '.gallary-carousel-wrap .swiper-next',
      },
      breakpoints: {
        320: {
          slidesPerView: 1,
          slidesPerGroup: 1,
        },
        767: {
          slidesPerView: 2,
          slidesPerGroup: 1,
        },
        1024: {
          slidesPerView: 3,
          slidesPerGroup: 1,
        },
      },
    });
    trackSlides(gallery);
  }

  const gallery = document.querySelector('.gallary-carousel');
  if (gallery && 'IntersectionObserver' in window) {
    const prepare = () => {
      observer.disconnect();
      gallery.removeEventListener('focusin', prepare);
      startGallery(gallery);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) prepare();
      },
      { rootMargin: '900px 0px' },
    );
    observer.observe(gallery);
    gallery.addEventListener('focusin', prepare);
  } else if (gallery) startGallery(gallery);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.querySelectorAll('.swiper-container, .swiper').forEach((el) => el.swiper?.autoplay?.stop());
})();
