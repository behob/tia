import { readFileSync, writeFileSync } from 'node:fs';
import { buildHomeStyles } from './home-styles.mjs';

// Bootstrap's ES module stays off the page. Keep the route-selected browser URLs.
for (const [source, destination] of [
  ['bootstrap/dist/js/bootstrap.bundle.min.js', 'js/vendor/bootstrap-bundle.js'],
  ['gsap/dist/gsap.min.js', 'js/vendor/gsap.min.js'],
  ['gsap/dist/ScrollSmoother.min.js', 'js/vendor/scroll-smoother.js'],
  ['gsap/dist/ScrollTrigger.min.js', 'js/vendor/scroll-trigger.min.js'],
  ['swiper/swiper-bundle.min.js', 'js/vendor/swiper.min.js'],
  ['swiper/swiper-bundle.min.css', 'css/swiper.min.css'],
]) {
  const content = readFileSync('node_modules/' + source, 'utf8');
  writeFileSync(
    'public/assets/' + destination,
    content
      .replace(/(?:\/\/|\/\*)# sourceMappingURL=.*$/m, '')
      .replace(/[ \t]+$/gm, '')
      .trimEnd() + '\n',
  );
}
buildHomeStyles();
