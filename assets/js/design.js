/**
 * <picture> markup with AVIF/WebP variants (generated at build time).
 * @param {string} src: path of the JPG
 * @param {string} attrs: extra attributes for the img tag
 * @param {boolean} thumb: use the 540px variants
 * @param {number} fullWidth: width of the JPG itself, so each descriptor names a
 *   file that really is that wide (the sources are 540, 1080, 1280 or 1620 wide)
 */
function pictureHtml(src, attrs, thumb, fullWidth) {
  const base = src.replace(/\.jpg$/, '');
  const widths = (thumb ? [480, 540, 720] : [480, 720, fullWidth])
    .filter((w) => w <= fullWidth)
    .filter((w, i, all) => all.indexOf(w) === i);
  const srcset = (format) =>
    widths.map((w) => `${base}${w === fullWidth ? '' : `-${w}`}.${format} ${w}w`).join(', ');
  const sizes = thumb
    ? '(max-width: 759px) 45vw, 350px'
    : '(min-width: 520px) 500px, calc(100vw - 40px)';
  return `<picture>
    <source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">
    <source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}">
    <img src="${src}" ${attrs}>
  </picture>`;
}

/**
 * The grid is rendered by Astro at build time, in the order of
 * src/data/designs.json. This file only filters the existing cards and never
 * reorders them on load, so what the server sent is what a visitor sees.
 */
// The post list is data, not script: it sits in a JSON block so the
// Content-Security-Policy does not have to allow an inline script for it.
const designData = JSON.parse(document.getElementById('design-data')?.textContent || '{}');
const POSTS = designData.POSTS || [];

const grid = document.getElementById('articles');
const allCards = grid ? Array.from(grid.children) : [];
const articleCards = allCards.filter((card) => card.tagName === 'A');
const designCards = allCards.filter((card) => card.tagName === 'ARTICLE');

/**
 * @param {Element} card
 * @param {string} tag: empty string matches every card
 */
function matchesTag(card, tag) {
  if (tag === '') return true;
  return (card.dataset.tags || '').split('|').includes(tag);
}

/**
 * Show the cards that carry the chosen tag and move them into place, keeping
 * the build order: the static article cards first, then the designs.
 * @param {string} tag
 */
function filterPosts(tag) {
  for (const card of allCards) card.style.display = 'none';
  const shown = [...articleCards, ...designCards].filter((card) => matchesTag(card, tag));
  for (const card of shown) {
    card.style.display = '';
    grid.appendChild(card);
  }
}

/**
 * @param {Element} selectedTag: the tag element that was clicked
 * @param {string} tagName: the tag to filter by, empty for "all"
 */
function toggleTag(selectedTag, tagName) {
  filterPosts(tagName);
  CustomEvents.switchDesignCategory(tagName);
  for (const tag of document.getElementsByClassName('tag')) {
    tag.classList.remove('active-tag');
    tag.setAttribute('aria-pressed', 'false');
  }
  selectedTag.classList.add('active-tag');
  selectedTag.setAttribute('aria-pressed', 'true');
}

/**
 * Mark "all" as the active tag without touching the grid: the cards are already
 * in the right order in the HTML, and moving them here is what used to shift
 * the page while it loaded.
 */
function markAllTagActive() {
  const allTags = document.getElementById('allTags');
  if (!allTags) return;
  allTags.classList.add('active-tag');
  allTags.setAttribute('aria-pressed', 'true');
}

if (grid) markAllTagActive();

/*
    ------------------------- Photo Modal ---------------------------------
  */
let isModelOpen = false;
const modal = document.getElementById('modal');

// Get the image and insert it inside the modal - use its "alt" text as a caption
let slideIndex = 1;
function openImagePopUp(postId) {
  // render slide-show
  const slidesContainer = document.getElementById('slidesContainer');
  const demoContainer = document.getElementById('demoContainer');
  demoContainer.innerHTML = '';
  slidesContainer.innerHTML = '';
  const element = POSTS.find((post) => post.id === postId);
  if (!element) return;
  for (let i = 0; i < element.images.length; i++) {
    const imageName = (element.dirPath + element.images[i]).replace(/\.jpg$/, '.png');
    const fullWidth = element.imageWidths?.[i] ?? 1080;
    slidesContainer.innerHTML += `
            <div class="slides">
                <div class="numbertext">${i + 1} / ${element.images.length}</div>
                ${pictureHtml(element.dirPath + element.images[i], `alt="${element.thumbnailALT}"`, false, fullWidth)}
                <a class="download" data-download-image="${imageName}" href="${imageName}" download>⬇️ تحميل</a>
            </div>
        `;
    demoContainer.innerHTML += `
            <div class="slide-column">
                ${pictureHtml(
                  element.dirPath + element.images[i],
                  `class="slide-demo cursor" style="width:100%" data-slide-to="${i + 1}" alt="${element.thumbnailALT}"`,
                  true,
                  fullWidth
                )}
            </div>
        `;
  }
  // select first one
  slideIndex = 1;
  showSlides(slideIndex);

  document.getElementById('caption').innerHTML = element.id
    ? `<p dir="rtl" style="margin:8px 0"><a href="/azkar-site/design/post/${element.id}/" style="display:inline-block;padding:10px 22px;border:2px solid #fff;border-radius:10px;color:#fff;text-decoration:none">عرض التصميم ومشاركته ←</a></p>`
    : '';
  modal.style.display = 'block';
  isModelOpen = true;
}

function plusSlides(n) {
  showSlides((slideIndex += n));
}

function currentSlide(n) {
  showSlides((slideIndex = n));
}
function showSlides(n) {
  const slides = document.getElementsByClassName('slides');
  const dots = document.getElementsByClassName('slide-demo');
  if (n > slides.length) {
    slideIndex = 1;
  }
  if (n < 1) {
    slideIndex = slides.length;
  }
  for (let i = 0; i < slides.length; i++) {
    slides[i].style.display = 'none';
  }
  for (let i = 0; i < dots.length; i++) {
    dots[i].className = dots[i].className.replace(' slide-active', '');
  }
  slides[slideIndex - 1].style.display = 'block';
  dots[slideIndex - 1].className += ' slide-active';
  resetZoom();
}

function closeModel() {
  resetZoom();
  modal.style.display = 'none';
  isModelOpen = false;
}
modal.onclick = (e) => {
  if (e.target !== e.currentTarget) return;
  closeModel();
};
// The slides are built here, so their actions are wired here too: a data
// attribute and one listener, because the Content-Security-Policy forbids the
// inline handlers this markup used to carry.
modal.addEventListener('click', (e) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target) return;
  const download = target.closest('[data-download-image]');
  if (download) {
    CustomEvents.downloadDesignImage(download.dataset.downloadImage);
    return;
  }
  const demo = target.closest('[data-slide-to]');
  if (demo) currentSlide(Number(demo.dataset.slideTo));
});
document.getElementById('closeModelButton').onclick = closeModel;
document.addEventListener('keydown', function (e) {
  if (isModelOpen && e.key == 'Escape') {
    closeModel();
  }
});

/*
    ---------------------- Photo Modal zoom ----------------------
    Inert at rest: nothing is transformed or styled until the visitor zooms, so
    the popup looks exactly as it did before. Tap/click toggles the zoom, the
    mouse wheel and a two-finger pinch change it, dragging pans while zoomed,
    and changing slide or closing the popup resets it.
  */
const zoomState = {
  el: null,
  rect: null,
  scale: 1,
  tx: 0,
  ty: 0,
  pointers: new Map(),
  startDist: 0,
  startScale: 1,
  dragX: null,
  dragY: null,
  movedAt: 0
};

function slideImg() {
  const slides = document.getElementsByClassName('slides');
  const current = slides[slideIndex - 1];
  return current ? current.querySelector('img') : null;
}

function applyZoom() {
  const el = zoomState.el;
  if (!el) return;
  const slide = el.closest('.slides');
  if (zoomState.scale <= 1.01) {
    el.style.transform = '';
    el.style.touchAction = '';
    if (slide) slide.classList.remove('is-zoomed');
    zoomState.el = null;
    zoomState.rect = null;
    zoomState.scale = 1;
    zoomState.tx = 0;
    zoomState.ty = 0;
    return;
  }
  const maxX = (zoomState.rect.width * (zoomState.scale - 1)) / 2;
  const maxY = (zoomState.rect.height * (zoomState.scale - 1)) / 2;
  zoomState.tx = Math.min(maxX, Math.max(-maxX, zoomState.tx));
  zoomState.ty = Math.min(maxY, Math.max(-maxY, zoomState.ty));
  el.style.transform = `translate(${zoomState.tx}px, ${zoomState.ty}px) scale(${zoomState.scale})`;
  el.style.touchAction = 'none';
  if (slide) slide.classList.add('is-zoomed');
}

function resetZoom() {
  const el = zoomState.el || slideImg();
  if (el) {
    el.style.transform = '';
    el.style.touchAction = '';
    const slide = el.closest('.slides');
    if (slide) slide.classList.remove('is-zoomed');
  }
  zoomState.el = null;
  zoomState.rect = null;
  zoomState.scale = 1;
  zoomState.tx = 0;
  zoomState.ty = 0;
  zoomState.startDist = 0;
  zoomState.startScale = 1;
  zoomState.dragX = null;
  zoomState.dragY = null;
  zoomState.pointers.clear();
}

/** Zoom to `scale`, keeping the point (cx, cy) on the same spot of the image. */
function zoomAt(scale, cx, cy) {
  if (!zoomState.el) {
    const el = slideImg();
    if (!el) return;
    zoomState.el = el;
    zoomState.rect = el.getBoundingClientRect();
  }
  const next = Math.min(4, Math.max(1, scale));
  const ox = zoomState.rect.left + zoomState.rect.width / 2;
  const oy = zoomState.rect.top + zoomState.rect.height / 2;
  const lx = (cx - ox - zoomState.tx) / zoomState.scale;
  const ly = (cy - oy - zoomState.ty) / zoomState.scale;
  zoomState.tx = cx - ox - next * lx;
  zoomState.ty = cy - oy - next * ly;
  zoomState.scale = next;
  applyZoom();
}

function zoomTarget(e) {
  return e.target && e.target.closest ? e.target.closest('.slides img') : null;
}

document.addEventListener('click', function (e) {
  if (!isModelOpen) return;
  if (!zoomTarget(e)) return;
  if (Date.now() - zoomState.movedAt < 350) return;
  if (zoomState.scale > 1) {
    resetZoom();
  } else {
    zoomAt(2.5, e.clientX, e.clientY);
  }
});

// A double tap would otherwise zoom the page on iOS.
document.addEventListener('dblclick', function (e) {
  if (zoomTarget(e)) e.preventDefault();
});

// Keep the browser's own image drag from cancelling the pan.
document.addEventListener('dragstart', function (e) {
  if (zoomTarget(e)) e.preventDefault();
});

document.addEventListener('pointerdown', function (e) {
  if (!isModelOpen) return;
  const img = zoomTarget(e);
  if (!img) return;
  zoomState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (zoomState.pointers.size === 2) {
    const pts = Array.from(zoomState.pointers.values());
    zoomState.startDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    zoomState.startScale = zoomState.scale;
    zoomState.movedAt = Date.now();
    if (!zoomState.el) {
      zoomState.el = img;
      zoomState.rect = img.getBoundingClientRect();
    }
  } else if (zoomState.scale > 1) {
    zoomState.dragX = e.clientX;
    zoomState.dragY = e.clientY;
  }
});

document.addEventListener('pointermove', function (e) {
  if (!zoomState.pointers.has(e.pointerId)) return;
  zoomState.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (zoomState.pointers.size === 2) {
    const pts = Array.from(zoomState.pointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (zoomState.startDist > 0) {
      zoomAt(
        zoomState.startScale * (dist / zoomState.startDist),
        (pts[0].x + pts[1].x) / 2,
        (pts[0].y + pts[1].y) / 2
      );
      zoomState.movedAt = Date.now();
    }
    return;
  }
  if (zoomState.scale > 1 && zoomState.dragX !== null) {
    const dx = e.clientX - zoomState.dragX;
    const dy = e.clientY - zoomState.dragY;
    if (Math.abs(dx) + Math.abs(dy) > 2) zoomState.movedAt = Date.now();
    zoomState.dragX = e.clientX;
    zoomState.dragY = e.clientY;
    zoomState.tx += dx;
    zoomState.ty += dy;
    applyZoom();
  }
});

function endZoomPointer(e) {
  zoomState.pointers.delete(e.pointerId);
  if (zoomState.pointers.size < 2) zoomState.startDist = 0;
  if (zoomState.pointers.size === 0) {
    zoomState.dragX = null;
    zoomState.dragY = null;
  }
}
document.addEventListener('pointerup', endZoomPointer);
document.addEventListener('pointercancel', endZoomPointer);

document.addEventListener(
  'wheel',
  function (e) {
    if (!isModelOpen || !zoomTarget(e)) return;
    // At rest the wheel keeps scrolling the popup; it zooms once zoomed (or with ctrl).
    if (zoomState.scale <= 1 && !e.ctrlKey) return;
    e.preventDefault();
    zoomAt(zoomState.scale * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
  },
  { passive: false }
);
