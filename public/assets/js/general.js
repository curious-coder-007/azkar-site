/*
  ------------------------- NavBar ---------------------------------
*/
const toggleButton = document.getElementsByClassName('navbar-toggle')[0];
const navBarLinks = document.getElementsByClassName('navbar-links');
toggleButton.addEventListener('click', () => {
  for (let i = 0; i < navBarLinks.length; i++) {
    navBarLinks[i].classList.toggle('active');
  }
  const button = toggleButton.querySelector('button');
  if (button)
    button.setAttribute(
      'aria-expanded',
      String(navBarLinks[0]?.classList.contains('active') ?? false)
    );
});

/*
------------------------- General Functions ------------------------
*/
/**
 * scroll to specific id in DOM
 * @param {string} id: element id in DOM
 */
/**
 * Closes the menu the toggle opens, so choosing a link does not leave it open
 * behind the section it scrolled to.
 */
function closeMobileMenu() {
  const button = document.querySelector('.navbar-toggle button');
  if (!button || button.getAttribute('aria-expanded') !== 'true') return;
  for (const link of navBarLinks) link.classList.remove('active');
  button.setAttribute('aria-expanded', 'false');
}

function scrollToID(id) {
  document.getElementById(id).scrollIntoView();
}

/**
 * hide element from the DOM with display:none;
 * @param {string} id: element id in DOM
 */
function hide(id) {
  document.getElementById(id).style.display = 'none';
}

/**
 * check if mail is correct
 * @param {string} mailString
 * @returns true if email format is valid, and false otherwise
 */
function isMail(mailString) {
  var reg1 = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,4}$/;
  return reg1.test(mailString);
}

class CustomEvents {
  static switchDesignCategory(categoryName) {
    gtag('event', 'switch_design_category', {
      event_category: 'Design Categories',
      event_label: categoryName,
      value: 1
    });
  }

  static openDesignImage(imageName) {
    gtag('event', 'open_design_image', {
      event_category: 'Design Images',
      event_label: imageName,
      value: 1
    });
  }

  static downloadDesignImage(imageName) {
    gtag('event', 'download_design_image', {
      event_category: 'Design Images',
      event_label: imageName,
      value: 1
    });
  }

  static navBarLinks(linkName) {
    gtag('event', 'navbar_' + linkName, {
      event_category: 'NavBar',
      event_label: linkName,
      value: 1
    });
  }

  static clickDownloadRelease(releaseName) {
    gtag('event', 'download_release', {
      event_category: 'Releases',
      event_label: releaseName,
      value: 1
    });
  }

  static waitedForRelease(releaseName) {
    gtag('event', 'waited_for_release', {
      event_category: 'Releases',
      event_label: releaseName,
      value: 1
    });
  }

  static switchBackground(index, total) {
    gtag('event', 'switch_background', {
      event_category: 'Design Backgrounds',
      event_label: String(index),
      background_total: total,
      value: 1
    });
  }

  static downloadBackgroundImage(index, format) {
    gtag('event', 'download_background_image', {
      event_category: 'Design Backgrounds',
      event_label: String(index),
      background_format: format,
      value: 1
    });
  }

  static openArticleImage(imageName) {
    gtag('event', 'open_article_image', {
      event_category: 'Article Images',
      event_label: imageName,
      value: 1
    });
  }

  static shareDesign(method) {
    gtag('event', 'share_design', {
      event_category: 'Design Share',
      event_label: method,
      value: 1
    });
  }
}

/*
  ------------------------- Page actions -------------------------
*/
// The pages carry no inline handlers, so the Content-Security-Policy can forbid
// inline script. An element opts in with a data attribute instead.
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const el = target.closest(
    '[data-track],[data-scroll],[data-hide],[data-download-url],[data-zoom],[data-zoom-id],[data-slide],[data-tag]'
  );
  if (!el) return;
  const data = el.dataset;

  if (data.track) CustomEvents.navBarLinks(data.track);
  // In-page links carry a real href so they work without script; here they are
  // intercepted only to keep the smooth scroll.
  if (data.scroll) {
    event.preventDefault();
    closeMobileMenu();
    scrollToID(data.scroll);
    // The logo scrolls to the top of the page it is already on, so it should
    // not leave a #top behind; every other in-page link keeps its own hash
    // without stacking a history entry.
    history.replaceState(
      null,
      '',
      data.scroll === 'top' ? location.pathname + location.search : '#' + data.scroll
    );
  }
  if (data.hide) hide(data.hide);
  // These live in the page scripts (main.js, design.js), which load after this
  // one, so they are looked up when the click happens.
  if (data.downloadUrl) window.openDownloadPopUp?.(data.downloadUrl, data.downloadVersion);
  if (el.hasAttribute('data-zoom')) window.openImagePopUp?.(el);
  // Design cards are links to their post page; the lightbox replaces that
  // navigation when script runs.
  if (data.zoomId) {
    event.preventDefault();
    window.openImagePopUp?.(data.zoomId);
  }
  if (data.slide) window.plusSlides?.(Number(data.slide));
  if (el.hasAttribute('data-tag')) window.toggleTag?.(el, data.tag || '');
});

/*
  ------------------------- Outbound links -------------------------
*/
// One listener for every link that leaves the site. Links that already send
// their own event (the navbar and the mail links, all with an inline onclick)
// are skipped so a click is not counted twice.
document.addEventListener('click', (event) => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('onclick') || link.closest('[data-track]')) return;

  let url;
  try {
    url = new URL(link.href, location.href);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.hostname === location.hostname) return;

  gtag('event', 'outbound_link', {
    event_category: 'Outbound',
    event_label: url.hostname + url.pathname,
    link_url: url.href,
    link_domain: url.hostname,
    transport_type: 'beacon',
    value: 1
  });
});
