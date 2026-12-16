// OGS site: small progressive enhancements. The page works without this file.
document.documentElement.classList.add('js');

// Mobile menu
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });

  window.matchMedia('(min-width: 1024px)').addEventListener('change', function (mq) {
    if (mq.matches) setOpen(false);
  });
})();

// Background videos (Home hero, Who we are photo band): pause/play button, and start paused for people who prefer reduced motion
document.querySelectorAll('.video-toggle').forEach(function (btn) {
  var video = btn.closest('section') && btn.closest('section').querySelector('video');
  if (!video) return;
  var label = btn.querySelector('.video-toggle-label');

  function setPaused(paused) {
    if (paused) { video.pause(); } else { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    btn.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? 'Play background video' : 'Pause background video';
  }

  btn.addEventListener('click', function () {
    setPaused(btn.getAttribute('aria-pressed') !== 'true');
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.removeAttribute('autoplay');
    setPaused(true);
  }
});

// Share the floating header's height with CSS: the first section of each page starts under it
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  function update() {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }
  update();
  window.addEventListener('resize', update);
})();

// Careers: filter roles by team and city
(function () {
  var roles = Array.prototype.slice.call(document.querySelectorAll('.role'));
  var pills = Array.prototype.slice.call(document.querySelectorAll('.pill[data-filter]'));
  if (!roles.length || !pills.length) return;
  var countEl = document.querySelector('[data-role-count]');
  var empty = document.querySelector('.roles-empty');
  var state = { team: 'all', city: 'all' };

  function apply() {
    var shown = 0;
    roles.forEach(function (role) {
      var teamOk = state.team === 'all' || role.dataset.team === state.team;
      var cityOk = state.city === 'all' || (' ' + role.dataset.city + ' ').indexOf(' ' + state.city + ' ') > -1;
      role.hidden = !(teamOk && cityOk);
      if (!role.hidden) shown++;
    });
    if (countEl) countEl.textContent = shown + (shown === 1 ? ' role' : ' roles');
    if (empty) empty.hidden = shown > 0;
  }

  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      var key = pill.dataset.filter;
      state[key] = pill.dataset.value;
      pills.forEach(function (p) {
        if (p.dataset.filter === key) p.setAttribute('aria-pressed', String(p === pill));
      });
      apply();
    });
  });
  apply();
})();

// Careers: the team list narrows the position list; "Apply" buttons pick both
(function () {
  var select = document.getElementById('f-role');
  var team = document.getElementById('f-team');
  if (!select) return;
  // every position, kept here so the list can be rebuilt for each team
  var all = Array.prototype.slice.call(select.options, 1).map(function (o) {
    return { text: o.text, team: o.getAttribute('data-team') };
  });
  function clearError(el) {
    el.removeAttribute('aria-invalid');
    var err = document.getElementById(el.id + '-err');
    if (err) err.textContent = '';
  }
  function fill(t) {
    var keep = select.value;
    while (select.options.length > 1) select.remove(1);
    all.forEach(function (p) {
      // a chosen team shows its own positions plus the general application
      if (!t || t === 'any' || p.team === t || p.team === 'any') select.add(new Option(p.text, p.text));
    });
    select.value = keep;
    if (select.value !== keep) select.value = '';
  }
  if (team) team.addEventListener('change', function () { fill(team.value); });
  document.querySelectorAll('[data-apply]').forEach(function (link) {
    link.addEventListener('click', function () {
      var match = all.filter(function (p) { return p.text === link.dataset.apply; })[0];
      if (team && match) { team.value = match.team; clearError(team); fill(match.team); }
      select.value = link.dataset.apply;
      clearError(select);
    });
  });
})();

// Careers: application form (resume picker, validation)
// NOT CONNECTED YET: replace the submit handler with a real form backend that emails HR with the resume attached.
(function () {
  var form = document.querySelector('.apply-form');
  if (!form) return;
  var fileInput = form.querySelector('#f-resume');
  var drop = form.querySelector('.file-drop');
  var dropText = form.querySelector('.file-drop-text');
  var dropTextDefault = dropText ? dropText.innerHTML : '';
  var status = form.querySelector('.form-status');
  var MAX = 5 * 1024 * 1024;
  var OK_TYPES = /\.(pdf|docx?)$/i;

  function setError(input, msg) {
    var err = document.getElementById(input.id + '-err');
    if (err) err.textContent = msg;
    if (input === fileInput) {
      drop.classList.toggle('is-invalid', !!msg);
    } else if (msg) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    if (msg && err) input.setAttribute('aria-describedby', err.id);
  }

  function checkFile() {
    var f = fileInput.files && fileInput.files[0];
    if (!f) { setError(fileInput, 'Please attach your resume.'); return false; }
    if (!OK_TYPES.test(f.name)) { setError(fileInput, 'Please attach a PDF, DOC or DOCX file.'); return false; }
    if (f.size > MAX) { setError(fileInput, 'This file is larger than 5 MB. Please attach a smaller file.'); return false; }
    setError(fileInput, '');
    return true;
  }

  function showFile() {
    var f = fileInput.files && fileInput.files[0];
    drop.classList.toggle('has-file', !!f);
    dropText.innerHTML = f ? '<strong></strong>' : dropTextDefault;
    if (f) dropText.querySelector('strong').textContent = f.name;
    if (f) checkFile();
  }

  fileInput.addEventListener('change', showFile);
  ['dragenter', 'dragover'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-dragover'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    drop.addEventListener(t, function () { drop.classList.remove('is-dragover'); });
  });
  drop.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files.length) {
      fileInput.files = e.dataTransfer.files;
      showFile();
    }
  });

  var messages = {
    'f-name': 'Please enter your full name.',
    'f-email': 'Please enter a valid email address.',
    'f-phone': 'Please enter your phone number.',
    'f-team': 'Please choose a team, or "Not sure yet".',
    'f-role': 'Please choose the position you are applying for.',
    'f-linkedin': 'Please enter a full web address, starting with https://',
    'f-consent': 'Please agree to the privacy policy so we can process your application.'
  };

  function checkField(input) {
    var ok = input.checkValidity();
    setError(input, ok ? '' : messages[input.id]);
    return ok;
  }

  Object.keys(messages).forEach(function (id) {
    var input = document.getElementById(id);
    if (!input) return;
    input.addEventListener(input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'blur', function () { checkField(input); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(messages).forEach(function (id) {
      var input = document.getElementById(id);
      if (input && !checkField(input) && !firstBad) firstBad = input;
    });
    if (!checkFile() && !firstBad) firstBad = fileInput;
    if (firstBad) {
      status.textContent = 'Please check the highlighted fields.';
      (firstBad === fileInput ? drop : firstBad).scrollIntoView({ block: 'center' });
      firstBad.focus({ preventScroll: true });
      return;
    }
    // Placeholder until the form backend is connected
    status.textContent = '[PLACEHOLDER: form backend] The form is complete, but it is not connected to HR email yet.';
  });
})();

// Contact page: enquiry form (validation, then the thank-you message)
// NOT CONNECTED YET: replace the success step with a real form backend that emails each enquiry to the right inbox.
(function () {
  var form = document.querySelector('.contact-form');
  if (!form) return;
  var status = form.querySelector('.form-status');
  var thanks = document.querySelector('.contact-thanks');
  var group = document.getElementById('c-help');
  var groupErr = document.getElementById('c-help-err');
  var boxes = group.querySelectorAll('input[type="checkbox"]');

  var messages = {
    'c-first': 'Please enter your first name.',
    'c-last': 'Please enter your last name.',
    'c-email': 'Please enter a valid work email address.',
    'c-company': 'Please enter your company name.',
    'c-website': 'Please enter a full web address, starting with https://',
    'c-country': 'Please choose your country.',
    'c-consent': 'Please agree to the privacy policy so we can respond to your enquiry.'
  };

  function checkField(input) {
    var ok = input.checkValidity();
    var err = document.getElementById(input.id + '-err');
    if (err) err.textContent = ok ? '' : messages[input.id];
    if (ok) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
    else { input.setAttribute('aria-invalid', 'true'); if (err) input.setAttribute('aria-describedby', err.id); }
    return ok;
  }

  function checkGroup() {
    var ok = Array.prototype.some.call(boxes, function (b) { return b.checked; });
    groupErr.textContent = ok ? '' : 'Please choose at least one area, or "Not sure yet".';
    group.classList.toggle('is-invalid', !ok);
    return ok;
  }

  Object.keys(messages).forEach(function (id) {
    var input = document.getElementById(id);
    if (!input) return;
    input.addEventListener(input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'blur', function () { checkField(input); });
  });
  Array.prototype.forEach.call(boxes, function (b) {
    b.addEventListener('change', function () { if (groupErr.textContent) checkGroup(); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(messages).forEach(function (id) {
      var input = document.getElementById(id);
      if (input && !checkField(input) && !firstBad) firstBad = input;
    });
    if (!checkGroup() && !firstBad) firstBad = boxes[0];
    if (firstBad) {
      status.textContent = 'Please check the highlighted fields.';
      firstBad.scrollIntoView({ block: 'center' });
      firstBad.focus({ preventScroll: true });
      return;
    }
    // Placeholder until the form backend is connected: show the thank-you message
    form.hidden = true;
    thanks.hidden = false;
    thanks.scrollIntoView({ block: 'center' });
    thanks.focus({ preventScroll: true });
  });
})();

// Footer year
(function () {
  var el = document.querySelector('[data-year]');
  if (el) el.textContent = new Date().getFullYear();
})();

// What we do cards on the Home page: open on hover, focus or tap
if (document.querySelector("[data-cards]")) {
  (function () {
    var list = document.querySelector('[data-cards]');
    var cards = Array.prototype.slice.call(list.querySelectorAll('.card'));
    var canHover = window.matchMedia('(hover: hover) and (min-width: 900px)');
    var timer;
  
    function setOpen(card) {
      cards.forEach(function (c) {
        var on = c === card;
        c.classList.toggle('is-open', on);
        c.querySelector('.card-face').setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      // tells the row which column to widen
      var i = cards.indexOf(card);
      if (i < 0) list.removeAttribute('data-open'); else list.setAttribute('data-open', String(i + 1));
    }
  
    cards.forEach(function (c) {
      var face = c.querySelector('.card-face');
      // hover opens after a short pause; moving to another card switches straight to it
      c.addEventListener('mouseenter', function () {
        if (!canHover.matches) return;
        clearTimeout(timer);
        timer = setTimeout(function () { setOpen(c); }, 120);
      });
      // tap or Enter/Space toggles
      face.addEventListener('click', function () {
        if (canHover.matches) setOpen(c);
        else setOpen(c.classList.contains('is-open') ? null : c);
      });
      // keyboard: focus opens, moving focus out of the card closes it
      c.addEventListener('focusin', function (e) { if (canHover.matches && e.target === face) setOpen(c); });
      c.addEventListener('focusout', function (e) { if (!c.contains(e.relatedTarget) && canHover.matches) setOpen(null); });
    });
  
    // the open card's final width, so its text can be laid out once and uncovered as it widens
    function measure() {
      var cs = getComputedStyle(list);
      var big = parseFloat(cs.getPropertyValue('--big')) || 2.6;
      var gap = parseFloat(cs.columnGap) || 16;
      list.style.setProperty('--open-w', ((list.clientWidth - 4 * gap) * big / (big + 4)) + 'px');
    }
    measure();
    window.addEventListener('resize', measure);

    // leaving the whole row closes the open card and the five return to equal widths
    list.addEventListener('mouseleave', function () {
      if (!canHover.matches) return;
      clearTimeout(timer);
      if (!list.contains(document.activeElement) || document.activeElement.classList.contains('card-face')) setOpen(null);
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(null); });
  })();
}

// Platforms logo strip on the Home page: pause / play button
(function () {
  var strip = document.querySelector('[data-marquee]');
  if (!strip) return;
  var btn = strip.querySelector('.marquee-toggle');
  var label = btn.querySelector('.sr-only');
  btn.addEventListener('click', function () {
    var paused = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(paused));
    strip.classList.toggle('is-paused', paused);
    label.textContent = paused ? 'Play the moving logos' : 'Pause the moving logos';
  });
})();

// Home: night-and-day map. Plays one day in 20 seconds: daylight moves across the
// dotted world, the clocks run along, and the two GDC pins pulse while on shift
// (8:00 am to 2:30 am IST). Pauses off screen, on the button, and for reduced motion.
(function () {
  var sec = document.querySelector('[data-reach]');
  if (!sec || !window.OGS_WORLD) return;
  var g = window.OGS_WORLD, cv = sec.querySelector('canvas'), ctx = cv.getContext('2d');
  var D = Math.PI / 180;
  function miller(lat) { return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * D)); }
  function imiller(y) { return (2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI) / D; }
  var ytop = miller(g.lat1), ys = g.step * D;
  var dots = g.dots.split(';').map(function (s) {
    var p = s.split(','), col = +p[0], row = +p[1];
    return { x: col + 0.5, y: row + 0.5, lo: (g.lon0 + col * g.step) * D, la: imiller(ytop - row * ys) * D,
             k: p[2] === 'N' ? 0 : p[2] === 'I' ? 2 : 1 };
  });
  function proj(lon, lat) { return { x: (lon - g.lon0) / g.step + 0.5, y: (ytop - miller(lat)) / ys + 0.5 }; }
  var pins = [proj(80.27, 13.08), proj(77.59, 12.97)]; // Chennai, Bengaluru

  // night and day colours for other land, USA and Canada, India
  var NIGHT = [[52, 47, 98], [64, 58, 120], [92, 62, 88]];
  var DAY = [[150, 146, 190], [226, 224, 242], [255, 196, 170]];
  function mix(a, b, t) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }

  // today's sun angle and UTC offsets (so daylight saving is right)
  var now = new Date();
  var doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  var DECL = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10)) * D;
  function offset(tz) {
    try {
      var f = function (z) { return Date.parse(now.toLocaleString('en-US', { timeZone: z })); };
      return Math.round((f(tz) - f('UTC')) / 60000);
    } catch (e) { return -300; }
  }
  var clocks = Array.prototype.map.call(sec.querySelectorAll('[data-clock]'), function (el) {
    var v = el.getAttribute('data-clock');
    return { el: el, off: /^-?\d+$/.test(v) ? +v : offset(v) };
  });
  var status = sec.querySelector('.reach-status'), statusText = status.querySelector('strong');
  function fmt(m) {
    m = ((m % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mm = Math.floor(m % 60);
    return (h % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h < 12 ? 'am' : 'pm');
  }

  var W, H, k, dpr;
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth; k = w / g.cols * dpr;
    cv.width = Math.round(w * dpr); cv.height = Math.round(g.rows * w / g.cols * dpr);
    W = cv.width; H = cv.height;
    if (cap) cap.hidden = Math.round(2.1 * k) >= 10 * dpr;
  }
  var cap = sec.querySelector('.reach-cap');
  var labelAt = proj(77.59, 4.5); // first label line sits in open water, south of Sri Lanka
  size(); window.addEventListener('resize', size);

  var lastShown = '';
  function draw(utc) {
    var sub = (12 - utc / 60) * 15 * D;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var cz = Math.sin(d.la) * Math.sin(DECL) + Math.cos(d.la) * Math.cos(DECL) * Math.cos(d.lo - sub);
      ctx.fillStyle = mix(NIGHT[d.k], DAY[d.k], Math.max(0, Math.min(1, (cz + 0.1) / 0.2)));
      ctx.beginPath(); ctx.arc(d.x * k, d.y * k, 0.36 * k, 0, Math.PI * 2); ctx.fill();
    }
    var ist = ((utc + 330) % 1440 + 1440) % 1440, on = ist >= 480 || ist < 150;
    var ph = (performance.now() / 2400) % 1;
    pins.forEach(function (p) {
      var px = p.x * k, py = p.y * k;
      if (on) {
        ctx.globalAlpha = (1 - ph) * 0.9; ctx.strokeStyle = '#F15A22'; ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath(); ctx.arc(px, py, 0.8 * k * (1 + 2.2 * ph), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = on ? '#F15A22' : '#7A4E6E';
      ctx.beginPath(); ctx.arc(px, py, 0.8 * k, 0, Math.PI * 2); ctx.fill();
    });
    // label in the open sea below and left of India, joined to the pins by a thin line;
    // too small to read on narrow screens, where the caption under the map shows instead
    var fs = Math.round(2.1 * k);
    if (fs >= 10 * dpr) {
      var lx = pins[1].x * k + 0.6 * k, top = pins[1].y * k + 1.4 * k, base = labelAt.y * k;
      ctx.strokeStyle = 'rgba(243,242,247,.55)'; ctx.lineWidth = dpr;
      ctx.beginPath(); ctx.moveTo(lx, top); ctx.lineTo(lx, base + fs * 1.25); ctx.stroke();
      ctx.font = '600 ' + fs + 'px Urbanist, sans-serif';
      ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('GDC Chennai', lx - 0.9 * k, base);
      ctx.fillText('GDC Bangalore', lx - 0.9 * k, base + fs * 1.2);
    }
    // text only changes once a minute of map time
    var key = Math.floor(utc) + (on ? 'y' : 'n');
    if (key !== lastShown) {
      lastShown = key;
      clocks.forEach(function (c) { c.el.textContent = fmt(utc + c.off); });
      statusText.textContent = on ? 'On shift' : 'Between shifts';
      status.classList.toggle('is-on', on);
    }
  }

  var LOOP = 20, START = 150; // starts at 2:30 am UTC, 8:00 am IST, when the day shift begins
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn = sec.querySelector('.reach-toggle'), label = btn.querySelector('.sr-only');
  var paused = reduced, visible = false, clock = 0, prev = null;
  // still view for reduced motion: 10:00 am Eastern
  if (reduced) { btn.setAttribute('aria-pressed', 'true'); label.textContent = 'Play the map'; clock = ((600 - clocks[1].off) - START + 1440) % 1440 / 1440 * LOOP; }
  btn.addEventListener('click', function () {
    paused = !paused;
    btn.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? 'Play the map' : 'Pause the map';
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
  } else { visible = true; }
  draw(START + clock / LOOP * 1440);
  function frame(t) {
    if (visible) {
      if (prev !== null && !paused) clock = (clock + (t - prev) / 1000) % LOOP;
      draw(START + clock / LOOP * 1440);
    }
    prev = t;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

// What we do hero diagram: pulses flow from each service into the hub, which answers with a ripple
// and sends a pulse back out to the other four. Pause button; stops off screen; none for reduced motion.
(function () {
  var map = document.querySelector('.svc-map');
  if (!map || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var C = 50, HUB = 15;
  var pts = [[50, 14], [84.24, 38.88], [71.16, 79.12], [28.84, 79.12], [15.76, 38.88]];
  var nodes = map.querySelectorAll('.svc-node');
  var spokes = map.querySelectorAll('.svc-spoke');
  var hub = map.querySelector('.svc-hub');
  var ripple = map.querySelector('.svc-ripple');
  var layer = map.querySelector('.svc-pulses');
  var btn = map.querySelector('.svc-toggle'), label = btn.querySelector('.sr-only');
  var STEP = 2600, IN = 0.38, HOLD = 0.5, OUT = 0.9;

  // five pulses (one in, four out), each a dot with a short trail
  var pulses = [];
  for (var k = 0; k < 5; k++) {
    var trail = document.createElementNS(NS, 'line'); trail.setAttribute('class', 'svc-trail');
    var dot = document.createElementNS(NS, 'circle'); dot.setAttribute('class', 'svc-pulse'); dot.setAttribute('r', '0.9');
    layer.appendChild(trail); layer.appendChild(dot);
    pulses.push({ dot: dot, trail: trail });
  }

  var nodeR = 5;
  function measure() {
    var d = map.querySelector('.svc-node-dot');
    if (d && map.offsetWidth) nodeR = d.offsetWidth / map.offsetWidth * 50;
  }
  measure();
  window.addEventListener('resize', measure);

  function ends(i) { // from the edge of node i to the edge of the hub
    var p = pts[i], dx = C - p[0], dy = C - p[1], len = Math.sqrt(dx * dx + dy * dy);
    var ux = dx / len, uy = dy / len;
    return [p[0] + ux * nodeR, p[1] + uy * nodeR, C - ux * HUB, C - uy * HUB];
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function place(pl, e, t, inward) { // t 0..1 along the spoke; inward = node to hub
    var a = inward ? t : 1 - t, b = Math.max(0, inward ? t - 0.22 : 1 - t + 0.22);
    b = Math.min(1, b);
    var x = e[0] + (e[2] - e[0]) * a, y = e[1] + (e[3] - e[1]) * a;
    var tx = e[0] + (e[2] - e[0]) * b, ty = e[1] + (e[3] - e[1]) * b;
    pl.dot.setAttribute('cx', x); pl.dot.setAttribute('cy', y);
    pl.trail.setAttribute('x1', tx); pl.trail.setAttribute('y1', ty);
    pl.trail.setAttribute('x2', x); pl.trail.setAttribute('y2', y);
    pl.dot.style.opacity = 1; pl.trail.style.opacity = 0.5;
  }
  function hide(pl) { pl.dot.style.opacity = 0; pl.trail.style.opacity = 0; }
  function set(list, i, on) { list[i].classList.toggle('is-live', on); }

  var idx = 0, next = null, stepStart = null, elapsed = 0, running = false, paused = false, visible = true, raf = 0;

  function frame(now) {
    if (stepStart === null) stepStart = now - elapsed;
    var t = (now - stepStart) / STEP;
    if (t >= 1) { // next service in turn, or the one the visitor points at
      idx = next !== null ? next : (idx + 1) % 5; next = null;
      stepStart = now; t = 0;
    }
    elapsed = now - stepStart;
    for (var i = 0; i < 5; i++) { set(spokes, i, false); set(nodes, i, false); }
    pulses.forEach(hide);
    ripple.style.opacity = 0;
    hub.classList.remove('is-pulse');

    if (t < IN) { // into the hub
      place(pulses[0], ends(idx), ease(t / IN), true);
      set(spokes, idx, true); set(nodes, idx, true);
    } else if (t < HOLD) { // the hub answers
      hub.classList.add('is-pulse');
      set(nodes, idx, true);
    }
    if (t >= IN && t < IN + 0.36) { // ripple round the hub
      var r = (t - IN) / 0.36;
      ripple.setAttribute('r', HUB + 9 * ease(r));
      ripple.style.opacity = 0.8 * (1 - r);
    }
    if (t >= HOLD && t < OUT) { // out to the other four
      var o = ease((t - HOLD) / (OUT - HOLD)), n = 1;
      for (var j = 0; j < 5; j++) {
        if (j === idx) continue;
        place(pulses[n++], ends(j), o, false);
        set(spokes, j, true);
        if (o > 0.92) set(nodes, j, true);
      }
    }
    raf = requestAnimationFrame(frame);
  }

  function update() {
    var go = !paused && visible;
    if (go && !running) { running = true; stepStart = null; raf = requestAnimationFrame(frame); }
    if (!go && running) { running = false; cancelAnimationFrame(raf); }
  }

  nodes.forEach(function (n, i) {
    n.querySelector('a').addEventListener('mouseenter', function () { if (i !== idx) next = i; });
    n.querySelector('a').addEventListener('focus', function () { if (i !== idx) next = i; });
  });

  btn.hidden = false;
  btn.addEventListener('click', function () {
    paused = !paused;
    btn.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? 'Play the animation' : 'Pause the animation';
    update();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; update(); }).observe(map);
  }
  // start once the lines have drawn in
  setTimeout(function () { update(); }, 1700);
})();

// What we do: Industries and How we start appear in turn each time the section scrolls into view
(function () {
  var section = document.querySelector('.wd-combo');
  if (!section || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  section.classList.add('is-ready');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && e.intersectionRatio >= 0.2) {
        section.classList.add('is-in');
      } else if (!e.isIntersecting) {
        section.classList.remove('is-in'); // fully out of view: reset so it plays again next time
      }
    });
  }, { threshold: [0, 0.2] });
  io.observe(section);
})();

// What we do: hero intro words appear one by one, then the services brighten in turn
(function () {
  var p = document.querySelector('.intro-reveal');
  if (!p || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var i = 0;
  function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = part;
          frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) { split(n); }
    });
  }
  split(p);
  var wordsDone = 0.35 + i * 0.045 + 0.4; // seconds until the last word has settled
  p.querySelectorAll('.hl').forEach(function (h, k) {
    h.style.setProperty("--hd", (wordsDone + k * 0.4) + "s");
  });
  p.classList.add('is-split');
})();

// Join us: Global Delivery Centres slideshow (one photo every 6 seconds; pause button; click a line to jump;
// pauses while off screen; for reduced-motion users it does not advance on its own)
(function () {
  var show = document.querySelector('.gdc-show');
  if (!show) return;
  var slides = show.querySelectorAll('.gdc-slide');
  var bars = show.querySelectorAll('.gdc-show-bars button');
  var caption = show.querySelector('.gdc-show-caption');
  var toggle = show.querySelector('.gdc-show-toggle');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 6000, i = 0, timer = null, userPaused = reduce, visible = true, started = 0, left = DUR;
  show.style.setProperty('--gdc-dur', DUR / 1000 + 's');

  function go(n) {
    slides[i].classList.remove('is-active');
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('is-active');
    bars.forEach(function (b, k) {
      b.classList.remove('is-active', 'is-done');
      if (k < i) b.classList.add('is-done');
    });
    void bars[i].offsetWidth; // restart the progress line
    bars[i].classList.add('is-active');
    caption.querySelector('.gdc-show-place').textContent = slides[i].dataset.place;
    caption.querySelector('.gdc-show-note').textContent = slides[i].dataset.note;
    caption.classList.remove('is-changing'); void caption.offsetWidth; caption.classList.add('is-changing');
    left = DUR; schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (userPaused || !visible) return;
    started = Date.now();
    timer = setTimeout(function () { go(i + 1); }, left);
  }
  function hold() { clearTimeout(timer); left = Math.max(0, left - (Date.now() - started)); }
  function setPaused(p) {
    userPaused = p;
    show.classList.toggle('is-paused', p || !visible);
    toggle.setAttribute('aria-pressed', String(p));
    toggle.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
    if (p) hold(); else schedule();
  }
  bars.forEach(function (b, k) { b.addEventListener('click', function () { go(k); }); });
  toggle.addEventListener('click', function () { setPaused(!userPaused); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      show.classList.toggle('is-paused', userPaused || !visible);
      if (visible) schedule(); else hold();
    }, { threshold: 0.2 }).observe(show);
  }
  setPaused(userPaused);
  if (!userPaused) { bars[0].classList.add('is-active'); }
})();

// Hero title: letters rise one by one, then an orange rule draws in (Who we are)
(function () {
  var h = document.querySelector('.title-reveal');
  if (!h || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var text = h.textContent.trim(), n = 0;
  h.setAttribute('aria-label', text);
  h.innerHTML = '';
  text.split(' ').forEach(function (word, w) {
    if (w) h.appendChild(document.createTextNode(' '));
    var ww = document.createElement('span');
    ww.className = 'tl-word'; ww.setAttribute('aria-hidden', 'true');
    word.split('').forEach(function (ch) {
      var s = document.createElement('span');
      s.className = 'tl'; s.style.setProperty('--i', n++); s.textContent = ch;
      ww.appendChild(s);
    });
    h.appendChild(ww);
  });
  h.style.setProperty('--rule-delay', (0.15 + n * 0.055 + 0.5) + 's');
  h.classList.add('is-split');
})();

// Videos with data-loop-end restart at that second instead of playing to the end
// (Home hero: the last 1.8 seconds of the clip show a "Canada" map label, so the loop skips them)
document.querySelectorAll('video[data-loop-end]').forEach(function (v) {
  var end = parseFloat(v.dataset.loopEnd);
  if (!end) return;
  function check(now, meta) {
    var t = meta ? meta.mediaTime : v.currentTime;
    if (t >= end) { v.currentTime = 0; if (v.paused === false) v.play(); }
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(check);
  }
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(check);
  else v.addEventListener('timeupdate', function () { check(); });
});

// Home hero headline: split into words for the load rise and the travelling heartbeat
(function () {
  var h = document.querySelector('.hero-beat');
  if (!h || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var i = 0;
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span');
          s.className = 'hw'; s.style.setProperty('--i', i++); s.textContent = part;
          frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) { split(n); }
    });
  })(h);
  h.classList.add('is-split');
})();
