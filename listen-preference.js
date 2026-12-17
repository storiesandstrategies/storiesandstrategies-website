(function () {
  var KEY = 'ssListenPlatform';
  var SHOW = {
    apple: 'https://podcasts.apple.com/ca/podcast/stories-and-strategies/id1512806323',
    spotify: 'https://open.spotify.com/show/1RPQxUUpvP8maOfezGnjVw',
    youtube: 'https://www.youtube.com/@storiesandstrategiespodcast'
  };
  var LABEL = { apple: 'Apple Podcasts', spotify: 'Spotify', youtube: 'YouTube' };

  function getPreference() {
    try {
      var saved = window.localStorage.getItem(KEY);
      if (LABEL[saved]) return saved;
    } catch (e) {}
    var match = document.cookie.match(/(?:^|; )ssListenPlatform=(apple|spotify|youtube)(?:;|$)/);
    return match ? match[1] : '';
  }

  function setPreference(platform) {
    if (!LABEL[platform]) return;
    try { window.localStorage.setItem(KEY, platform); } catch (e) {}
    document.cookie = KEY + '=' + platform + '; Max-Age=31536000; Path=/; SameSite=Lax; Secure';
    applyPreference(platform);
  }

  function platformFromHref(href) {
    if (!href) return '';
    if (href.indexOf('podcasts.apple.com') !== -1) return 'apple';
    if (href.indexOf('open.spotify.com') !== -1) return 'spotify';
    if (href.indexOf('youtube.com') !== -1 || href.indexOf('youtu.be') !== -1) return 'youtube';
    return '';
  }

  function applyPreference(platform) {
    var showButton = document.querySelector('[data-show-listen]');
    if (showButton) {
      showButton.href = platform ? SHOW[platform] : showButton.getAttribute('data-default-href');
      showButton.textContent = platform ? '▶ Listen on ' + LABEL[platform] : '▶ Listen to the show';
    }

    document.querySelectorAll('[data-listen-choice]').forEach(function (button) {
      var selected = button.getAttribute('data-listen-choice') === platform;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    var status = document.querySelector('[data-listen-status]');
    if (status) {
      status.textContent = platform
        ? 'Episode links will open in ' + LABEL[platform] + '.'
        : 'Choose once and episode links will open there next time.';
    }

    document.querySelectorAll('.episode-entry[data-episode-page]').forEach(function (entry) {
      var page = entry.getAttribute('data-episode-page');
      var direct = platform ? entry.getAttribute('data-' + platform) : '';
      entry.querySelectorAll('[data-episode-link]').forEach(function (link) {
        if (direct) {
          link.href = direct;
          link.target = '_blank';
          link.rel = 'noopener';
          link.setAttribute('aria-label', 'Listen on ' + LABEL[platform]);
        } else {
          link.href = page;
          link.removeAttribute('target');
          link.removeAttribute('rel');
          link.setAttribute('aria-label', 'Read the show notes and transcript');
        }
      });
      var notes = entry.querySelector('[data-show-notes-link]');
      if (notes) notes.hidden = !direct;
    });
  }

  document.addEventListener('click', function (event) {
    var choice = event.target.closest('[data-listen-choice]');
    if (choice) {
      setPreference(choice.getAttribute('data-listen-choice'));
      return;
    }
    var link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('data-episode-link')) return;
    var platform = link.getAttribute('data-listen-platform') || platformFromHref(link.href);
    if (platform && (link.classList.contains('listen-btn') || link.hasAttribute('data-listen-platform'))) {
      setPreference(platform);
    }
  });

  applyPreference(getPreference());
})();
