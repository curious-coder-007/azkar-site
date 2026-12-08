/*
    ------------------------- Photo Modal ---------------------------------
  */
let isModelOpen = false;
const modal = document.getElementById('modal');
const modalImg = document.getElementById('modalImg');
const captionText = document.getElementById('caption');

// Get the image and insert it inside the modal - use its "alt" text as a caption
function openImagePopUp(img, imageHighQualityURL) {
  CustomEvents.openArticleImage(img.alt);
  modal.style.display = 'block';
  modalImg.src = img.src;
  // `||` used to make this always true, so a post without a high quality link
  // wrote href="undefined" into the caption. Only a real URL gets a link.
  if (imageHighQualityURL) {
    captionText.innerHTML = `
            <p dir=rtl>لتحميل الصورة بجودة عالية: <a href="${imageHighQualityURL}" target="_blank">⬇️ أضغط هنا ⬇️</a></p>
        `;
  } else {
    captionText.innerHTML = '';
  }

  isModelOpen = true;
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

document.querySelectorAll('.article-img[data-hq]').forEach((img) => {
  img.addEventListener('click', () => openImagePopUp(img, img.dataset.hq));
});
