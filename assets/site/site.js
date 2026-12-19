/* 原一景的 AI 课 · 站点交互 v2.1（无依赖）
   首页：揭示/顶栏/数字滚动/进度环/搜索/筛选/继续学习
   单集页：进度/台词跟随（只滚台词框，不滚整页）/按句跳转（无 Range 服务自动 blob 换源）/方法卡复制 */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'yyj-ai-course-v1';

  /* ---------- 顶栏 ---------- */
  var topbar = $('.topbar');
  function onScroll() { if (topbar) topbar.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- 滚动揭示 ---------- */
  function initReveal() {
    var els = $$('[data-reveal]');
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add('in'); }); }, 2200);
  }

  /* ---------- 数字滚动 ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = (el.getAttribute('data-dec') | 0);
    if (reduce) { el.textContent = target.toFixed(dec); return; }
    var t0 = null, dur = 900;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * e).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 本地进度（与旧站同 key，旧数据可继承） ---------- */
  function loadStore() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function saveStore(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function epState(d, id) {
    if (!d.eps) d.eps = {};
    if (!d.eps[id]) d.eps[id] = { watched: false, practice: { text: '', checks: [], done: false } };
    if (!d.eps[id].practice) d.eps[id].practice = { text: '', checks: [], done: false };
    if (!d.eps[id].practice.checks) d.eps[id].practice.checks = [];
    return d.eps[id];
  }

  /* ---------- 首页 ---------- */
  function initHome() {
    var store = loadStore();
    $$('.ep-card[data-id]').forEach(function (c) {
      var st = store.eps && store.eps[c.getAttribute('data-id')];
      if (st && st.watched) c.classList.add('watched');
    });
    $$('[data-stage-ids]').forEach(function (card) {
      var ids = card.getAttribute('data-stage-ids').split(','), done = 0;
      ids.forEach(function (id) { if (store.eps && store.eps[id] && store.eps[id].watched) done++; });
      var pct = ids.length ? Math.round(done / ids.length * 100) : 0;
      var ring = $('.ring', card), lbl = $('.sc-prog', card);
      if (ring) { ring.style.setProperty('--p', pct); var b = $('b', ring); if (b) b.textContent = pct + '%'; }
      if (lbl) lbl.textContent = '已看 ' + done + '/' + ids.length;
      if (pct === 100) card.classList.add('done');
    });
    $$('.long-item[data-id]').forEach(function (a) {
      var st = store.eps && store.eps[a.getAttribute('data-id')];
      if (st && st.watched) { a.classList.add('watched'); var d = $('.li-dur', a); if (d) d.textContent = '✓ 已学'; }
    });
    var resume = $('[data-resume]');
    if (resume) {
      var cards = $$('.ep-card[data-id]'), next = null, doneN = 0;
      cards.forEach(function (c) { var id = c.getAttribute('data-id'); if (store.eps && store.eps[id] && store.eps[id].watched) doneN++; else if (!next) next = c; });
      var label = resume.getAttribute('data-resume');
      if (doneN > 0 && next) {
        resume.setAttribute('href', next.getAttribute('href'));
        resume.innerHTML = '继续学 · ' + next.getAttribute('data-label') + ' <span class="arr">→</span>';
      } else if (label === 'long') resume.setAttribute('href', 'lessons/L01.html');
    }
    var tot = $('[data-total-progress]');
    if (tot) {
      var w = 0; $$('.ep-card[data-id]').forEach(function (c) { var st = store.eps && store.eps[c.getAttribute('data-id')]; if (st && st.watched) w++; });
      tot.textContent = w;
    }
  }

  /* ---------- 首页筛选 ---------- */
  function initFilters() {
    var chips = $$('.chip[data-filter]'); if (!chips.length) return;
    var cards = $$('.ep-card[data-stage]'), note = $('.empty-note'), info = $('[data-filter-info]');
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        var f = ch.getAttribute('data-filter');
        chips.forEach(function (x) { x.classList.toggle('on', x === ch); });
        var shown = 0;
        cards.forEach(function (c) {
          var ok = f === 'all' || c.getAttribute('data-stage') === f;
          c.classList.toggle('hide', !ok); if (ok) { c.classList.add('in'); shown++; }
        });
        if (note) note.style.display = shown ? 'none' : 'block';
        if (info) info.textContent = '当前显示 ' + shown + ' 集';
      });
    });
  }

  /* ---------- 首页搜索 ---------- */
  function initSearch() {
    var input = $('#q'), box = $('#searchResults'); if (!input || !box || !window.SEARCH_INDEX) return;
    var data = window.SEARCH_INDEX, act = -1;
    var norm = function (s) { return (s || '').toLowerCase(); };
    function render(list, q) {
      act = -1;
      if (!list.length) { box.innerHTML = '<div class="sr-empty">没有找到「' + q.replace(/[<>&]/g, '') + '」相关的课，换个词试试。</div>'; box.classList.add('open'); return; }
      box.innerHTML = list.map(function (r) { return '<a href="' + r.u + '"><span class="sr-tag">' + r.k + '</span><span>' + r.t + '</span></a>'; }).join('');
      box.classList.add('open');
    }
    function run() {
      var q = input.value.trim(); if (!q) { box.classList.remove('open'); return; }
      var k = norm(q), hit = [];
      for (var i = 0; i < data.length && hit.length < 9; i++) if (norm(data[i].t).indexOf(k) !== -1 || norm(data[i].d).indexOf(k) !== -1) hit.push(data[i]);
      render(hit, q);
    }
    input.addEventListener('input', run);
    input.addEventListener('focus', function () { if (input.value.trim()) run(); });
    input.addEventListener('keydown', function (e) {
      var items = $$('a', box);
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); act = Math.min(items.length - 1, act + 1); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); act = Math.max(0, act - 1); }
      else if (e.key === 'Enter') { var go = items[act] || items[0]; if (go) { e.preventDefault(); location.href = go.getAttribute('href'); } return; }
      else if (e.key === 'Escape') { box.classList.remove('open'); input.blur(); return; }
      items.forEach(function (a, i) { a.classList.toggle('act', i === act); });
    });
    doc.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.search')) box.classList.remove('open'); });
  }

  /* ---------- 单集页 ---------- */
  function initLesson() {
    var L = window.__LESSON; if (!L) return;
    var video = $('#video'), lines = $$('.tl[data-t]'), chaps = $$('.chaps button[data-t]');
    var tbox = $('#transcript'), tHint = $('.ph-note[data-tip]');
    var store = loadStore();
    function state() { return epState(store, L.id); }
    var lng = L.kind === 'long';

    /* —— 标记已看完/已学完 —— */
    var mark = $('#markDone');
    function paintMark() {
      if (!mark) return;
      var on = !!state().watched;
      mark.classList.toggle('on', on);
      mark.setAttribute('aria-pressed', on ? 'true' : 'false');
      mark.innerHTML = on ? (lng ? '✓ 已学完这一节' : '✓ 已看完这一集') : (lng ? '标记为已学完这一节' : '标记为已看完这一集');
    }
    if (mark) mark.addEventListener('click', function () { var s = state(); s.watched = !s.watched; saveStore(store); paintMark(); });
    paintMark();

    /* —— 只滚台词框内部，绝不滚整页；鼠标在台词上不抢滚动 —— */
    var lastIdx = -1, curChap = -1, hoverBox = false;
    if (tbox) {
      tbox.addEventListener('mouseenter', function () { hoverBox = true; });
      tbox.addEventListener('mouseleave', function () { hoverBox = false; });
      tbox.addEventListener('touchstart', function () { hoverBox = true; }, { passive: true });
      tbox.addEventListener('touchend', function () { setTimeout(function () { hoverBox = false; }, 2500); }, { passive: true });
    }
    function keepLineVisible(el) {
      if (!tbox || hoverBox || tbox.scrollHeight <= tbox.clientHeight + 8) return;
      var br = tbox.getBoundingClientRect(), er = el.getBoundingClientRect();
      var top = er.top - br.top + tbox.scrollTop;
      var want = Math.max(0, Math.min(tbox.scrollHeight - tbox.clientHeight, top - tbox.clientHeight / 2 + er.height / 2));
      if (Math.abs(want - tbox.scrollTop) < 26) return;
      try { tbox.scrollTo({ top: want, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { tbox.scrollTop = want; }
    }
    function setActive(idx, follow) {
      if (idx < 0 || idx >= lines.length) return;
      if (idx === lastIdx) return;
      if (lastIdx >= 0 && lines[lastIdx]) lines[lastIdx].classList.remove('on');
      lines[idx].classList.add('on'); lastIdx = idx;
      if (follow) keepLineVisible(lines[idx]);
      var ct = +lines[idx].getAttribute('data-t'), ci = 0;
      for (var j = 0; j < chaps.length; j++) { if (+chaps[j].getAttribute('data-t') <= ct + 0.15) ci = j; else break; }
      if (ci !== curChap) { chaps.forEach(function (b, k) { b.classList.toggle('on', k === ci); }); curChap = ci; }
    }

    /* —— 按句跳转：整段取成本页 blob 再换源（1–5MB/集，任何服务器都能稳定 seek） —— */
    var sourceEl = video && video.querySelector('source');
    var srcUrl = (sourceEl && sourceEl.src) || (video && video.currentSrc) || '';
    var pendingSeek = null, gate = Promise.resolve();
    function setHint(t) { if (tHint) tHint.textContent = t; }
    if (video && srcUrl && window.fetch && /^https?:/i.test(srcUrl)) {
      setHint('正在载入本集视频（载入后可按句跳转）…');
      gate = fetch(srcUrl).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.blob();
      }).then(function (b) {
        var u = URL.createObjectURL(b), wasPlaying = false;
        try { wasPlaying = !video.paused; } catch (e) {}
        video.src = u; video.load();
        return new Promise(function (res) {
          video.addEventListener('loadedmetadata', function () {
            setHint('点一句，视频跳到那一句');
            if (pendingSeek != null) {
              try { video.currentTime = pendingSeek; } catch (e) {}
              pendingSeek = null;
              if (wasPlaying) { var pp = video.play(); if (pp && pp.catch) pp.catch(function () {}); }
            }
            res();
          }, { once: true });
          setTimeout(res, 8000);
        });
      }).catch(function () { setHint('点一句，视频跳到那一句'); });
    }
    function doSeek(t, autoplay) {
      function fire() {
        try { video.currentTime = t; } catch (e) {}
        if (autoplay) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      }
      if (video.readyState >= 1) fire();
      else { video.addEventListener('loadedmetadata', fire, { once: true }); }
    }
    function seek(t) {
      if (!video) return;
      // 立刻高亮目标句，不等 seek 完成（防止先闪回第 1 句）
      var tgt = -1;
      for (var i = 0; i < lines.length; i++) { if (+lines[i].getAttribute('data-t') <= t + 0.01) tgt = i; else break; }
      if (tgt >= 0) setActive(tgt, true);
      pendingSeek = t;
      gate.then(function () { var want = pendingSeek; pendingSeek = null; if (want != null) doSeek(want, true); });
    }
    lines.forEach(function (el) {
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button');
      el.addEventListener('click', function () { seek(+el.getAttribute('data-t')); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seek(+el.getAttribute('data-t')); } });
    });
    chaps.forEach(function (el) { el.addEventListener('click', function () { seek(+el.getAttribute('data-t')); }); });

    /* —— 播放跟随：seeking 期间冻结高亮 —— */
    function onTime() {
      if (!video || !lines.length || video.seeking) return;
      var ct = video.currentTime, idx = 0;
      for (var i = 0; i < lines.length; i++) { if (+lines[i].getAttribute('data-t') <= ct + 0.15) idx = i; else break; }
      setActive(idx, !video.paused);
    }
    if (video) {
      video.addEventListener('timeupdate', onTime);
      video.addEventListener('seeked', onTime);
      video.addEventListener('ended', function () { var s = state(); if (!s.watched) { s.watched = true; saveStore(store); paintMark(); } });
    }

    /* —— 练习卡 / 作业打勾 —— */
    $$('.chk-item input[data-i]').forEach(function (cb) {
      var i = +cb.getAttribute('data-i'); if (state().practice.checks.indexOf(i) !== -1) cb.checked = true;
      cb.addEventListener('change', function () {
        var s = state(), arr = s.practice.checks, k = arr.indexOf(i);
        if (cb.checked && k === -1) arr.push(i);
        if (!cb.checked && k !== -1) arr.splice(k, 1);
        s.practice.done = $$('.chk-item input').every(function (x) { return x.checked; });
        saveStore(store);
      });
    });

    /* —— 方法卡复制 —— */
    $$('.copy-btn[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-copy');
        function ok() {
          btn.classList.add('ok'); var old = btn.textContent; btn.textContent = '✓ 已复制';
          setTimeout(function () { btn.classList.remove('ok'); btn.textContent = old; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(function () { legacyCopy(text, ok); });
        else legacyCopy(text, ok);
      });
    });
    function legacyCopy(text, done) {
      var ta = doc.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); done(); } catch (e) {}
      doc.body.removeChild(ta);
    }
  }

  /* ---------- 旧 hash 兼容 ---------- */
  function legacyHash() {
    var h = location.hash || '';
    var m = h.match(/^#\/ep\/(\d+)/);
    if (m) { location.replace('lessons/' + m[1].padStart(2, '0') + '.html'); return; }
    if (/^#\/labs/.test(h)) { location.replace('labs.html' + h.replace(/^#\/labs\/?/, '#lab-')); }
  }

  function boot() {
    initReveal();
    $$('[data-count]').forEach(countUp);
    initHome(); initFilters(); initSearch(); initLesson();
    legacyHash();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
