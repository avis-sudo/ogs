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

// Hero background video: pause/play button, and start paused for people who prefer reduced motion
(function () {
  var video = document.querySelector('.hero-video');
  var btn = document.querySelector('.video-toggle');
  if (!video || !btn) return;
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
})();

// Share the sticky header's height with CSS so the hero fills exactly one screen below it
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

// Careers: "Apply" buttons pick the role in the form
(function () {
  var select = document.getElementById('f-role');
  if (!select) return;
  document.querySelectorAll('[data-apply]').forEach(function (link) {
    link.addEventListener('click', function () {
      select.value = link.dataset.apply;
      select.removeAttribute('aria-invalid');
      var err = document.getElementById('f-role-err');
      if (err) err.textContent = '';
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
    'f-role': 'Please choose a role.',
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

// Footer year
(function () {
  var el = document.querySelector('[data-year]');
  if (el) el.textContent = new Date().getFullYear();
})();
