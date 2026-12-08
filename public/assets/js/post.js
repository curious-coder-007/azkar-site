/*
  Design post page: the background switcher and the share button.
  They live in their own file rather than in the page because the
  Content-Security-Policy only allows inline scripts it can hash.
*/
(function () {
  var hero = document.getElementById('dpHero');
  var picture = hero && hero.parentElement;
  var download = document.getElementById('dpDownload');
  var downloadJpg = document.getElementById('dpDownloadJpg');
  var downloadJpgSize = document.getElementById('dpJpgSize');
  var downloadPngSize = document.getElementById('dpPngSize');
  var caption = document.getElementById('dpCaption');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.dp-thumb'));
  // Only the switcher needs a hero and thumbnails. The download handlers below
  // must bind either way: designs 033-035 have a single background, so thumbs is
  // empty there and this used to return before they were wired.
  var canSwitch = Boolean(hero && thumbs.length);

  // #bg-3 in the URL opens the third background, so a link can point at a
  // chosen one. It is a fragment only: the canonical URL, the sitemap and
  // the crawl path stay the single page they were.
  function fragmentFor(button) {
    return '#bg-' + (Number(button.dataset.index) + 1);
  }

  // 1-based index of the background on screen, the same number select() stores,
  // so the first background reports 1 and not 0.
  var current = 1;

  function select(button, updateUrl) {
    var jpg = button.dataset.jpg;
    var base = jpg.replace(/\.jpg$/, '');
    var sources = picture ? picture.querySelectorAll('source') : [];
    for (var i = 0; i < sources.length; i++) {
      var format = sources[i].getAttribute('type') === 'image/avif' ? 'avif' : 'webp';
      sources[i].setAttribute('srcset', base + '.' + format);
    }
    hero.src = jpg;
    current = Number(button.dataset.index) + 1;
    hero.alt = button.dataset.alt;
    if (download) download.href = button.dataset.png;
    if (downloadJpg) downloadJpg.href = button.dataset.q92 || jpg;
    if (downloadJpgSize && button.dataset.q92Size)
      downloadJpgSize.textContent = button.dataset.q92Size;
    if (downloadPngSize && button.dataset.pngSize)
      downloadPngSize.textContent = button.dataset.pngSize;
    // The emphasised button follows the smaller file, the same rule the build
    // used for the first background.
    var jpgBytes = Number(button.dataset.q92Bytes);
    var pngBytes = Number(button.dataset.pngBytes);
    if (download && downloadJpg && jpgBytes && pngBytes) {
      var jpgFirst = jpgBytes <= pngBytes;
      downloadJpg.classList.toggle('dp-btn-primary', jpgFirst);
      downloadJpg.classList.toggle('dp-btn-secondary', !jpgFirst);
      download.classList.toggle('dp-btn-primary', !jpgFirst);
      download.classList.toggle('dp-btn-secondary', jpgFirst);
    }
    if (caption)
      caption.textContent =
        'الخلفية ' + (Number(button.dataset.index) + 1) + ' من ' + thumbs.length;
    for (var t = 0; t < thumbs.length; t++) {
      thumbs[t].setAttribute('aria-pressed', thumbs[t] === button ? 'true' : 'false');
    }
    if (updateUrl) {
      var fragment = fragmentFor(button);
      if (location.hash !== fragment) history.replaceState(null, '', fragment);
    }
  }

  if (canSwitch) {
    thumbs.forEach(function (button) {
      button.addEventListener('click', function () {
        select(button, true);
        CustomEvents.switchBackground(Number(button.dataset.index) + 1, thumbs.length);
      });
    });
  }

  // Both download choices count: the primary JPG was the only one missing, so
  // the heavier button - the one most people press - recorded nothing.
  function trackDownload(format) {
    CustomEvents.downloadBackgroundImage(current, format);
  }

  if (downloadJpg) {
    downloadJpg.addEventListener('click', function () {
      trackDownload('jpg');
    });
  }

  if (download) {
    download.addEventListener('click', function () {
      trackDownload('png');
    });
  }

  // A fragment that names no background is ignored: the first one shows and
  // the stray hash is dropped, without an error.
  var match = /^#bg-(\d+)$/.exec(location.hash);
  var start = match ? Number(match[1]) - 1 : -1;
  if (start > 0 && start < thumbs.length) {
    select(thumbs[start], false);
  } else if (location.hash && !(start === 0)) {
    history.replaceState(null, '', location.pathname + location.search);
  }
})();

document.querySelectorAll('.dp-share').forEach(function (b) {
  b.addEventListener('click', function () {
    var data = { title: b.dataset.title, url: location.href };
    var label = b.querySelector('.dp-share-label');
    CustomEvents.shareDesign(navigator.share ? 'native' : 'copy');
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href).then(function () {
        label.textContent = 'تم نسخ الرابط';
        setTimeout(function () {
          label.textContent = 'مشاركة';
        }, 2000);
      });
    }
  });
});
