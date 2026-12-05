let allTags = document.getElementById('allTags');

/**
 * <picture> markup with AVIF/WebP variants (generated at build time).
 * @param {string} src: path of the JPG
 * @param {string} attrs: extra attributes for the img tag
 * @param {boolean} thumb: use the 540px variants
 */
function pictureHtml(src, attrs, thumb) {
  const base = src.replace(/\.jpg$/, '') + (thumb ? '-540' : '');
  return `<picture>
    <source type="image/avif" srcset="${base}.avif">
    <source type="image/webp" srcset="${base}.webp">
    <img src="${src}" ${attrs}>
  </picture>`;
}

function handlePosts(tagChoosen) {
  const articlesContainer = document.getElementById('articles');
  let postsHtml = '';
  let i = 0;
  ARTICLES.forEach((element) => {
    if (tagChoosen === '' || element.tags.includes(tagChoosen)) {
      postsHtml += `
        <a href='${element.url}'><article>
            ${getTitle(element.title)}
            ${pictureHtml(
              element.thumbnail,
              `alt="${element.thumbnailALT}" class="img-thumbnail" loading=lazy`,
              true
            )}
        </article></a>
        `;
    }
  });
  POSTS.sort(() => Math.random() - 0.5);
  POSTS.forEach((post) => {
    if (tagChoosen === '' || post.tags.includes(tagChoosen)) {
      postsHtml += `
                <article>
                    ${getTitle(post.title)}
                    ${pictureHtml(
                      post.dirPath + post.thumbnail,
                      `onclick="openImagePopUp(${i})" class="img-thumbnail opacity-hover" loading="lazy" alt="${post.thumbnailALT}"`,
                      true
                    )}
                </article>
            `;
    }
    i++;
  });
  articlesContainer.innerHTML = postsHtml;
}

function getTitle(title) {
  if (title || title !== '') {
    return `<h3>${title}</h3>`;
  } else {
    return '';
  }
}

function toggleTag(selectedTag, tagName) {
  handlePosts(tagName);
  CustomEvents.switchDesignCategory(tagName);
  for (const iterator of document.getElementsByClassName('tag')) {
    iterator.classList.remove('active-tag');
  }
  selectedTag.classList.add('active-tag');
}

toggleTag(allTags, '');

/*
    ------------------------- Photo Modal ---------------------------------
  */
let isModelOpen = false;
const modal = document.getElementById('modal');
const modalImg = document.getElementById('modalImg');
const captionText = document.getElementById('caption');

// Get the image and insert it inside the modal - use its "alt" text as a caption
let slideIndex = 1;
function openImagePopUp(imageIndex) {
  // render slide-show
  const slidesContainer = document.getElementById('slidesContainer');
  const demoContainer = document.getElementById('demoContainer');
  demoContainer.innerHTML = '';
  slidesContainer.innerHTML = '';
  const element = POSTS[imageIndex];
  for (let i = 0; i < element.images.length; i++) {
    const imageName = (element.dirPath + element.images[i]).replace('jpg', 'png');
    slidesContainer.innerHTML += `
            <div class="slides">
                <div class="numbertext">${i + 1} / ${element.images.length}</div>
                ${pictureHtml(element.dirPath + element.images[i], `alt="${element.thumbnailALT}"`, false)}
                <a class="download" onclick="CustomEvents.downloadDesignImage('${imageName}');" href="${imageName}" download>⬇️ تحميل</a>
            </div>
        `;
    demoContainer.innerHTML += `
            <div class="slide-column">
                ${pictureHtml(
                  element.dirPath + element.images[i],
                  `class="slide-demo cursor" style="width:100%" onclick="currentSlide(${i + 1})" alt="${element.thumbnailALT}"`,
                  true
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
}

function closeModel() {
  modal.style.display = 'none';
  isModelOpen = false;
}
modal.onclick = (e) => {
  if (e.target !== e.currentTarget) return;
  closeModel();
};
document.getElementById('closeModelButton').onclick = closeModel;
document.addEventListener('keydown', function (e) {
  if (isModelOpen && e.key == 'Escape') {
    closeModel();
  }
});
