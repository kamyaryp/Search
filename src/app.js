(function () {
  'use strict';
  var root = document.documentElement;
  var phone = document.querySelector('.phone');
  var field = document.querySelector('.field');
  var query = document.querySelector('.query');
  var input = document.getElementById('q');
  var caret = document.querySelector('.caret');
  var list = document.querySelector('.suggest');
  var kb = document.querySelector('.kb');
  var callout = kb.querySelector('.callout');
  var preds = [].slice.call(kb.querySelectorAll('.pred'));
  var ICONS = window.ICONS;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ZWNJ = '‌';

  /* ---------------- the Figma frame, scaled to 92.593 % of the window's height ---------------- */
  var scale = 1;
  function fit() {
    scale = window.innerWidth <= 600 ? 1 : 0.92593 * window.innerHeight / 844;
    root.style.setProperty('--s', scale.toFixed(5));
    placeCaret();
  }
  window.addEventListener('resize', fit);

  /* ---------------- data ---------------- */
  /* recent searches, newest first. The chips on the idle page show the Figma five;
     the two cheese searches are older history that only surfaces while typing (686:4525). */
  var CHIPS = ['شیرکاکائو', 'چیپس سرکه‌نمکی', 'پفک', 'تن‌ماهی شیلتون', 'پنیر ورقه‌ای کاله'];
  var HISTORY = ['پنیر پگاه', 'پنیر کاله'].concat(CHIPS);
  /* query suggestions — order = rank */
  var CATALOG = [
    'پنیر تبریز', 'پنیر ورقه‌ای کاله', 'پنیر ورقه‌ای', 'پنیر گودا', 'پنیر لیقوان', 'پنیر خامه‌ای', 'پنیر پیتزا', 'پنیر سفید', 'پنیر چدار', 'پنیر گودا کاله',
    'شیر کم‌چرب', 'شیر پرچرب', 'شیرکاکائو', 'شیر بادام', 'شیر موز', 'شیرینی', 'شیر کم‌چرب ماهان',
    'تن‌ماهی', 'تن‌ماهی شیلتون', 'تن‌ماهی تحفه', 'تخم‌مرغ', 'تنقلات',
    'چیپس', 'چیپس سرکه‌نمکی', 'چیپس ساده', 'چیپس پیاز و جعفری', 'چای', 'چای کیسه‌ای',
    'پفک', 'پفک نمکی', 'پفک مینی', 'پاستیل', 'پودر کاکائو', 'پروشیک کاله', 'پروبستنی کاله',
    'ماست', 'ماست موسیر', 'ماست پرچرب', 'ماکارونی', 'مایونز',
    'کره حیوانی', 'کره بادام زمینی', 'کره بادام زمینی زومر', 'کیک', 'کالباس', 'کنسرو لوبیا',
    'اسپاگتی', 'اسپاگتی زر', 'آب معدنی', 'آبمیوه', 'ادویه',
    'روغن سرخ‌کردنی', 'روغن زیتون', 'رب گوجه‌فرنگی', 'برنج ایرانی', 'بستنی', 'بستنی کاله', 'بیسکویت',
    'نوشابه', 'نان تست', 'نوتلا', 'نودل', 'گرانولا', 'گرانولا اونا', 'قهوه فوری مونارچ', 'قند', 'سس کچاپ', 'سس مایونز کاله', 'سماق',
    'لبنیات', 'لایمون فرش', 'دستمال کاغذی', 'حوله کاغذی تنو', 'خامه', 'خرما', 'عسل', 'زیتون', 'سوسیس',
    /* names of the tappable tiles (previous purchases · best-selling categories) and their neighbours */
    'دستمال کاغذی کلین', 'دستمال کاغذی ۱۰۰ برگ', 'حوله کاغذی', 'حوله کاغذی تنو ۲ رول', 'تن‌ماهی شیلتون ۱۸۰ گرمی', 'سس کچاپ تند', 'سس کچاپ دلپذیر',
    'پنیر ورقه‌ای چدار کاله', 'پنیر ورقه‌ای چدار', 'پنیر ورقه‌ای چدار کاله ۱۸۰ گرمی', 'شیر کم‌چرب ماهان ۱ لیتری', 'اسپاگتی زر ۷۰۰ گرمی',
    'پروشیک کاله', 'پروشیک کاله وانیلی', 'پروشیک کاله کاکائویی', 'کره حیوانی پاستوریزه', 'پروبستنی کاله شکلاتی', 'لوازم پت', 'لوازم پت سگ و گربه',
    'نوشیدنی لایمون فرش', 'نوشیدنی گازدار', 'نوشیدنی انرژی‌زا', 'نوشیدنی', 'گرانولا اونا نوقا و فندق', 'نوشیدنی لایمون فرش لیمو و نعناع',
    'میوه و سبزی', 'میوه', 'سبزی خوردن', 'سیب قرمز', 'خواروبار', 'حبوبات', 'تنقلات شور', 'صبحانه', 'صبحانه آماده',
    'پروتئین', 'پروتئین وی', 'لبنیات پاستوریزه', 'دخانیات', 'افزودنی', 'افزودنی غذایی', 'لوازم پت', 'غذای خشک گربه', 'غذای سگ'
  ];
  /* v6.13: production vocabulary — every captured query and every autocomplete keyword (for the keyboard's predictions) */
  (function () { var D0 = window.DATA || {}; CATALOG = Object.keys(D0.queries || {}).concat(CATALOG);
    Object.keys(D0.ac || {}).forEach(function (k) { D0.ac[k][0].forEach(function (w) { CATALOG.push(w); }); }); })();
  CATALOG = CATALOG.filter(function (t, i) { return CATALOG.indexOf(t) === i; });
  var STORES = [
    'پنیر و لبنیات پونک', 'پنیر تبریز یوسف‌آباد', 'لبنیات سنتی ونک', 'شیرینی‌فروشی گل‌سرخ', 'سوپرمارکت شهرزاد', 'چای و قهوه پارسیان',
    'تره‌بار سعادت‌آباد', 'پروتئین ملل', 'میوه و سبزی ولیعصر', 'پت‌شاپ میاو', 'خواروبار فروشی امید', 'دخانیات مرکزی', 'کافه‌بازار جردن', 'نان‌وایی سنگک نارمک', 'ماهی و میگو دریا', 'آجیل و خشکبار تواضع'
  ];
  /* production shop names replace the made-up ones (fallback when a prefix wasn't captured) */
  if (window.DATA && window.DATA.shops && window.DATA.shops.length) STORES = window.DATA.shops.map(function (x) { return x.t; });

  /* ---------------- matching ---------------- */
  function norm(s) { return s.replace(/[‌‍]/g, ' ').replace(/\s+/g, ' ').trim().replace(/ي/g, 'ی').replace(/ك/g, 'ک'); }
  function matches(pool, q, max, skip) {
    var nq = norm(q), out = [], i, n;
    if (!nq) return out;
    for (i = 0; i < pool.length && out.length < max; i++) {               /* exact */
      if (norm(pool[i]) === nq && skip.indexOf(pool[i]) < 0 && out.indexOf(pool[i]) < 0) out.push(pool[i]);
    }
    for (i = 0; i < pool.length && out.length < max; i++) {               /* prefix */
      n = norm(pool[i]);
      if (n.indexOf(nq) === 0 && skip.indexOf(pool[i]) < 0 && out.indexOf(pool[i]) < 0) out.push(pool[i]);
    }
    for (i = 0; i < pool.length && out.length < max; i++) {               /* then any word's prefix */
      n = ' ' + norm(pool[i]);
      if (out.indexOf(pool[i]) < 0 && n.indexOf(' ' + nq) > 0 && skip.indexOf(pool[i]) < 0) out.push(pool[i]);
    }
    return out;
  }
  /* v6.13: the typing list comes from PRODUCTION's autocomplete (/v2/autocomplete), captured for every prefix of the
     captured queries: the longest captured prefix of what's typed gives the keywords (filtered to what's typed) and
     the shops; anything not covered falls back to the local catalog. */
  var AC = (window.DATA && window.DATA.ac) || {};
  function acFor(q) {
    var n = norm(q); if (!n) return null;
    for (var L = n.length; L >= 1; L--) {
      var e = AC[n.slice(0, L)]; if (!e) continue;
      var kw = L === n.length ? e[0] : e[0].filter(function (k) { return k.indexOf(n) === 0 || (' ' + k).indexOf(' ' + n) >= 0; });
      var sh = e[1].slice();
      if (L !== n.length) sh = sh.filter(function (i) { return norm(window.DATA.shops[i].t).indexOf(n) >= 0; });
      return { k: kw, s: sh, exact: L === n.length };
    }
    return null;
  }
  /* Figma «Search / Autocomplete» (4268:1868): a row of query chips (history matches, then production autocomplete
     keywords, then the local catalog), up to 4 product rows (captured production products that match, with their
     shelf), and up to 2 vendor rows (production autocomplete shops, else shops whose name matches) */
  function model(q) {
    var hist = matches(HISTORY, q, 2, []);
    var a = acFor(q);
    var chips = hist.slice();
    (a && a.k.length ? a.k : []).forEach(function (k) { if (chips.indexOf(k) < 0) chips.push(k); });
    if (chips.length < 6) matches(CATALOG, q, 8, chips).forEach(function (k) { if (chips.indexOf(k) < 0) chips.push(k); });
    chips = chips.slice(0, 8);
    var store = a && a.s.length ? a.s.slice(0, 2) : typeof vendorsFor === 'function' ? vendorsFor(q).slice(0, 2) : [];
    var prods = typeof prodFor === 'function' ? prodFor(q, 4) : [];
    if (!chips.length && !prods.length && !store.length && norm(q)) chips = [q.trim()];
    return { chips: chips, prods: prods, store: store };
  }

  /* ---------------- the suggestion list (keyed, FLIP-animated) ---------------- */
  var qchips = document.createElement('div');
  qchips.className = 'qchips'; qchips.dataset.k = 'qc|';
  function rowNode(kind, v) {
    var b = document.createElement('div');
    b.className = 'row ' + (kind === 'store' ? 'shop' : kind);   /* not «store»: that's the results carousel's class */
    b.setAttribute('role', 'button');
    b.dataset.k = kind + '|' + v;
    var D = window.DATA, I = window.IMGS || [];
    if (kind === 'prod') {
      var p = D.products[v];
      b.dataset.t = p[0];
      b.innerHTML = '<span class="pimg">' + (I[p[6]] ? '<img alt="" src="' + I[p[6]] + '">' : '') + '</span><span class="txt"><b></b><i></i></span>';   /* RTL: picture first = on the right */
      b.querySelector('b').textContent = fa(p[0]);
      b.querySelector('i').textContent = p[2] ? 'قفسه ' + p[2] : (D.shops[p[1]] || {}).t || '';
    } else {
      var sh = D.shops[v];
      b.dataset.t = sh.t;
      b.innerHTML = '<span class="slogo">' + (sh.logo != null && I[sh.logo] ? '<img alt="" src="' + I[sh.logo] + '">' : ICONS.fig['storefront-fill']) + '</span><span class="txt"><b></b></span>';
      b.querySelector('b').textContent = fa(sh.t);
    }
    return b;
  }
  function chipsFill(words) {
    var old = {};
    [].forEach.call(qchips.children, function (c) { old[c.dataset.q] = c; });
    var fresh = [];
    words.forEach(function (w) {
      var c = old[w];
      if (!c) { c = document.createElement('button'); c.className = 'chip qchip lit'; c.dataset.q = w; c.innerHTML = '<span></span>'; c.firstChild.textContent = w; fresh.push(c); }
      delete old[w];
      qchips.appendChild(c);
    });
    Object.keys(old).forEach(function (k) { old[k].remove(); });
    return fresh;
  }
  function render(animate) {
    var m = model(input.value);
    var items = [['qc', '']];
    m.prods.forEach(function (i) { items.push(['prod', i]); });
    if (m.prods.length && m.store.length) items.push(['div', 'a']);
    m.store.forEach(function (i) { items.push(['store', i]); });
    var freshChips = chipsFill(m.chips);

    var before = {}, old = {};
    [].forEach.call(list.children, function (el) { old[el.dataset.k] = el; before[el.dataset.k] = el.getBoundingClientRect().top; });
    var keep = {}, fresh = [];
    items.forEach(function (it) {
      var k = it[0] + '|' + it[1], el = old[k];
      if (!el) {
        if (it[0] === 'qc') el = qchips;
        else if (it[0] === 'div') { el = document.createElement('div'); el.className = 'divider'; el.dataset.k = k; }
        else el = rowNode(it[0], it[1]);
        if (it[0] !== 'qc') fresh.push(el);
      }
      keep[k] = 1;
      list.appendChild(el);                                               /* moves it into order */
    });
    Object.keys(old).forEach(function (k) { if (!keep[k]) old[k].remove(); });
    if (!animate || reduced) return;
    [].forEach.call(list.children, function (el) {
      var k = el.dataset.k;
      if (before[k] == null) return;
      var dy = (before[k] - el.getBoundingClientRect().top) / scale;
      if (Math.abs(dy) > .5) el.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.25,.8,.3,1)' });
    });
    freshChips.concat(fresh).forEach(function (el, i) {
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, delay: Math.min(i, 6) * 22, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' });
    });
  }

  list.addEventListener('click', function (e) {
    if (Date.now() - justDragged < 80) return;
    var row = e.target.closest('.row, .qchip');
    if (!row) return;
    setQuery(row.dataset.t || row.dataset.q); submit();
  });

  /* ---------------- states: idle · open (keyboard up) · typing (a query) ---------------- */
  var open = false;
  function setOpen(v) {
    if (v) hideResults();
    if (v) { try { input.focus({ preventScroll: true }); } catch (e) {} }
    if (open === v) return;
    open = v;
    phone.classList.toggle('open', v);
    if (!v) input.blur();
    run(); predict(); placeCaret();
  }
  function sync(animate) {
    var has = !!input.value;
    var was = phone.classList.contains('typing');
    field.classList.toggle('has-value', has);
    phone.classList.toggle('typing', has);
    if (has) { if (!was) list.scrollTop = 0; render(animate && was); }
    edge();
    run(); predict(); placeCaret(true);
  }
  function setQuery(text) {
    input.value = text;
    try { input.setSelectionRange(text.length, text.length); } catch (e) {}
    sync(true);
  }
  function submit() {
    var t = input.value.replace(/\s+/g, ' ').trim();
    if (!t) return;
    input.value = t;
    HISTORY = [t].concat(HISTORY.filter(function (h) { return h !== t; }));
    addChip(t);
    setOpen(false);
    sync(false);
    showResults(t);
  }
  function addChip(t) {
    var wrap = document.querySelector('.chips');
    var old = wrap.querySelector('.chip[data-q="' + t + '"]');
    if (old) old.remove();
    var c = document.createElement('button');
    c.className = 'chip lit'; c.dataset.q = t;
    c.innerHTML = '<span></span>';
    c.querySelector('span').textContent = t;
    wrap.insertBefore(c, wrap.firstChild);
    while (wrap.children.length > 5) wrap.lastChild.remove();
  }

  input.addEventListener('input', function () { hideResults(); sync(true); });
  phone.addEventListener('pointerdown', function (e) {
    if (open && !e.target.closest('.field, .kb')) setOpen(false);
  });
  input.addEventListener('focus', function () { setOpen(true); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') setOpen(false);
  });
  field.addEventListener('click', function (e) { if (!e.target.closest('.icon-btn')) setOpen(true); });

  document.querySelector('.chips').addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (chip) { setQuery(chip.dataset.q); submit(); }
  });
  /* previous purchases & best-selling categories: a tap searches for the tile's name (→ results) */
  var justDragged = 0;
  function searchFor(term, tile) {
    if (tile) tile.animate([{ transform: 'scale(.955)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.25,.8,.3,1)' });
    setOpen(false);
    setQuery(term);
    submit();
  }
  document.querySelector('.content').addEventListener('click', function (e) {
    if (Date.now() - justDragged < 80) return;
    var tile = e.target.closest('.product, .cat');
    if (tile && tile.dataset.q) searchFor(tile.dataset.q, tile);
  });

  /* back: leave the search (clear + keyboard down); on the idle page, replay the entrance */
  document.getElementById('back').addEventListener('click', function () {
    if (input.value || open || phone.classList.contains('show-results')) { hideResults(); input.value = ''; setOpen(false); sync(false); return; }
    phone.classList.remove('enter'); void phone.offsetWidth; phone.classList.add('enter');
    document.querySelector('.rail').scrollLeft = 0;
    document.querySelector('.content').scrollTop = 0;
  });
  document.getElementById('clear').addEventListener('click', function () { hideResults(); setOpen(true); setQuery(''); });
  document.getElementById('mic').addEventListener('click', function () { setOpen(true); });
  document.getElementById('go').addEventListener('click', function () { if (input.value.trim()) submit(); else setOpen(true); });

  /* ---------------- the caret ---------------- */
  /* a hidden mirror of the input measures the shaped text exactly */
  var mirror = document.createElement('span');
  mirror.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:500 15px/28px Digikala,system-ui,sans-serif;direction:rtl;right:0;top:0;pointer-events:none';
  query.appendChild(mirror);
  var idleT = 0;
  function placeCaret(typed) {
    var at = input.selectionStart, end = input.selectionEnd, n = input.value.length;
    var custom = open && at === end && at === n;
    query.classList.toggle('native-caret', open && !custom);
    caret.classList.toggle('on', custom);
    if (!custom) return;
    mirror.textContent = input.value;
    var W = input.clientWidth, w = input.value ? mirror.getBoundingClientRect().width / scale : 0;
    /* empty: the caret sits just right of the placeholder (in the gap before the arrow) so it never pushes it */
    var x = input.value ? Math.max(0, W - w - 2) : W + 1;
    caret.style.transform = 'translateX(' + x.toFixed(2) + 'px)';
    if (typed) {                                       /* solid while typing, then breathe */
      caret.classList.remove('idle');
      clearTimeout(idleT);
      idleT = setTimeout(function () { caret.classList.add('idle'); }, 450);
    } else caret.classList.add('idle');
  }
  document.addEventListener('selectionchange', function () { if (document.activeElement === input) placeCaret(); });

  /* ---------------- the keyboard ---------------- */
  function insert(text) {
    var s = input.selectionStart, e = input.selectionEnd;
    if (s == null) { s = e = input.value.length; }
    input.setRangeText(text, s, e, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function backspace() {
    var s = input.selectionStart, e = input.selectionEnd;
    if (s !== e) input.setRangeText('', s, e, 'end');
    else if (s > 0) input.setRangeText('', s - 1, s, 'end');
    else return;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function currentWord() {
    var before = input.value.slice(0, input.selectionStart == null ? input.value.length : input.selectionStart);
    var m = before.match(/[^\s]*$/);
    return { word: m ? m[0] : '', start: before.length - (m ? m[0].length : 0), before: before };
  }
  /* predictions: complete the word being typed, or the next word after a space */
  function predict() {
    var out = [], typed = '';
    if (open && input.value) {
      var cw = currentWord(), pool = HISTORY.concat(CATALOG, STORES);
      var head = norm(cw.before.slice(0, cw.start)), nw = norm(cw.word);
      var hw = head ? head.split(' ').length : 0;
      pool.forEach(function (p) {
        if (out.length >= 2) return;
        var np = norm(p);
        if (head && np.indexOf(head + ' ') !== 0) return;
        var src = p.split(/\s+/).filter(Boolean)[hw];            /* the next word, ZWNJ spelling kept */
        if (!src || norm(src).indexOf(nw) !== 0 || norm(src) === nw) return;
        if (out.indexOf(src) < 0) out.push(src);
      });
      typed = cw.word;
    }
    /* RTL bar: completion · «typed» · completion */
    var slots = typed ? [out[0], '«' + typed + '»', out[1]] : [out[0], out[1], ''];
    var words = typed ? [out[0], typed, out[1]] : [out[0], out[1], ''];
    preds.forEach(function (p, i) { p.firstChild.textContent = slots[i] || ''; p.dataset.w = words[i] || ''; });
    /* the bar only appears once two letters have been typed */
    kb.classList.toggle('nobar', input.value.replace(/[\s\u200c]/g, '').length < 2);
  }
  function usePrediction(w) {
    if (!w) return;
    var cw = currentWord();
    input.setSelectionRange(cw.start, input.selectionEnd);
    insert(w + ' ');
  }

  var held = null, repeatT = 0, repeatI = 0;
  function showCallout(key) {
    var k = key.getBoundingClientRect(), b = kb.getBoundingClientRect();
    var kw = k.width / scale, kx = (k.left - b.left) / scale, ky = (k.top - b.top) / scale;
    var cw = Math.round(kw * 1.62), ch = 50;
    var cx = Math.min(Math.max(kx + kw / 2 - cw / 2, 3), 390 - 3 - cw);
    callout.textContent = key.dataset.k;
    callout.style.cssText = 'left:' + cx + 'px;top:' + (ky - ch - 10) + 'px;width:' + cw + 'px;height:' + ch + 'px;--sl:' + (kx - cx) + 'px;--sw:' + kw + 'px';
    callout.classList.add('on');
  }
  function press(key) {
    if (key.dataset.k) return insert(key.dataset.k);
    switch (key.dataset.act) {
      case 'space': return insert(' ');
      case 'zwnj': return insert(ZWNJ);
      case 'go': return submit();
    }
  }
  kb.addEventListener('pointerdown', function (e) {
    var key = e.target.closest('.key, .pred');
    e.preventDefault();                                   /* keep the field's focus */
    if (!key) return;
    try { input.focus({ preventScroll: true }); } catch (er) {}
    held = key; key.classList.add('down');
    try { key.setPointerCapture(e.pointerId); } catch (er) {}
    if (key.dataset.k) showCallout(key);
    if (key.dataset.act === 'del') {
      backspace();
      repeatT = setTimeout(function () { repeatI = setInterval(backspace, 70); }, 420);
    }
  });
  function release(e, commit) {
    if (!held) return;
    var key = held; held = null;
    clearTimeout(repeatT); clearInterval(repeatI);
    key.classList.remove('down');
    callout.classList.remove('on');
    if (!commit || key.dataset.act === 'del') return;
    var r = key.getBoundingClientRect();
    if (e.clientX < r.left - 6 || e.clientX > r.right + 6 || e.clientY < r.top - 12 || e.clientY > r.bottom + 6) return;
    if (key.classList.contains('pred')) usePrediction(key.dataset.w); else press(key);
  }
  kb.addEventListener('pointerup', function (e) { release(e, true); });
  kb.addEventListener('pointercancel', function (e) { release(e, false); });
  kb.addEventListener('lostpointercapture', function (e) { if (held) release(e, false); });

  /* ---------------- placeholder ticker ---------------- */
  var track = document.querySelector('.ticker-track');
  var count = track.children.length - 1;      /* the last item repeats the first */
  var STEP = 36, at = 0, timer = 0;
  function place(move) {
    track.classList.toggle('move', move);
    track.style.transform = 'translateY(' + (-at * STEP) + 'px)';
  }
  track.addEventListener('transitionend', function () {
    if (at >= count) { at = 0; place(false); }
  });
  function run() {
    clearInterval(timer);
    if (reduced || document.hidden || input.value) return;
    timer = setInterval(function () { at += 1; place(true); }, 2400);
  }
  document.addEventListener('visibilitychange', run);

  /* ---------------- mouse drag on the rail (stays inside the phone) ---------------- */
  var rail = document.querySelector('.rail');
  var drag = null;
  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    drag = { x: e.clientX, left: rail.scrollLeft, moved: false };
  });
  function endDrag() {
    if (!drag) return;
    if (drag.moved) justDragged = Date.now();
    rail.classList.remove('dragging'); drag = null;
  }
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var f = phone.getBoundingClientRect();
    if (e.buttons === 0 || e.clientX < f.left || e.clientX > f.right || e.clientY < f.top || e.clientY > f.bottom) { endDrag(); return; }
    var dx = (e.clientX - drag.x) / scale;
    if (Math.abs(dx) > 4 && !drag.moved) { drag.moved = true; rail.classList.add('dragging'); }
    if (drag.moved) rail.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('blur', endDrag);
  document.documentElement.addEventListener('pointerleave', endDrag);

  /* ================= Search results (Figma 693:5729) =================
     Parent tabs = the activity types that have the item; child chips = that activity type's aisles
     (its shops' shelves); one carousel per shop. Data = production digikalajet.com search results. */
  var DATA = window.DATA, IMG = window.IMGS || [];
  var res = document.querySelector('.results');
  var tabsEl = res.querySelector('.tabs'), bar = res.querySelector('.tab-bar');
  var aislesEl = res.querySelector('.aisles'), storesEl = res.querySelector('.stores');
  var vmatchEl = res.querySelector('.vmatch'), noRes = res.querySelector('.noresult');
  /* products per shop (a vendor card / row only offers shops whose products we captured) */
  var SHOP_N = {};
  DATA.products.forEach(function (p) { if (p[7] !== 0) SHOP_N[p[1]] = (SHOP_N[p[1]] || 0) + 1; });
  /* the typing list's product rows: in-stock production products for what's typed, one per title, with a photo first */
  function prodFor(q, max) {
    if (!norm(q)) return [];
    var seen = {}, out = [], rest = [];
    lookup(q).forEach(function (i) {
      var p = DATA.products[i], k = norm(p[0]);
      if (p[7] === 0 || seen[k]) return; seen[k] = 1;
      (IMG[p[6]] ? out : rest).push(i);
    });
    return out.concat(rest).slice(0, max);
  }
  /* shops the query names (Figma «All with Vendor Matches»): production autocomplete's shops, else name matches */
  function vendorsFor(q) {
    var nq = norm(q), a = acFor(q), out = [];
    (a && a.exact ? a.s : []).forEach(function (i) { if (SHOP_N[i] && out.indexOf(i) < 0) out.push(i); });
    if (nq.length >= 2) DATA.shops.forEach(function (s, i) {
      if (out.length >= 6 || !SHOP_N[i] || out.indexOf(i) >= 0) return;
      if ((' ' + norm(s.t)).indexOf(' ' + nq) >= 0) out.push(i);
    });
    return out.slice(0, 6);
  }
  var CART = {};
  var R = { q: '', items: [], tab: '', aisle: '' };
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function money(rial) { return fa(Math.round(rial / 10).toLocaleString('en-US')).replace(/,/g, '٬'); }

  /* query → product indexes: the captured production result list when we have it,
     otherwise a word-prefix search over every captured product */
  var QK = {};
  Object.keys(DATA.queries).forEach(function (k) { QK[norm(k)] = DATA.queries[k]; });
  var TITLES = DATA.products.map(function (p) { return ' ' + norm(p[0]); });
  function lookup(q) {
    var nq = norm(q);
    if (QK[nq] && QK[nq].length) return QK[nq].slice();
    var hit = [];                                                            /* a category tile = an aisle */
    DATA.products.forEach(function (p, i) { if (p[2] && norm(p[2]) === nq) hit.push(i); });
    if (hit.length) return hit;
    DATA.shops.forEach(function (s, si) { if (norm(s.t) === nq) DATA.products.forEach(function (p, i) { if (p[1] === si) hit.push(i); }); });
    if (hit.length) return hit;                                              /* a shop row from the suggestions */
    var words = nq.split(' ').filter(Boolean), out = [];
    if (!words.length) return out;
    TITLES.forEach(function (t, i) {
      for (var w = 0; w < words.length; w++) if (t.indexOf(' ' + words[w]) < 0) return;
      out.push(i);
    });
    out.sort(function (a, b) { return TITLES[a].indexOf(' ' + words[0]) - TITLES[b].indexOf(' ' + words[0]); });
    if (out.length) return out;
    /* no product by that name: shops whose name has it (e.g. «سوپرمارکت») → their captured products */
    var hitShops = {};
    DATA.shops.forEach(function (s, si) { var n = ' ' + norm(s.t); if (words.every(function (w) { return n.indexOf(' ' + w) >= 0; })) hitShops[si] = 1; });
    DATA.products.forEach(function (p, i) { if (hitShops[p[1]]) out.push(i); });
    return out;
  }

  /* ---------------- springs (the presentation's: spring(t, freq = 1/response, zeta = damping)) ---------------- */
  function springAt(t, r, d) { if (t <= 0) return 0; var w0 = 2 * Math.PI / r, wd = w0 * Math.sqrt(1 - d * d);
    return 1 - Math.exp(-d * w0 * t) * (Math.cos(wd * t) + (d * w0 / wd) * Math.sin(wd * t)); }
  function springKF(r, d, dur, map) {                       /* sampled at 60 fps → a linear WAAPI track */
    var kf = [], n = Math.round(dur * 60);
    for (var i = 0; i <= n; i++) kf.push(map(i === n ? 1 : springAt(i / 60, r, d)));
    return kf;
  }
  var RISE_KF = {};
  function rise(el, delay, dist, r, d) {                    /* rise `dist` px + fade in, on a spring */
    var key = dist + '|' + r + '|' + d;
    if (!RISE_KF[key]) RISE_KF[key] = springKF(r, d, 1.2, function (k) {
      return { transform: 'translateY(' + (dist * (1 - k)).toFixed(2) + 'px)', opacity: Math.min(1, Math.max(0, k * 1.6)).toFixed(3) }; });
    return el.animate(RISE_KF[key], { duration: 1200, delay: delay * 1000, easing: 'linear', fill: 'backwards' });
  }
  /* ---------------- search → results: the page builds itself (v6.4) ----------------
     The previous page dissolves (0.14 s) while the results surface fades in; then, in reading order, top → bottom
     and right → left (RTL):
     · the tabs drop 10px and fade in, 22 ms apart, from 40 ms (the show glide's ease); the active bar grows from its
       centre once its tab has landed (from 180 ms);
     · the aisle chips rise 10px, 28 ms apart, from 110 ms;
     · each shop carousel rises 36px on the presentation's carousel spring (response .65, damping .82), 80 ms apart,
       from 170 ms — its logo pops (.6 → 1, spring .42 / .62) and its first cards follow right → left, 35 ms apart,
       18px (the teaser's CARD_STEP);
     · only what's on screen moves; everything below is simply there when you scroll to it. */
  function enterResults() {
    if (reduced) return;
    var tabs = [].slice.call(tabsEl.querySelectorAll('.tab'));
    tabs.forEach(function (t, i) {
      t.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 300, delay: 40 + i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
    var onI = Math.max(0, tabs.indexOf(tabsEl.querySelector('.tab.on')));
    bar.animate([{ opacity: 0, transform: (bar.style.getPropertyValue('--bar-x') || 'none') + ' scaleX(0)' }, { opacity: 1, transform: (bar.style.getPropertyValue('--bar-x') || 'none') + ' scaleX(1)' }],
      { duration: 380, delay: 180 + onI * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    [].forEach.call(aislesEl.children, function (c, i) { if (i < 6) rise(c, .11 + i * .028, 10, .5, .85); });
    [].forEach.call(vmatchEl.children, function (c, i) { if (i < 3) rise(c, .12 + i * .04, 14, .55, .82); });
    if (!noRes.hidden) rise(noRes, .08, 16, .55, .85);
    var H = res.clientHeight;
    [].forEach.call(storesEl.children, function (st, k) {
      if (st.offsetTop > H + 40) return;
      var t0 = .17 + k * .08;
      rise(st, t0, 36, .65, .82);
      var ava = st.querySelector('.store-ava');
      if (ava) ava.animate(springKF(.42, .62, 1, function (v) { return { transform: 'scale(' + (.6 + .4 * v).toFixed(4) + ')' }; }),
        { duration: 1000, delay: (t0 + .06) * 1000, easing: 'linear', fill: 'backwards' });
      [].slice.call(st.querySelectorAll('.card'), 0, 4).forEach(function (cd, j) { rise(cd, t0 + .035 * (j + 1), 18, .65, .82); });
    });
  }
  function showResults(q) {
    R.q = q; R.items = lookup(q).filter(function (i) { return DATA.products[i][7] !== 0; });
    /* parent tabs: activity types, by how many hits they have */
    var count = {};
    R.items.forEach(function (i) { var at = DATA.shops[DATA.products[i][1]].at; count[at] = (count[at] || 0) + 1; });
    var types = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; });
    R.types = types;
    R.tab = '';                             /* Figma Search «Results / All»: «همه» is selected first */
    R.aisle = '';
    tabsEl.querySelectorAll('.tab').forEach(function (t) { t.remove(); });
    [''].concat(types).forEach(function (at) {
      var b = document.createElement('button');
      b.className = 'tab'; b.dataset.at = at; b.style.setProperty('--i', tabsEl.querySelectorAll('.tab').length);
      b.innerHTML = '<span></span>';
      b.firstChild.textContent = at ? (DATA.types[at] || at) : 'همه';
      tabsEl.insertBefore(b, bar);
    });
    var tabsAll = tabsEl.querySelectorAll('.tab');
    tabsAll.forEach(function (t, k) { t.style.setProperty('--j', tabsAll.length - 1 - k); });
    phone.classList.add('show-results');
    phone.classList.toggle('empty', !R.items.length);
    noRes.hidden = !!R.items.length;
    res.scrollTop = 0; tabsEl.scrollLeft = 0; lastY = 0; acc = 0; tabsShow();
    nfArm();
    edge();
    paint(false);
    enterResults();
    B.searches++; B.filters = 0; B.adds = 0; B.deep = false; B.told = {};
    if (fbOn) { fbFold(true); fbSchedule(1.8); }
  }
  function hideResults() { phone.classList.remove('show-results', 'empty'); tabsShow(); edge(); if (typeof nfReset === 'function') nfReset(); }

  function inTab(i) { return !R.tab || DATA.shops[DATA.products[i][1]].at === R.tab; }
  function paint(animate) {
    /* tabs */
    var on = null;
    tabsEl.querySelectorAll('.tab').forEach(function (t) { var a = t.dataset.at === R.tab; t.classList.toggle('on', a); if (a) on = t; });
    placeBar(on, animate);
    /* aisles of the selected activity type, in its shelves' order */
    var pool = R.items.filter(inTab), seen = {};
    pool.forEach(function (i) { var a = DATA.products[i][2]; if (a) seen[a] = (seen[a] || 0) + 1; });
    var order = (R.tab ? DATA.aisles[R.tab] : DATA.allAisles) || [];
    var aisles = order.filter(function (a) { return seen[a]; });
    Object.keys(seen).forEach(function (a) { if (aisles.indexOf(a) < 0) aisles.push(a); });
    if (R.aisle && !seen[R.aisle]) R.aisle = '';
    aislesEl.innerHTML = '';
    if (aisles.length) aisles.forEach(function (a) {
      var c = document.createElement('button');
      c.className = 'aisle lit' + (a === R.aisle ? ' on' : ''); c.dataset.a = a;
      c.innerHTML = '<span></span>'; c.firstChild.textContent = a;
      aislesEl.appendChild(c);
    });
    /* one carousel per shop, in order of its first hit */
    var shops = [], by = {};
    pool.forEach(function (i) {
      var p = DATA.products[i];
      if (R.aisle && p[2] !== R.aisle) return;
      if (!by[p[1]]) { by[p[1]] = []; shops.push(p[1]); }
      by[p[1]].push(i);
    });
    storesEl.innerHTML = '';
    vmatchEl.innerHTML = '';
    if (!shops.length) { nf.hidden = true; return; }
    if (!R.tab && !R.aisle) vendorsFor(R.q).forEach(function (si) { vmatchEl.appendChild(vcardNode(si)); });
    dragScroll(vmatchEl);
    R.shops = shops;
    shops.forEach(function (si, k) { storesEl.appendChild(storeNode(si, by[si], k % 2 === 1)); });
    nf.hidden = false;
    nf.classList.toggle('after-terra', shops.length % 2 === 0);   /* last carousel is terra → one ground, no seam */
    if (animate && !reduced) [].forEach.call(storesEl.children, function (el, k) {
      if (k > 3) return;
      rise(el, k * .06, 16, .5, .85);                          /* a filter change: the carousels re-settle, shorter */
    });
  }
  function placeBar(t, animate) {
    if (!t) { bar.style.width = '0'; return; }
    var x = t.offsetLeft, w = t.offsetWidth;
    if (!animate) { bar.style.transition = 'none'; void bar.offsetWidth; }
    bar.style.width = w + 'px'; bar.style.setProperty('--bar-x', 'translateX(' + x + 'px)');
    if (!animate) { void bar.offsetWidth; bar.style.transition = ''; }
  }

  /* ---------------- end of results: «چیزی که میخواستی رو پیدا نکردی؟» ----------------
     The presentation's bot (its orb engine, red skin, verbatim) and the presentation's motion:
     · the bot pops up on the teaser's spring (response .42, damping .62 — one soft overshoot);
     · it starts talking and its bubble unfolds out of the tail's point (the prototype's 'pop' spring: response .46,
       damping .7; scale .2 → 1, opacity ×1.5);
     · the words surface one by one, 45 ms apart, 0.35 s each on EASE_OUT cubic-bezier(.22,1,.36,1);
     · the button rises 18px on the cards' rise spring (response .5, damping .78);
     · then a quizzical tilt ('confused'), and back to neutral, its eyes following the pointer.
     Played once per search, when the card is 40 % in view. */
  var nf = document.querySelector('.nf'), nfHost = nf.querySelector('.nf-host'), nfBot = nf.querySelector('.nf-bot'),
      nfSay = nf.querySelector('.nf-say'), nfWords = [].slice.call(nf.querySelectorAll('.nf-text .w')), nfBtn = nf.querySelector('.nf-btn');
  var orb = null, nfDone = false, nfTimers = [], nfAnims = [], nfRatio = 0;
  function nfCheck() {                                     /* the end card in view: play it, or dock the floating bot into it */
    if (!phone.classList.contains('show-results') || nf.hidden) return;
    if (!fbOn) { if (nfRatio >= .4) nfPlay(); return; }
    /* v6.12 — WHEN, as the user's search-assistant prototype (3-search-assistant.html): it moves to the card once
       the card's bot AND its bubble are fully on screen (their laid-out place, not their animated one); it goes back
       once the card's bot spot has dropped off the bottom again (hysteresis: no flicker at the edge). */
    var p = phone.getBoundingClientRect(), H = p.height / scale, lim = H - 12;
    var nfTop = (nf.getBoundingClientRect().top - p.top) / scale;       /* .nf itself never moves; its children's layout spots */
    var botTop = nfTop + nfBot.offsetTop, sayFoot = nfTop + nfSay.offsetTop + nfSay.offsetHeight;
    if (!docked && !moving && sayFoot <= lim) dock();
    else if (docked && !moving && botTop > lim) undock();
  }
  var dockY = 0;
  function fbHomeY() { var p = phone.getBoundingClientRect(); return (p.height / scale) - 32 - 32; }   /* the floating ball's centre (bottom 32, ball 64) */
  function springAnim(el, r, d, dur, delay, map) {          /* a spring sampled at 60 fps into a linear WAAPI track */
    var kf = [], n = Math.round(dur * 60);
    for (var i = 0; i <= n; i++) kf.push(map(i === n ? 1 : springAt(i / 60, r, d)));
    var a = el.animate(kf, { duration: dur * 1000, delay: delay * 1000, easing: 'linear', fill: 'both' });
    nfAnims.push(a); return a;
  }
  function newOrb(host) {                                  /* the presentation's engine, its configuration (skin red) */
    if (!window.makeOrbEngine) return null;
    var env = { performance: window.performance, Math: Math, ResizeObserver: window.ResizeObserver, IntersectionObserver: window.IntersectionObserver,
      requestAnimationFrame: window.requestAnimationFrame.bind(window), cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
      setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window) };
    var o = null;
    try { o = window.makeOrbEngine(env)(host, { initialState: 'neutral', skin: 'red', label: 'دستیار خرید', flip: false, sound: false, idleLife: true, tickle: true,
      followPointer: false, lookX: 0 }); }   /* it only reacts to the pointer ON it (tickle / tap) */
    catch (e) { return null; }
    /* gaze (v6.7, user: "mostly look forward, just sometimes to the right"): straight ahead; every 5–9 s a glance to the
       right for 1.1–1.8 s (the head's own smoothing eases it there and back) */
    (function glance() {
      setTimeout(function () {
        if (o && o.setLook) { o.setLook(.6); setTimeout(function () { o.setLook(0); glance(); }, 1100 + Math.random() * 700); }
      }, 5000 + Math.random() * 4000);
    })();
    return o;
  }
  function makeOrb() { if (!orb) orb = newOrb(nfHost); return orb; }
  function mood(m) { var o = (fbOn && docked && fbOrb) ? fbOrb : orb; if (o) o.setState(m); }   /* docked: the card speaks through the ONE floating bot */
  function nfArm() {                                       /* a new search: the card waits for its entrance */
    nfTimers.forEach(clearTimeout); nfTimers = [];
    nfAnims.forEach(function (a) { a.cancel(); }); nfAnims = [];
    nfDone = false; nfRatio = 0; nfReset(); nf.classList.remove('away');
    [nfBot, nfSay].forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); el.style.transform = ''; el.style.opacity = ''; el._y = 0; });
    if (fbOn) cardHiddenPose(); else if (!reduced) nf.classList.add('pre');
    mood('neutral');
  }
  function nfPlay(noPop) {                                  /* noPop: the floating bot has just flown in as this bot */
    if (nfDone) return; nfDone = true;
    if (!fbOn) makeOrb();                                   /* with the floating bot on, the card has no bot of its own */
    nf.classList.remove('pre');
    if (reduced) return;
    var at = function (s, fn) { nfTimers.push(setTimeout(fn, s * 1000)); };
    if (!noPop) springAnim(nfBot, .42, .62, 1.1, 0, function (k) { return { transform: 'scale(' + Math.max(0, k).toFixed(4) + ')' }; });
    var T_BUB = .32;
    at(T_BUB - .05, function () { mood('talking'); });
    springAnim(nfSay, .46, .7, 1.1, T_BUB, function (k) { return { transform: 'scale(' + (.2 + .8 * k).toFixed(4) + ')', opacity: Math.min(1, Math.max(0, k * 1.5)).toFixed(3) }; });
    nfWords.forEach(function (w, i) {
      nfAnims.push(w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: (T_BUB + .2 + .045 * i) * 1000, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
    });
    var T_END = T_BUB + .2 + .045 * nfWords.length + .35;
    springAnim(nfBtn, .5, .78, 1.1, T_BUB + .4, function (k) { return { transform: 'translateY(' + (18 * (1 - k)).toFixed(2) + 'px)', opacity: Math.min(1, Math.max(0, k * 1.4)).toFixed(3) }; });
    at(T_END + .15, function () { mood('confused'); });
    at(T_END + 1.6, function () { mood('neutral'); });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { nfRatio = e.isIntersecting ? e.intersectionRatio : 0; nfCheck(); }); },
      { root: res, threshold: [0, .15, .4, .7, 1] }).observe(nf);
  }
  nfBtn.addEventListener('click', function () {
    /* «جستجوی هوشمند» → digikalajet.com/jet-it/ (the link itself, new tab); the bot perks up as you go */
    mood('happy');
  });

  /* VendorRow (Figma Search 4268:2091): logo 48 · radius 12, title, and one Base/xSmall line —
     ★ rating · delivery time · delivery fee — with 2px dots (only what production gave for the shop) */
  function shopLogo(s, terra) {
    return s.logo != null && IMG[s.logo] ? '<img alt="" src="' + IMG[s.logo] + '">' + sharp(s.lr, 'h_200,w_200/format,webp/quality,q_80') : ICONS.fig['storefront-fill'];
  }
  function shopMeta(s) {
    var m = [];
    if (s.r) m.push('<span>' + ICONS.fig['star-12'] + fa(s.r) + '</span>');
    if (s.eta) m.push('<span>' + fa(s.eta) + ' دقیقه</span>');
    if (s.fee != null) m.push('<span>' + (s.fee ? 'ارسال ' + money(s.fee) + 'ت' : 'ارسال رایگان') + '</span>');
    return m.join('<span class="dot"></span>');
  }
  function storeNode(si, items, terra) {
    var s = DATA.shops[si];
    var el = document.createElement('section');
    el.className = 'store' + (terra ? ' terra' : '');
    el.innerHTML =
      '<div class="store-head"><div class="store-ava">' + shopLogo(s, terra) + '</div><div class="store-info"><h3></h3><div class="meta">' + shopMeta(s) +
      '</div></div></div><div class="cards"></div>' + actsHTML();
    el.dataset.si = si;
    el.querySelector('h3').textContent = fa(s.t);
    var cards = el.querySelector('.cards');
    items.slice(0, 16).forEach(function (i) { cards.appendChild(cardNode(i)); });
    dragScroll(cards);
    syncActs(el, false);
    return el;
  }
  /* v7.4 — under each carousel, the design system's ButtonGroup (Components 95:3443: medium, full width):
     nothing from this shop in the basket → «مشاهده همه» (ghost); something → «ادامه خرید» (primary, with the count) + «مشاهده همه». */
  function actsHTML() {
    return '<div class="sact"><button class="btn go"><span class="btn-in">' + ICONS.fig['basket-fill'] + '<span class="lbl">ادامه خرید</span><span class="n"></span></span></button>' +
      '<button class="btn ghost all"><span class="btn-in"><span class="lbl">مشاهده همه</span></span></button></div>';
  }
  function shopQty(si) {                                    /* everything of this shop in the basket, also from earlier searches */
    return Object.keys(CART).reduce(function (n, i) { return n + (DATA.products[i][1] === si ? CART[i] : 0); }, 0);
  }
  function syncActs(el, animate) {
    var q = shopQty(+el.dataset.si), box = el.querySelector('.sact'), go = box.querySelector('.go'), n = go.querySelector('.n');
    var was = +(n.dataset.q || 0);
    box.classList.toggle('has', q > 0);
    go.disabled = !q;
    n.dataset.q = q;
    if (!q || q === was) return;                            /* on the way out it keeps its last number */
    go.setAttribute('aria-label', 'ادامه خرید، ' + fa(q) + ' کالا در سبد');
    if (animate && was && !reduced) {
      var dir = q > was ? 'up' : 'down';
      n.innerHTML = '<b class="out out-' + dir + '">' + fa(was) + '</b><b class="in-' + dir + '">' + fa(q) + '</b>';
    } else n.innerHTML = '<b>' + fa(q) + '</b>';
  }
  /* VendorCard (4184:10317, compact): 260 wide, white, radius 16, p12; logo 44; title Prominent/xSmall; the same meta */
  function vcardNode(si) {
    var s = DATA.shops[si];
    var b = document.createElement('button');
    b.className = 'vcard'; b.dataset.q = s.t;
    b.innerHTML = '<div class="store-ava">' + shopLogo(s) + '</div><div class="store-info"><h3></h3><div class="meta">' + shopMeta(s) + '</div></div>';   /* RTL: logo on the right (4268:2085) */
    b.querySelector('h3').textContent = fa(s.t);
    return b;
  }
  vmatchEl.addEventListener('click', function (e) {
    if (Date.now() - justDragged < 80) return;
    var c = e.target.closest('.vcard');
    if (c) { c.animate([{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.25,.8,.3,1)' }); setQuery(c.dataset.q); submit(); }
  });
  /* v6.13 sharper images: the inline thumbnail shows at once; the production CDN's 400px (logos 200px) webp loads on top
     and fades in (no-referrer: the CDN serves it to any page). Offline, the thumbnail simply stays. */
  function sharp(path, proc) {
    if (!path) return '';
    return '<img class="hi" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="this.classList.add(\'on\')" src="' +
      DATA.cdn + path + '?x-oss-process=image/resize,m_lfit,' + proc + '">';
  }
  function cardNode(i) {
    var p = DATA.products[i];           /* [title, shop, aisle, sell, orig, pct, img, inStock] */
    var c = document.createElement('div');
    c.className = 'card'; c.dataset.i = i;
    var q = CART[i] || 0;
    c.innerHTML =
      '<div class="media"><div class="pthumb">' + (IMG[p[6]] ? '<img alt="" src="' + IMG[p[6]] + '">' : '') + sharp(p[8], 'h_400,w_400/format,webp/quality,q_80') + '</div>' +
        (p[5] ? '<span class="badge">-' + fa(p[5]) + ' ٪</span>' : '') +
        ctlHTML(q) + '</div>' +
      '<div class="details"><p class="title"></p><div class="price">' +
        '<div class="now"><span class="amt">' + money(p[3]) + ICONS.toman + '</span><span class="hl"></span></div>' +
        (p[4] > p[3] ? '<span class="was">' + money(p[4]) + '</span>' : '') +
      '</div></div>';
    c.querySelector('.title').textContent = fa(p[0]);
    return c;
  }

  /* ---- Counter (design-system Counter, float): add → added → (idle 1.5 s) → collapsed ----
     add: glass circle with the red plus. Tap → added: the pill expands (0.6 s expand spring) to «− qty +»,
     the red disc grows behind a white plus. After 1.5 s without a tap it collapses (0.4 s smart-animate)
     into a red 40 disc showing the quantity. Tap the collapsed disc → expands again. − to zero → add. */
  var IDLE = 1500, MAX = 10;
  function ctlState(q, open) { return !q ? 'add' : open ? (q >= MAX ? 'max' : 'added') : 'collapsed'; }
  function ctlHTML(q) {
    var s = ctlState(q, false);
    return '<div class="ctl" data-s="' + s + '">' +
      '<button class="inc" aria-label="' + (q ? 'تعداد: ' + fa(q) + ' — ویرایش' : 'افزودن به سبد') + '"></button>' +
      '<button class="dec" aria-label="کم کردن"></button>' +
      '<span class="surf"></span><span class="glass"></span>' +
      '<span class="clip"><span class="row2">' +
        '<span class="disc"><span class="disc-bg"></span><span class="disc-in">' +
          '<span class="p-ico">' + ICONS.add + '</span><span class="p-num">' + fa(q || 1) + '</span></span></span>' +
        '<span class="qty"><b>' + fa(q || 1) + '</b></span>' +
        '<span class="m-ico">' + ICONS.minus + '</span>' +
      '</span></span><span class="edge"></span></div>';
  }
  function setCtl(ctl, q, open, from) {
    var s = ctlState(q, open);
    ctl.dataset.s = s;
    ctl.querySelector('.inc').setAttribute('aria-label', q ? 'تعداد: ' + fa(q) + ' — ویرایش' : 'افزودن به سبد');
    if (q) ctl.querySelector('.p-num').textContent = fa(q);
    var box = ctl.querySelector('.qty');
    if (!q) return;
    if (from && from !== q && !reduced) {          /* roll the number: old out, new in */
      var dir = q > from ? 'up' : 'down';
      box.innerHTML = '<b class="out out-' + dir + '">' + fa(from) + '</b><b class="in-' + dir + '">' + fa(q) + '</b>';
    } else box.innerHTML = '<b>' + fa(q) + '</b>';
  }
  function arm(ctl) {
    clearTimeout(ctl._t);
    ctl._t = setTimeout(function () {
      var i = +ctl.closest('.card').dataset.i;
      if (CART[i]) setCtl(ctl, CART[i], false);
    }, IDLE);
  }
  storesEl.addEventListener('click', function (e) {
    var b = e.target.closest('.ctl > button');
    if (!b) return;
    var ctl = b.parentNode, card = ctl.closest('.card'), i = +card.dataset.i;
    var q = CART[i] || 0, s = ctl.dataset.s, next = q;
    if (b.classList.contains('inc')) {
      if (s === 'collapsed') { setCtl(ctl, q, true); arm(ctl); return; }   /* just expand */
      if (s === 'max') return;
      next = q + 1;
    } else next = Math.max(0, q - 1);
    CART[i] = next;
    setCtl(ctl, next, next > 0, q);
    if (next > q) { B.adds++; B.lastAdd = fa(DATA.products[i][0]).split(/\s+/).slice(0, 3).join(' '); fbMoment('add', 1.6); }
    if (next) arm(ctl); else clearTimeout(ctl._t);
    /* the same product in other carousels follows, closed */
    document.querySelectorAll('.card[data-i="' + i + '"] .ctl').forEach(function (c) { if (c !== ctl) setCtl(c, next, false); });
    syncActs(card.closest('.store'), true);
  });

  tabsEl.addEventListener('click', function (e) {
    var t = e.target.closest('.tab');
    if (!t || t.dataset.at === R.tab) return;
    R.tab = t.dataset.at; R.aisle = '';
    if (++B.filters >= 3) fbMoment('filters', 1.2);
    var y = res.scrollTop;
    paint(true);
    res.scrollTop = Math.min(y, 0);
    t.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  });
  aislesEl.addEventListener('click', function (e) {
    var a = e.target.closest('.aisle');
    if (!a) return;
    R.aisle = R.aisle === a.dataset.a ? '' : a.dataset.a;
    if (++B.filters >= 3) fbMoment('filters', 1.2);
    var x = aislesEl.scrollLeft;
    paint(true);
    aislesEl.scrollLeft = x;
  });

  /* mouse drag on the carousels, tabs and chips (divided by the frame's scale; ends at the frame's edge) */
  function dragScroll(el) {
    if (el._drag) return; el._drag = 1;
    var d = null;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.target.closest('.ctl')) return;
      d = { x: e.clientX, left: el.scrollLeft, moved: false };
    });
    function end() { if (!d) return; if (d.moved) justDragged = Date.now(); el.classList.remove('dragging'); d = null; }
    window.addEventListener('pointermove', function (e) {
      if (!d) return;
      var f = phone.getBoundingClientRect();
      if (e.buttons === 0 || e.clientX < f.left || e.clientX > f.right || e.clientY < f.top || e.clientY > f.bottom) return end();
      var dx = (e.clientX - d.x) / scale;
      if (Math.abs(dx) > 4 && !d.moved) { d.moved = true; el.classList.add('dragging'); }
      if (d.moved) el.scrollLeft = d.left - dx;
    });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', end);
  }
  dragScroll(tabsEl); dragScroll(aislesEl);

  /* tabs: hidden by the scroll itself, shown on the first deliberate scroll up.
     Down: the bar is pushed up 1:1 with the content (k = travelled / its height), glass and tabs thinning as it goes;
     when the scroll pauses mid-way (140 ms) it finishes the hide on its own — or slips back if it barely moved.
     Up: 16px of travel brings it back with the timed glide. Always shown in the first 56px. */
  var lastY = 0, acc = 0, ticking = false, tbK = 0, settleT = 0;
  function tbTravel() { return parseFloat(getComputedStyle(phone).getPropertyValue('--hdr')) + 56 || 172; }
  function setK(k) {
    tbK = Math.max(0, Math.min(1, k));
    phone.style.setProperty('--tb-k', tbK.toFixed(4));
    phone.style.setProperty('--tb-fade', Math.max(0, Math.min(1, (tbK - .45) / .45)).toFixed(4));   /* frosted until 45 %, then fades */
    phone.style.setProperty('--tb-tabs', Math.min(1, tbK * 4.3).toFixed(4));
  }
  function tabsShow() { clearTimeout(settleT); phone.classList.remove('tb-track', 'tabs-hidden'); setK(0); }
  function tabsHide() { clearTimeout(settleT); phone.classList.remove('tb-track'); phone.classList.add('tabs-hidden'); setK(1); }
  function tabsSettle() { if (tbK > 0 && tbK < 1) { if (tbK * tbTravel() < 20) tabsShow(); else tabsHide(); } }
  function tabsOnScroll() {
    ticking = false;
    var y = Math.max(0, res.scrollTop), dy = y - lastY; lastY = y;
    if (!B.deep && !B.adds && y > (res.scrollHeight - res.clientHeight) * .55 && y > 600) { B.deep = true; fbMoment('deep', .8); }
    if (OPT.fixedTabs) { if (tbK > 0 || phone.classList.contains('tabs-hidden')) tabsShow(); return; }   /* option: tabs stay */
    if (y < 56) { acc = 0; if (tbK > 0) tabsShow(); return; }
    if (Math.abs(dy) < 1) return;
    acc = (dy > 0) === (acc > 0) ? acc + dy : dy;              /* restart the count when the direction flips */
    if (dy > 0 && tbK < 1) {                                  /* pushed up with the content */
      phone.classList.add('tb-track');
      setK(tbK + Math.min(dy, y - 56) / tbTravel());           /* 1:1 with the content; CSS eases each step on the compositor */
      if (tbK >= 1) tabsHide();
      else { clearTimeout(settleT); settleT = setTimeout(tabsSettle, 120); }
    } else if (acc < -16 && (tbK > 0 || phone.classList.contains('tabs-hidden'))) tabsShow();
  }
  res.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { tabsOnScroll(); if (fbOn) nfCheck(); }); } }, { passive: true });
  /* ---------------- scroll-edge glass: the top area gets its glass once content passes under it ---------------- */
  function edge() {
    var el = phone.classList.contains('show-results') ? document.querySelector('.results')
           : phone.classList.contains('typing') ? document.querySelector('.suggest') : document.querySelector('.content');
    phone.classList.toggle('scrolled', el.scrollTop > 1);
  }
  ['.content', '.suggest', '.results'].forEach(function (q) { document.querySelector(q).addEventListener('scroll', edge, { passive: true }); });

  /* ---------------- start once the Digikala weights are in ---------------- */
  fit();
  window.READY = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    phone.classList.add('enter'); place(false); run(); placeCaret();
  });
  /* ---------------- floating assistant bot (option, off by default) ----------------
     Bottom left (32 / 32), ball 48. It pops in on the presentation's spring (.42 / .62) and, now and then, suggests
     the SMART SEARCH (digikalajet.com/jet-it/) in words that fit what the user sees and does:
     · what the results are (how many shops / activity types, too few hits);
     · what the user did (added something, kept switching tabs / aisles, scrolled far without adding, searched
       several things, an earlier search in the history).
     Behaviour moments speak soon after they happen (once each per search); otherwise a line every 11–16 s, never the
     same twice in a row. Motion as the presentation: talking while the bubble pops out of its tail (spring .46 / .7,
     scale .2 → 1) and the words surface 45 ms apart; then 'content'; after ~4 s it folds back toward the bot (0.18 s).
     A tap on the bot says the next line now; the bubble itself is the link. Quiet while the keyboard is up.
     When the end card comes into view, the bot FLIES INTO the card's bot (arc, 0.62 s, grows 48 → 72) and the card
     speaks; scrolling away, it flies back out. One bot at a time. */
  var fb = document.querySelector('.fbot'), fbBall = fb.querySelector('.fbot-ball'), fbHost = fb.querySelector('.fbot-host'),
      fbSay = fb.querySelector('.fbot-say'), fbText = fb.querySelector('.fbot-text');
  var fbOrb = null, fbOn = false, fbNext = 0, fbHide = 0, fbMood = 0, fbLast = '', fbAnim = null, fbSaid = {}, docked = false, flying = 0;
  var B = { searches: 0, filters: 0, adds: 0, lastAdd: '', deep: false, told: {} };   /* what the user did (this search: filters/adds/deep/told) */
  var POP_KF = springKF(.46, .7, 1, function (k) { return { transform: 'scale(' + (.2 + .8 * k).toFixed(4) + ')', opacity: Math.min(1, Math.max(0, k * 1.5)).toFixed(3) }; });
  var BALL_KF = springKF(.42, .62, 1.1, function (k) { return { transform: 'scale(' + Math.max(0, k).toFixed(4) + ')' }; });
  var SMART = 'جستجوی هوشمند';
  function fbMoodSet(m) { if (fbOrb) fbOrb.setState(m); }
  function inResults() { return phone.classList.contains('show-results') && R.shops && R.shops.length; }
  function fbLine(trigger) {
    var q = R.q, L = [];
    if (trigger === 'add' && B.lastAdd) return ['«' + B.lastAdd + '» رو برداشتی؛ بقیه‌ی لیستت رو بسپار به ' + SMART, 'happy'];
    if (trigger === 'filters') return ['دنبال چیز خاصی می‌گردی؟ ' + SMART + ' سریع‌تر پیداش می‌کنه', 'thinking'];
    if (trigger === 'deep') return ['چیزی چشمت رو نگرفت؟ با ' + SMART + ' دقیق‌ترش کنیم', 'content'];
    if (inResults()) {
      var n = R.shops.length, types = (R.types || []).length;
      if (n <= 2) L.push(['فقط ' + fa(n) + ' فروشگاه «' + q + '» داشت؛ با ' + SMART + ' جایگزینش رو پیدا کنم؟', 'sorry']);
      if (types >= 3) L.push(['«' + q + '» توی ' + fa(types) + ' دسته پیدا شد؛ ' + SMART + ' می‌فهمه منظورت کدومه', 'thinking']);
      L.push(['برای «' + q + '» از ' + fa(n) + ' فروشگاه نتیجه دارم؛ با ' + SMART + ' بگو دقیقاً چی می‌خوای', 'content']);
      if (B.searches >= 2) L.push(['چند تا چیز جستجو کردی؛ کل لیستت رو یه‌جا با ' + SMART + ' پیدا کنم؟', 'happy']);
      if (B.adds) L.push(['سبدت داره پر می‌شه! بقیه‌ی خریدت رو با ' + SMART + ' کامل کن', 'happy']);
    } else {
      var h = typeof HISTORY !== 'undefined' && HISTORY[0];
      L.push(['لیست خریدت رو بگو، با ' + SMART + ' یه‌جا پیداش می‌کنم', 'content']);
      if (h) L.push(['دوباره «' + h + '» می‌خوای؟ با ' + SMART + ' کنار بقیه‌ی خریدت پیداش کنم', 'wink']);
      if (B.searches >= 2) L.push(['امروز چند تا چیز گشتی؛ ' + SMART + ' همه رو با هم پیدا می‌کنه', 'happy']);
    }
    var fresh = L.filter(function (x) { return !fbSaid[x[0]]; });
    if (!fresh.length) { fbSaid = {}; fresh = L.filter(function (x) { return x[0] !== fbLast; }); }
    return (fresh.length ? fresh : L)[0];
  }
  function fbSchedule(s) { clearTimeout(fbNext); if (fbOn && !docked) fbNext = setTimeout(function () { fbSpeak(); }, s * 1000); }
  function fbFold(now) {
    clearTimeout(fbHide); clearTimeout(fbMood);
    if (fbSay.hidden) return;
    if (now || reduced) { if (fbAnim) fbAnim.cancel(); fbSay.hidden = true; return; }
    if (fbAnim) fbAnim.cancel();
    fbAnim = fbSay.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(-6px) scale(.15, .7)', opacity: 0 }],
      { duration: 180, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    fbAnim.onfinish = function () { fbSay.hidden = true; };
    fbMoodSet('neutral');
  }
  function fbSpeak(trigger) {
    if (!fbOn || docked || flying) return;
    if (phone.classList.contains('open') || document.hidden) { fbSchedule(3); return; }
    if (inResults() && nfRatio > .15) { fbSchedule(4); return; }   /* the end card is talking: don't talk over it */
    var pick = fbLine(trigger);
    fbLast = pick[0]; fbSaid[pick[0]] = 1;
    clearTimeout(fbHide); clearTimeout(fbMood);
    fbText.textContent = '';
    var ws = pick[0].split(/\s+/);
    ws.forEach(function (w, i) {
      if (i) fbText.appendChild(document.createTextNode(' '));
      var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = w;
      if ((w === 'جستجوی' && /^هوشمند/.test(ws[i + 1] || '')) || (/^هوشمند/.test(w) && ws[i - 1] === 'جستجوی')) sp.classList.add('hl');
      fbText.appendChild(sp);
    });
    fbSay.hidden = false;
    fbMoodSet('talking');
    if (!reduced) {
      if (fbAnim) fbAnim.cancel();
      fbAnim = fbSay.animate(POP_KF, { duration: 1000, easing: 'linear', fill: 'both' });
      [].forEach.call(fbText.children, function (w, i) {
        w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 200 + 45 * i, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      });
    }
    var talk = .2 + .045 * fbText.children.length + .35;
    fbMood = setTimeout(function () { fbMoodSet(pick[1]); }, talk * 1000);
    fbHide = setTimeout(function () { fbFold(); }, (talk + 3.6) * 1000);
    fbSchedule(talk + 3.6 + 11 + Math.random() * 5);
  }
  function fbMoment(kind, delay) {                          /* a behaviour moment: say it soon, once per search */
    if (!fbOn || B.told[kind]) return;
    B.told[kind] = 1;
    clearTimeout(fbNext);
    fbNext = setTimeout(function () { fbFold(true); fbSpeak(kind); }, (delay || 1) * 1000);
  }
  function ballHome() { fbBall.style.transform = 'none'; }
  function setBot(on) {
    fbOn = on;
    phone.classList.toggle('bot-on', on);
    clearTimeout(fbNext);
    if (on) {
      if (!fbOrb) fbOrb = newOrb(fbHost);
      docked = false; fbBall.classList.remove('docked'); fbBall.style.opacity = '';
      if (phone.classList.contains('show-results')) cardHiddenPose();
      if (!reduced) { var a = fbBall.animate(BALL_KF, { duration: 1100, easing: 'linear' }); ballHome(); a.onfinish = null; }
      else ballHome();
      nfCheck();
      fbSchedule(1.4);
    } else {
      fbFold(true); var wasDocked = docked; nfReset(); fbBall.style.transform = 'scale(0)';
      if (wasDocked || nfDone) { makeOrb(); go(nfBot, { s: 1, y: 0, o: 1 }, 0, 'linear'); go(nfSay, { s: 1, y: 0, o: 1 }, 0, 'linear'); }
      nfCheck();
    }
  }
  /* ---------------- THE HAND-OFF (v6.12) — exactly the user's search-assistant prototype ----------------
     No flight. One beat between two places, so it reads as the same character moving, not two things swapping:
       1. the floating bubble folds back into its tail (ease-in, 0.18 s)                          (t 0)
       2. the floating bot tucks away — shrinks to .3, sinks 6px, fades (ease-in, 0.24 s)          (t 90 ms)
       3. the SAME bot (its canvas is moved, so mood and look carry over) rises into the card's
          spot with one small overshoot — scale .35 → 1, 14px up (the 'birth' spring .42 / .74)    (t 260 ms)
       4. only then its bubble unfolds out of the tail (the 'pop' spring .46 / .7), the words
          surface 45 ms apart, the button rises; happy → talking → neutral                         (t 430 ms)
     The way back is the same, mirrored: the card's bubble folds (0.18 s), its bot tucks (s .35, +14px, 0.23 s,
     from 70 ms), the bot is back in its corner on the birth spring at 240 ms. Every step animates from wherever
     it is (live computed transform / opacity), so reversing mid-way never jumps. */
  var moving = false, hoTimers = [];
  function linearSpring(r, d) {                            /* a spring as a CSS linear() easing + its duration */
    var D = Math.min(1.6, Math.max(.35, r * (d >= .9 ? 1.6 : 2.4))), n = 40, pts = [];
    for (var i = 0; i <= n; i++) pts.push((i === n ? 1 : springAt(i / n * D, r, d)).toFixed(4));
    return { e: 'linear(' + pts.join(',') + ')', d: Math.round(D * 1000) };
  }
  var SP_BIRTH = linearSpring(.42, .74), SP_POP = linearSpring(.46, .7), SP_BTN = linearSpring(.5, .78);
  var EASE_IN = 'cubic-bezier(.4,0,1,1)';
  function go(el, to, dur, ease, delay) {                   /* from where it is now to `to` {s, y, o}, then hold */
    var cs = getComputedStyle(el), fromT = cs.transform, fromO = +cs.opacity;
    el.getAnimations().forEach(function (a) { a.cancel(); });
    var tf = 'translateY(' + to.y + 'px) scale(' + to.s + ')';
    el._y = to.y; el.style.transform = tf; el.style.opacity = to.o;
    if (reduced) return;
    el.animate([{ transform: fromT, opacity: fromO }, { transform: tf, opacity: to.o }],
      { duration: dur, delay: delay || 0, easing: ease, fill: 'backwards' });
  }
  function later(ms, fn) { hoTimers.push(setTimeout(fn, ms)); }
  function hostToCard() { nfBot.appendChild(fbHost); fbHost.classList.add('in-card'); }
  function hostHome() { if (fbHost.parentNode !== fbBall) fbBall.appendChild(fbHost); fbHost.classList.remove('in-card'); }
  function cardHiddenPose() {                               /* with the floating bot on, the card waits empty */
    nf.classList.remove('pre');
    go(nfBot, { s: .35, y: 14, o: 0 }, 0, 'linear'); go(nfSay, { s: .2, y: 0, o: 0 }, 0, 'linear');
  }
  function cardSay(delay) {                                 /* the bubble, its words and the button — after the bot is in place */
    go(nfSay, { s: 1, y: 0, o: 1 }, SP_POP.d, SP_POP.e, delay);
    if (reduced) return;
    nfWords.forEach(function (w, i) { w.getAnimations().forEach(function (a) { a.cancel(); });
      w.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: delay + 200 + 45 * i, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); });
    nfBtn.getAnimations().forEach(function (a) { a.cancel(); });
    nfBtn.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: SP_BTN.d, delay: delay + 400, easing: SP_BTN.e, fill: 'backwards' });
  }
  function dock() {
    docked = true; moving = true; hoTimers.forEach(clearTimeout); hoTimers = [];
    clearTimeout(fbNext); fbFold();                                             /* 1 */
    go(fbBall, { s: .3, y: 6, o: 0 }, 240, EASE_IN, 90);                        /* 2 */
    later(260, function () {                                                    /* 3 */
      hostToCard(); nfDone = true;
      go(nfBot, { s: 1, y: 0, o: 1 }, SP_BIRTH.d, SP_BIRTH.e, 0);
      fbMoodSet('happy');
      cardSay(170);                                                             /* 4 */
      later(380, function () { fbMoodSet('talking'); });
      later(1200, function () { fbMoodSet('neutral'); moving = false; nfCheck(); });
    });
  }
  function undock() {
    docked = false; moving = true; hoTimers.forEach(clearTimeout); hoTimers = [];
    go(nfSay, { s: .2, y: 0, o: 0 }, 180, EASE_IN, 0);
    go(nfBot, { s: .35, y: 14, o: 0 }, 230, EASE_IN, 70);
    later(240, function () {
      hostHome(); fbMoodSet('neutral');
      go(fbBall, { s: 1, y: 0, o: 1 }, SP_BIRTH.d, SP_BIRTH.e, 0);
      later(500, function () { moving = false; nfCheck(); fbSchedule(3); });
    });
  }
  function nfReset() {
    hoTimers.forEach(clearTimeout); hoTimers = []; moving = false;
    if (docked || fbHost.parentNode !== fbBall) { docked = false; hostHome(); }
    fbBall.getAnimations().forEach(function (a) { a.cancel(); });
    fbBall.style.opacity = '';
    if (fbOn) fbBall.style.transform = 'none';
  }
  fbBall.addEventListener('click', function () { if (fbOn && !docked) { fbFold(true); fbSpeak(); } });

  /* ---------------- prototype options (top right of the window) ---------------- */
  var OPT_DEF = { waves: true, logos: true, aisleChips: false, fixedTabs: false, bot: false };
  var OPT = {};
  try { OPT = JSON.parse(localStorage.getItem('search-opts') || '{}') || {}; } catch (e) { OPT = {}; }
  Object.keys(OPT_DEF).forEach(function (k) { if (typeof OPT[k] !== 'boolean') OPT[k] = OPT_DEF[k]; });
  function applyOpt(k) {
    if (k === 'waves') phone.classList.toggle('no-waves', !OPT.waves);
    if (k === 'logos') phone.classList.toggle('no-logos', !OPT.logos);
    if (k === 'aisleChips') phone.classList.toggle('aisle-chips', OPT.aisleChips);
    if (k === 'fixedTabs' && OPT.fixedTabs) tabsShow();
    if (k === 'bot') setBot(OPT.bot);
  }
  var optsEl = document.querySelector('.opts');
  optsEl.querySelectorAll('input[data-opt]').forEach(function (inp) {
    var k = inp.dataset.opt; inp.checked = OPT[k]; applyOpt(k);
    inp.addEventListener('change', function () {
      OPT[k] = inp.checked; applyOpt(k);
      try { localStorage.setItem('search-opts', JSON.stringify(OPT)); } catch (e) {}
    });
  });
  var optsHead = optsEl.querySelector('.opts-head');
  if (window.matchMedia('(max-width: 600px)').matches) { optsEl.classList.add('closed'); optsHead.setAttribute('aria-expanded', 'false'); }
  optsHead.addEventListener('click', function () {
    var c = optsEl.classList.toggle('closed'); optsHead.setAttribute('aria-expanded', String(!c));
  });

  window.SEARCH = { setOpen: setOpen, setQuery: setQuery, submit: submit };   /* for tests / demos */
})();
