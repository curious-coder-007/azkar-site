/*
  ------------------------- NavBar ---------------------------------
*/
const toggleButton = document.getElementsByClassName('navbar-toggle')[0];
const navBarLinks = document.getElementsByClassName('navbar-links');
toggleButton.addEventListener('click', () => {
  for (let i = 0; i < navBarLinks.length; i++) {
    navBarLinks[i].classList.toggle('active');
  }
});

/*
------------------------- General Functions ------------------------
*/
/**
 * scroll to specific id in DOM
 * @param {string} id: element id in DOM
 */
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

  static downloadBackgroundImage(index) {
    gtag('event', 'download_background_image', {
      event_category: 'Design Backgrounds',
      event_label: String(index),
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
  ------------------------- Outbound links -------------------------
*/
// One listener for every link that leaves the site. Links that already send
// their own event (the navbar and the mail links, all with an inline onclick)
// are skipped so a click is not counted twice.
document.addEventListener('click', (event) => {
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('onclick')) return;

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
