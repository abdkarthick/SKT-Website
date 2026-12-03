SRI KAMATCHI TOOLINGS - WEBSITE (HTML, CSS, JavaScript, Three.js)
No build step. Upload the folder contents to the web root; index.html must sit directly in public_html.

FILES
  index.html, about.html, facilities.html, products.html, contact.html
  css/style.css        all styling
  js/main.js           menu, loader, page curtain, cursor, smooth scroll, reveals, counters, pinned sections, lightbox, enquiry form
  js/scenes.js         3D scenes: scroll-driven injection mould cycle (home hero), gears / parts / mould banners (inner pages)
  js/vendor/           Three.js, GSAP + ScrollTrigger, Lenis (local copies, no CDN)
  img/                 photographs, part cut-outs, customer logos
  img/work/            work gallery photos (full size) and img/work/t/ (4:3 thumbnails), named category-number-title

3D runs only where WebGL works and the visitor has not asked for reduced motion; otherwise a static hero with the shop photo is shown.
After changing css/js, raise the ?v= number in the <link>/<script> tags of all 5 pages.
Fonts: Alegreya from Google Fonts (internet needed).
