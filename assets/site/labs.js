/* 原一景的 AI 课 · 互动实验室（4 个实验，全部本地运行，无依赖） */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s) { return doc.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };

  /* ---------- 复制按钮（通用） ---------- */
  function copyText(text, btn) {
    function ok() {
      btn.classList.add('ok'); var old = btn.textContent; btn.textContent = '✓ 已复制';
      setTimeout(function () { btn.classList.remove('ok'); btn.textContent = old; }, 1500);
    }
    function legacy() {
      var ta = doc.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand('copy'); ok(); } catch (e) {}
      doc.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok).catch(legacy);
    else legacy();
  }

  /* ============================================================
     实验 01 · 提示词改写台
     ============================================================ */
  (function initPrompt() {
    var raw = $('#bRaw'), who = $('#bWho'), what = $('#bWhat'), how = $('#bHow');
    var out = $('#promptOut'), copyBtn = $('#bCopy'); if (!out) return;
    var badges = { who: $('.lb[data-k="who"]'), what: $('.lb[data-k="what"]'), how: $('.lb[data-k="how"]') };
    var samples = [
      { raw: '帮我做一份竞品分析', who: '部门例会，给领导拍板用', what: '做一张三家对比表，加三条结论', how: '一页纸，每条带出处，别超过三百字' },
      { raw: '帮我写个活动方案', who: '大一新生，入校第一周', what: '写清活动怎么玩、要谁配合、花多少钱', how: '一页纸分三块，不要写背景' },
      { raw: '帮我把会议录音整理一下', who: '项目组同事', what: '整理成待办：每件事写谁、何时前、交什么', how: '列表形式，只列已定和待办，没定的单独一段' },
      { raw: '帮我起个账号名', who: '刚毕业找工作的大学生', what: '五个名字加一句理由，名字要能看出是讲求职的', how: '每个不超过八个字，别用生僻字' },
    ];
    var si = 0;
    function v(el) { return (el.value || '').trim(); }
    function build() {
      var r = v(raw) || '（这里写你平时那句许愿）';
      var lines = ['【交代活儿】', r, ''];
      var map = [['who', '给谁看', v(who)], ['what', '要它干什么', v(what)], ['how', '形式与口吻', v(how)]];
      map.forEach(function (m) {
        var val = m[2] || '（没填，它会替你猜）';
        lines.push('- ' + m[1] + '：' + val);
        if (badges[m[0]]) badges[m[0]].classList.toggle('on', !!m[2]);
      });
      lines.push('', '先别急着写：先复述一遍你的理解，再动手。');
      var text = lines.join('\n');
      out.textContent = text;
      if (copyBtn) copyBtn.setAttribute('data-copy', text);
    }
    [raw, who, what, how].forEach(function (el) { if (el) el.addEventListener('input', build); });
    var btn = $('#bBuild');
    if (btn) btn.addEventListener('click', function () {
      build();
      out.style.transition = 'none'; out.style.background = '#fff7d9';
      requestAnimationFrame(function () { out.style.transition = 'background .8s'; out.style.background = '#fff'; });
    });
    var sm = $('#bSample');
    if (sm) sm.addEventListener('click', function () {
      si = (si + 1) % samples.length;
      raw.value = samples[si].raw; who.value = samples[si].who; what.value = samples[si].what; how.value = samples[si].how;
      build();
      out.style.background = '#fff7d9'; setTimeout(function () { out.style.background = '#fff'; }, 420);
    });
    build();
  })();

  /* ============================================================
     实验 02 · 出处核对室
     ============================================================ */
  (function initSource() {
    var opts = $$('#srcOpts .opt'), fb = $('#srcFb'); if (!opts.length) return;
    var FB = {
      A: { ok: false, html: '<b>「甲」还不行。</b>900 亿没有出处，还把「全国校园」的大范围套到学校门口这一件事上——数字查不了，范围也越界了。再看看乙和丙。' },
      B: { ok: true, html: '<b>答对了。</b>人数来自招生办数据，68% 来自问卷原始表（还标了题号）；结论只说「需求存在、先试两周快闪」——每条都回得到原文，也没把话说大。这就是「有出处、能核对」。' },
      C: { ok: false, html: '<b>「丙」还不行。</b>「朋友说」「排长队」顶多是线索，没有数据也没有来源，不能当依据。再看看另外两条。' },
    };
    opts.forEach(function (o) {
      o.addEventListener('click', function () {
        var k = o.getAttribute('data-k');
        opts.forEach(function (x) { x.classList.remove('ok', 'no'); });
        o.classList.add(FB[k].ok ? 'ok' : 'no');
        fb.className = 'lab-feedback show ' + (FB[k].ok ? 'ok' : 'no');
        fb.innerHTML = FB[k].html;
      });
    });
  })();

  /* ============================================================
     实验 03 · 五步交付卡
     ============================================================ */
  (function initFive() {
    var ids = ['fWho', 'fWhat', 'fWhen', 'fMat', 'fStep', 'fFirst', 'fStd', 'fRed'];
    var el = {}, rows = $('#fiveRows'), copyBtn = $('#fCopy'); if (!rows) return;
    ids.forEach(function (k) { el[k] = $('#' + k); });
    var presets = [
      { fWho: '部门例会', fWhat: '一张三家对比表＋三条结论', fWhen: '明天中午', fMat: '三份官网页面和一份报价单', fStep: '定字段、逐家填、写结论', fFirst: '只列对比表的字段给我看', fStd: '每条结论带出处', fRed: '不许编数字、不许改原文件' },
      { fWho: '带新生的学长学姐', fWhat: '一份《第一周常见问题》清单', fWhen: '周五前', fMat: '学院新生手册和上周答疑群记录', fStep: '先归并问题、再写答案、最后标出要谁补', fFirst: '先把问题归成五类给我看', fStd: '每条答案都能在手册里找到依据', fRed: '不许自己编流程、不许承诺没定的事' },
      { fWho: '评审老师', fWhat: '一页纸的项目进展：做完了什么、卡在哪、下一步', fWhen: '下周一早上', fMat: '这两周的周报和三次会议纪要', fStep: '先列三条进展、再列两个卡点、最后一句要支持', fFirst: '只写三点进展，每点带一个数字', fStd: '超过材料的事一句不写', fRed: '不许替老师下判断、不许夸大数字' },
    ];
    var pi = 0;
    function v(k) { return (el[k] && el[k].value || '').trim() || '＿＿'; }
    function render() {
      var r = [
        '交付物：给' + v('fWho') + '，交' + v('fWhat') + '，' + v('fWhen') + '前要。',
        '材料：只用' + v('fMat') + '。',
        '步骤：先让它列步骤，推荐：' + v('fStep') + '。',
        '分步：第一步先做：' + v('fFirst') + '。',
        '标准：' + v('fStd') + '；红线：' + v('fRed') + '。',
      ];
      rows.innerHTML = r.map(function (t, i) { return '<div class="m-row"><i>' + (i + 1) + '</i><span>' + t.replace(/[<>&]/g, '') + '</span></div>'; }).join('');
      if (copyBtn) copyBtn.setAttribute('data-copy', '五步交付卡\n' + r.map(function (t, i) { return '①②③④⑤'.charAt(i) + ' ' + t; }).join('\n'));
    }
    ids.forEach(function (k) { if (el[k]) el[k].addEventListener('input', render); });
    var fs = $('#fSample');
    if (fs) fs.addEventListener('click', function () { pi = (pi + 1) % presets.length; ids.forEach(function (k) { if (el[k]) el[k].value = presets[pi][k]; }); render(); });
    var fc = $('#fClear');
    if (fc) fc.addEventListener('click', function () { ids.forEach(function (k) { if (el[k]) el[k].value = ''; }); render(); if (el.fWho) el.fWho.focus(); });
    render();
  })();

  /* ============================================================
     实验 04 · 三查一签 · 挑坑
     ============================================================ */
  (function initCheck() {
    var wrap = $('#lab-check'), sents = $$('#lab-check .sent'), score = $('#cScore'), line = $('#cLine'), why = $('#cWhy'), cnt = $('#cCount');
    if (!sents.length) return;
    var locked = false, total = 0;
    sents.forEach(function (s) { if (s.getAttribute('data-bad') !== '0') total++; });
    function picked() { return sents.filter(function (s) { return s.classList.contains('pick'); }); }
    function updCount() { if (cnt) cnt.textContent = '已选 ' + picked().length + ' 句'; }
    sents.forEach(function (s) {
      s.setAttribute('tabindex', '0'); s.setAttribute('role', 'checkbox');
      function toggle() {
        if (locked) return;
        if (s.classList.contains('pick')) { s.classList.remove('pick'); s.setAttribute('aria-checked', 'false'); }
        else { s.classList.add('pick'); s.setAttribute('aria-checked', 'true'); }
        updCount();
      }
      s.addEventListener('click', toggle);
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    var ck = $('#cCheck'), rs = $('#cReset');
    if (ck) ck.addEventListener('click', function () {
      if (locked) return;
      locked = true;
      var hits = 0, wrong = 0;
      var items = [];
      sents.forEach(function (s) {
        var bad = s.getAttribute('data-bad') !== '0', pick = s.classList.contains('pick');
        s.classList.remove('pick');
        if (bad && pick) { s.classList.add('hit'); hits++; items.push({ cls: 'hit', html: '<b>找到了 ✓</b> ' + s.getAttribute('data-why') }); }
        else if (bad && !pick) { s.classList.add('miss'); items.push({ cls: 'miss', html: '<b>漏了一处 ⚠</b> 「' + s.textContent.slice(0, 16) + '…」— ' + s.getAttribute('data-why') }); }
        else if (!bad && pick) { s.classList.add('wrong'); wrong++; items.push({ cls: 'wrong', html: '<b>多选了 ✗</b> 「' + s.textContent.slice(0, 16) + '…」这句是有出处的（标了来源和样本量），不用删。' }); }
      });
      var msg = '找到 ' + hits + ' / ' + total + ' 处坑';
      if (hits === total && !wrong) msg += '　·　全对，三查一签过关 ✓';
      else if (wrong) msg += '　·　多选了 ' + wrong + ' 句没问题的';
      else msg += '　·　再对一眼没亮的地方';
      if (line) line.textContent = msg;
      if (why) why.innerHTML = items.length ? items.map(function (x) { return '<li class="' + x.cls + '">' + x.html + '</li>'; }).join('') : '<li>你一句都没选——这份稿子的问题可不少，点「重来」再试一次。</li>';
      if (score) score.classList.add('show');
      if (cnt) cnt.textContent = '已核对：找到 ' + hits + '/' + total;
    });
    if (rs) rs.addEventListener('click', function () {
      locked = false;
      sents.forEach(function (s) { s.classList.remove('pick', 'hit', 'miss', 'wrong'); s.setAttribute('aria-checked', 'false'); });
      if (score) score.classList.remove('show');
      updCount();
    });
  })();

  /* ---------- 滚动揭示（labs 页不加载 site.js，这里自带一份） ---------- */
  (function initReveal() {
    var els = $$('[data-reveal]'); if (!els.length) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add('in'); }); }, 1800);
  })();

  /* ---------- 旧链接：labs.html#/labs/prompt → #lab-prompt ---------- */
  function mapHash() {
    var h = location.hash || '';
    var m = h.match(/^#\/labs(?:\/([a-z-]+))?/);
    if (m) {
      var map = { prompt: 'lab-prompt', source: 'lab-source', five: 'lab-five', check: 'lab-check' };
      var id = m[1] && map[m[1]];
      location.replace(location.pathname + location.search + (id ? '#lab-' + m[1] : ''));
      if (id) { var el = $('#' + id); if (el) el.scrollIntoView(); }
    }
  }
  mapHash();

  /* ---------- 复制按钮绑定 ---------- */
  $$('.copy-btn').forEach(function (btn) {
    btn.addEventListener('click', function () { var t = btn.getAttribute('data-copy') || ''; if (t) copyText(t, btn); });
  });
})();
