/* Kal Crush: latest YouTube Shorts.
   assets/shorts.json is refreshed every 2 hours by a GitHub Action (.github/workflows/shorts.yml).
   The big phone plays the newest Short (muted, looping); the grid shows the next four. */
(function () {
  var sec = document.getElementById('youtube');
  if (!sec) return;
  var phone = sec.querySelector('.yt-phone'), grid = sec.querySelector('.shorts');
  var RAW = 'https://raw.githubusercontent.com/mohdirtazajaveed/kalcrush/main/assets/shorts.json';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PLAY = '<span class="yt-ico"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg></span>';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function thumb(id) { return 'https://i.ytimg.com/vi/' + id + '/oardefault.jpg'; }
  function url(id) { return 'https://www.youtube.com/shorts/' + id; }
  function fixThumbs(root) {
    root.querySelectorAll('img[data-yt]').forEach(function (img) {
      img.onerror = function () { img.onerror = null; img.src = 'https://i.ytimg.com/vi/' + img.getAttribute('data-yt') + '/hqdefault.jpg'; };
    });
  }

  function render(list) {
    if (!list || !list.length) return;
    var top = list[0];
    if (phone && phone.getAttribute('data-short') !== top.id) setPhone(top);
    if (grid && grid.getAttribute("data-ids") !== list.slice(1, 5).map(function (s) { return s.id; }).join()) {
      grid.setAttribute("data-ids", list.slice(1, 5).map(function (s) { return s.id; }).join());
      grid.innerHTML = list.slice(1, 5).map(function (s) {
        return '<a class="short" href="' + url(s.id) + '" target="_blank" rel="noopener"><span class="thumb"><img data-yt="' + s.id + '" src="' + thumb(s.id) +
          '" alt="" loading="lazy" width="360" height="640">' + PLAY + '</span><span class="meta"><span class="game">' + esc(s.game) +
          '</span><span class="cap">' + esc(s.title) + '</span></span></a>';
      }).join('');
      fixThumbs(grid);
    }
  }

  // ---- big phone: poster first, then the real Short once the section is near the screen
  var frame = null, playing = false, muted = true, visible = false;
  function send(func, args) {
    if (frame && frame.contentWindow) frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
  }
  function setPhone(s) {
    phone.setAttribute('data-short', s.id);
    var poster = phone.querySelector('.poster'), open = phone.querySelector('.open');
    poster.setAttribute('data-yt', s.id); poster.src = thumb(s.id);
    open.href = url(s.id); open.setAttribute('aria-label', 'Watch on YouTube: ' + s.title);
    if (frame) { frame.remove(); frame = null; phone.classList.remove('playing'); playing = false; if (visible) load(); }
  }
  function load() {
    if (frame || reduce || !phone) return;
    var id = phone.getAttribute('data-short');
    frame = document.createElement('iframe');
    frame.title = 'Latest Kal Crush Short';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.setAttribute('tabindex', '-1');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&loop=1&playlist=' + id +
      '&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    frame.onload = function () {
      frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'kc-short', channel: 'widget' }), '*');
    };
    phone.querySelector('.screen').insertBefore(frame, phone.querySelector('.open'));
  }
  addEventListener('message', function (e) {
    if (!frame || e.source !== frame.contentWindow) return;
    var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; }
    if (d && d.info && d.info.playerState === 1 && !playing) { playing = true; phone.classList.add('playing'); }
  });
  if (phone) {
    fixThumbs(phone);
    var btn = phone.querySelector('.sound');
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      muted = !muted;
      if (muted) send('mute'); else { send('unMute'); send('setVolume', [80]); send('playVideo'); }
      phone.classList.toggle('unmuted', !muted);
      btn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) { load(); send('playVideo'); } else send('pauseVideo');
      }, { rootMargin: '250px 0px' }).observe(phone);
    } else load();
  }

  // ---- fetch the newest list (GitHub copy updates first; the site copy is the backup)
  function get(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  var bust = '?h=' + Math.floor(Date.now() / 6e5);
  get(RAW + bust).catch(function () { return get('/assets/shorts.json' + bust); })
    .then(function (d) { render(d && d.shorts); }).catch(function () {});
})();
