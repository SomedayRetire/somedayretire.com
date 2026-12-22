// somedayretire.com/retirement-calculator/
(function (global) {
  'use strict';
  function make(E, ROOT, OPT) {
    OPT = OPT || {};
    var $ = function (id) { return ROOT.getElementById(id); };
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var asAt, P, CHANGED = {};
    function settings() {
      asAt = OPT.asAt || E.asAtOf(new Date());
      P = Object.assign({}, E.DEFAULTS, CHANGED, { asAt: asAt });
    }
    settings();
    var dollars = function (n) { return '$' + Math.round(n).toLocaleString('en-AU'); };
    var aWeek = function (weekly) { return dollars(E.perPeriodShown(weekly, 'week')) + ' a week'; };
    var years = function (age) { return Math.floor(age + 1e-9); };
    var pct = function (r) { return Math.round(r * 100) + '%'; };
    var pct1 = function (r) { return (r * 100).toFixed(1) + '%'; };
    var pct2 = function (r) { return String(Math.round(r * 10000) / 100) + '%'; };
    var form = ROOT && $('q'), out = ROOT && $('out'), shown = false;
    var digits = function (el) { var d = el.value.replace(/[^0-9]/g, '').slice(0, 9); return d === '' ? null : Number(d); };
    var tidy = function (el) { var n = digits(el); el.value = n === null ? '' : n.toLocaleString('en-AU'); };
    function read() {
      var v = { superBalance: digits($('sb')), salary: digits($('sal')), work: (form.querySelector('input[name=work]:checked') || {}).value || null };
      var bm = Number($('bm').value), by = Number($('by').value);
      if (bm && by) { v.birth = { year: by, month: bm }; v.age = E.ageFromBirth(v.birth, asAt); }
      return v;
    }
    function gate(v) {
      if (v.age == null) return null;
      if (v.age < 0) return 'That month hasn\'t happened yet.';
      if (years(v.age) < 18) return 'Someday is for people 18 and over.';
      if (years(v.age) > 100) return 'Someday works out ages up to 100.';
      return null;
    }
    var asksWork = function (v) { return v.age != null && years(v.age) >= 55 && years(v.age) <= 100; };
    function ready(v) {
      if (v.age == null || gate(v)) return false;
      if (asksWork(v) && !v.work) return false;
      if (years(v.age) >= 76 || v.work === 'retired') return true;
      return v.superBalance !== null && v.salary !== null && !lowSalary(v);
    }
    var lowSalary = function (v) { return v.salary !== null && v.salary > 0 && v.salary < 1000; };
    function leftOf(v, g) { return [v.age == null || g || (asksWork(v) && !v.work), v.superBalance === null, v.salary === null || lowSalary(v)].filter(Boolean).length; }
    var workHint = function (v) { return v.age != null && years(v.age) >= 76
      ? 'After 75, Someday doesn\'t work out a date to stop. It shows how long your money could last, whether or not you\'re working.' : 'Only asked from 55.'; };
    function paint(el) {
      Array.prototype.forEach.call(el.querySelectorAll('[data-w]'), function (n) { n.style.width = n.getAttribute('data-w') + '%'; });
      Array.prototype.forEach.call(el.querySelectorAll('[data-l]'), function (n) { n.style.left = n.getAttribute('data-l') + '%'; });
    }
    function update(fromButton) {
      settings();
      var v = read(), g = gate(v);
      $('age-err').textContent = g || '';
      $('sal-err').textContent = lowSalary(v) ? 'For a whole year, before tax. Or 0 if you have no salary.' : '';
      $('q-work').hidden = !asksWork(v);
      $('work-hint').textContent = workHint(v);
      var ok = ready(v);
      $('go').disabled = !ok;
      if (fromButton && ok) shown = true;
      if (!ok) shown = false;
      if (shown) { out.innerHTML = result(v); out.firstElementChild.classList.add('swap'); }
      else out.innerHTML = waiting(ok ? 0 : leftOf(v, g), g);
      var dated = shown && out.querySelector('.res');
      $('next').hidden = !dated;
      $('how').hidden = !dated;
      if (dated) { $('how-text').innerHTML = how(dated.getAttribute('data-basis')); $('after').innerHTML = after(); }
      paint(ROOT);
      if (fromButton === 'press' && ok) { out.setAttribute('tabindex', '-1'); out.focus({ preventScroll: true });
        out.scrollIntoView({ behavior: global.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); }
    }
    function waiting(left, g) {
      var dots = [0, 1, 2, 3].map(function (i) { return '<i class="d' + i + (i < 3 - left ? ' on' : '') + '"></i>'; }).join('');
      var t = g ? 'Your estimate shows here.' : left === 0 ? 'Ready when you are.' : left === 3 ? 'Your estimate shows here.' : left === 2 ? 'Two to go.' : 'One to go.';
      var p = g || (left === 0 ? 'Press Show me my date.' : 'Three numbers: your age, your super and your salary.');
      return '<div class="wait"><div class="dots" aria-hidden="true">' + dots + '</div><p class="t">' + t + '</p><p>' + p + '</p></div>';
    }
    var LAST = null;
    function result(v) {
      LAST = null;
      var age = years(v.age);
      if (age >= 76) return note('After 75, there\'s no date to work out',
        ['After 75, Someday doesn\'t work out a date to stop. It shows how long your money could last, whether or not you\'re working.',
         'That part is in the app, not on this page.']);
      if (v.work === 'retired') return note('You\'ve already stopped',
        ['Someday shows how long your money could last.',
         age < 60 ? 'Stopped before 60? Super can usually be used from 60, so Someday counts your savings outside super for the years before then.' : '',
         'That takes a few more questions, about your home, your savings and your spending. They\'re in the app, not on this page.']);
      var input = { age: v.age, superBalance: v.superBalance, salary: v.salary };
      if (v.birth) input.birth = v.birth;
      var r = E.reveal(input, P);
      LAST = { r: r, input: input };
      var weekly = aWeek(r.headlineWeekly), H = P.horizonAge, opens = P.preservationAge;
      var ctx = E.weeklyContext(r.weeklyTarget, input, P);
      var lines = [], label, big, words = false;
      var lowerLine = !r.lowerApplies ? '' : r.lower
        ? 'If returns are lower, it\'s closer to ' + r.lower.date + ', at ' + years(r.lower.age) + '.'
        : 'If returns are lower, it could be beyond 75.';
      var capped = r.weeklyTarget >= E.MAX_WEEKLY_AMOUNT - 1e-6;
      var basis = r.usesASFA || !r.takeHomeWeekly ? '<p>The ASFA comfortable standard for a single person who owns their home</p>'
        : capped ? '<p>The most a week Someday plans for</p>'
        : '<div class="bar80" aria-hidden="true"><i data-w="' + Math.min(100, Math.round(P.targetReplacement * 100)) + '"></i></div><p>' + pct(P.targetReplacement) + ' of the ' + aWeek(r.takeHomeWeekly) + ' you take home today</p>';
      var yearly = '<p class="sub">' + dollars(E.weeklyContext(r.headlineWeekly, input, P).yearly) + ' a year to live on</p>';
      if (r.isNow) {
        label = 'By these numbers, you could retire'; big = 'Now'; words = true;
        lines.push('<p class="w">This month, on ' + weekly + ', and your money could last to ' + H + ', the age Someday plans to.</p>');
        if (lowerLine) lines.push('<p>' + (r.lower && r.lower.months === r.ready.months ? 'The same if returns are lower.' : lowerLine) + '</p>');
        if (ctx.shareOfTakeHome && ctx.takeHomeWeekly) lines.push('<p>That\'s ' + pct(ctx.shareOfTakeHome) + ' of the ' + aWeek(ctx.takeHomeWeekly) + ' you take home now.</p>');
        if (r.now.weekly > r.weeklyTargetShown) lines.push('<p>Stopping this month could work on up to ' + aWeek(r.now.weekly) +
          (r.now.weeklyLower != null && r.now.weeklyLower < r.now.weekly ? ', or ' + dollars(E.perPeriodShown(r.now.weeklyLower, 'week')) + ' if returns are lower' : '') + '.</p>');
        if (age < opens) lines.push('<p>Super can usually be used from ' + opens + ', once you stop work, so the years before then would come from your savings outside super.</p>');
        if (age < P.agePensionAge) lines.push('<p>Someday counts the Age Pension from ' + P.agePensionAge + ', if you\'re eligible.</p>');
        if (r.now.weeklyNextYear != null) lines.push('<div class="pair rule"><p>If you stopped a year from now, at ' + years(r.now.nextYearAge) + '</p><b>up to ' + aWeek(r.now.weeklyNextYear) + '</b>' +
          (r.now.weeklyNextYearLower != null && r.now.weeklyNextYearLower < r.now.weeklyNextYear ? '<p>If returns are lower, closer to ' + aWeek(r.now.weeklyNextYearLower) + '.</p>' : '') + '</div>');
        lines.push('<p class="rule">Before you decide anything about work or your super, consider getting advice from a licensed financial adviser.</p>');
      } else if (!r.ready) {
        label = 'Retiring on this amount'; big = 'Beyond 75'; words = true;
        lines.push('<p class="w">On ' + weekly + ', your money wouldn\'t last to ' + H + ' if you stopped by 75.</p>', yearly, basis);
        lines.push('<p class="rule">That\'s on the amount Someday starts from. The app lets you change it.</p>');
      } else if (r.shortBefore60Headline) {
        label = 'If you stopped in ' + r.ready.date + ', on these numbers your money would be'; big = 'Short before ' + opens; words = true;
        var gap = r.bridgeShortUnderStep || r.bridgeNeeded <= 0 ? 'Less than $1,000 outside super before ' + opens : 'About ' + dollars(r.bridgeNeeded) + ' outside super before ' + opens;
        lines.push('<p class="w">' + gap + ', on ' + weekly + '.</p>', yearly, basis);
        var a = r.bridgeAccessible, l = r.bridgeAccessibleLower;
        lines.push('<p class="rule">' + (a ? 'Waiting for super at ' + opens + ': ' + a.date + ', at ' + years(a.age) + (l ? (l.months === a.months ? '. The same if returns are lower' : '. Lower returns: ' + l.date) : '')
          : 'Waiting for super at ' + opens + ' doesn\'t give a date by the time you\'re 75') + '</p>');
        lines.push('<p>This page counts your super only. Savings outside super go in the app.</p>');
      } else {
        label = 'You could retire in'; big = r.ready.date;
        lines.push('<p class="w">At ' + years(r.ready.age) + ', with ' + weekly + ' to live on.</p>', yearly, basis);
        if (lowerLine) lines.push('<p>' + lowerLine + '</p>');
        if (r.beforePreservation) {
          lines.push('<p class="rule">' + (r.bridgeShortUnderStep || r.bridgeNeeded <= 0 ? 'Before ' + opens + ', this date relies on less than $1,000 outside super'
            : 'Before ' + opens + ', this date relies on about ' + dollars(r.bridgeNeeded) + ' outside super') + '</p>');
          lines.push('<p>This page counts your super only. Savings outside super go in the app.</p>');
        }
      }
      return '<div class="eg res" data-basis="' + (r.usesASFA || !r.takeHomeWeekly ? 'asfa' : capped ? 'cap' : 'pay') + '"><p class="tag">Your estimate</p><p class="lbl">' + label + '</p><p class="when' + (words ? ' words' : '') + '">' + big + '</p>' +
        lines.join('') + '<p class="sub rule">For one person, with employer super.</p></div>';
    }
    function note(title, paras) {
      return '<div class="note"><h2>' + title + '</h2>' + paras.filter(Boolean).map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>';
    }
    function after() {
      if (!LAST) return '';
      var r = LAST.r, input = LAST.input, wk = aWeek(r.headlineWeekly);
      var o = E.incomeOptions(input, P), top = Math.max(o.max, E.perPeriodShown(r.weeklyTarget, 'week')), at = Math.max(0, Math.min(100, Math.round((r.weeklyTarget - o.min) / (top - o.min) * 100)));
      var capped = r.weeklyTarget >= E.MAX_WEEKLY_AMOUNT - 1e-6;
      var from = r.usesASFA || !r.takeHomeWeekly ? 'the ASFA comfortable standard for a single person who owns their home' : pct(P.targetReplacement) + ' of your take-home pay';
      return '<h2>Your estimate rests on ' + wk + '</h2>' +
        '<p class="lead">' + (capped ? 'That\'s the most a week Someday plans for' : 'That\'s only where Someday starts: ' + from) + '. You can\'t change it on this page. In the app you set the amount yourself, and your estimate moves as you do.</p>' +
        '<div class="sl" role="img" aria-label="The amount slider, from ' + dollars(o.min) + ' to ' + dollars(top) + ' a week, set at ' + wk + '. It can\'t be moved on this page."><div class="sl-v"><b>' + dollars(E.perPeriodShown(r.headlineWeekly, 'week')) + '</b> a week</div>' +
        '<div class="sl-t"><i data-w="' + at + '"></i><span data-l="' + at + '"></span></div><div class="sl-e"><span>' + dollars(o.min) + '</span><span>' + dollars(top) + '</span></div></div>' +
        '<p class="fixed">Fixed on this page. It moves in the app.</p>';
    }
    function how(basis) {
      var month = MONTHS[asAt.month - 1] + ' ' + asAt.year;
      var lowerToo = P.returnLowNominal < P.returnNominal - 1e-9;
      var amount = basis === 'asfa' ? 'With no salary, the amount to live on is the ASFA comfortable standard for a single person who owns their home.'
        : basis === 'cap' ? 'The amount to live on is the most a week Someday plans for, which is less than ' + pct(P.targetReplacement) + ' of your take-home pay.'
        : 'The amount to live on is ' + pct(P.targetReplacement) + ' of your take-home pay today, worked out from your salary at 2026-27 tax rates. It\'s a starting point: the app lets you change it.';
      return '<p><b>What it assumes.</b> Worked out on this device in ' + month + ', from the three numbers you typed. ' + amount +
        ' Returns are ' + pct1(P.returnNominal) + ' a year' + (lowerToo ? ', or ' + pct1(P.returnLowNominal) + ' where it says lower' : '') + ': what super earns each year after investment fees and tax, before inflation and a ' + pct2(P.adminFeePct) + ' admin fee, and the same every year. ' +
        'Wages, and your pay with them, rise ' + pct1(P.wageGrowthNominal) + ' a year and prices ' + pct1(P.cpi) + ': amounts before you stop are shown in today\'s money using wage growth; after you stop, using prices. ' +
        'Your employer pays ' + pct(P.sgRate) + ' of your salary into super. The Age Pension is counted from ' + P.agePensionAge + ', if you\'re eligible, at the rates from 20 September 2026, and your money lasts to ' + P.horizonAge + '.</p>' +
        '<p><b>Why Someday starts with these.</b> ' + pct1(E.DEFAULTS.returnNominal) + ' is the average yearly return of the typical growth option (61–80% growth assets such as shares, property and infrastructure), July 2011 to June 2026. ' +
        pct1(E.DEFAULTS.returnLowNominal) + ' is prices plus 3.5%: Someday\'s own choice, to show what happens if returns are lower. It isn\'t a worst case. ' + pct1(E.DEFAULTS.wageGrowthNominal) + ' and ' + pct1(E.DEFAULTS.cpi) + ' are the standard rates ASIC sets for super calculators. ' +
        pct2(E.DEFAULTS.adminFeePct) + ' is Someday\'s own starting point for admin fees: check your fund\'s. ' + E.DEFAULTS.horizonAge + ' is the age in ASIC\'s rules for super calculators, not how long anyone will live. You can change all six above. ' +
        pct(E.DEFAULTS.targetReplacement) + ' of take-home pay is Someday\'s own starting point. Some people live on less once they stop work, and some on more. With no salary, the ASFA comfortable standard is a published measure of what a comfortable retirement costs.</p>' +
        '<p><b>What it leaves out.</b> This page works out a date and a weekly amount. It doesn\'t show what your super balance could grow to. It assumes you\'re single, own your home outright, have no savings outside super and no HELP debt, and keep working with employer super until you stop. It takes the balance you entered as all your super, with fees worked out as if it were one account. ' +
        'Renting, or a mortgage still running when you stop, would usually make your date later; a partner could move it either way. Returns are the same every year; actual returns go up and down, so your date could be earlier or later. ' +
        'It doesn\'t take off insurance paid from your super, which would make your date later. Age Pension amounts and limits stay at today\'s rates, which can make your date later, often by a year or more. Tax, super and pension rules can change. It counts your age from the start of the month you were born, takes you as having private hospital cover, and plans for your money to last to ' + P.horizonAge + ', or five years past your date if that\'s later.</p>' +
        '<p><b>Defined benefit super.</b> Most super is a balance that goes up and down with contributions, returns and fees. A defined benefit is worked out by your fund using a formula, usually based on your salary and years of membership. Someday can\'t estimate a defined benefit. If that\'s your super, this estimate isn\'t for it.</p>' +
        '<p>All amounts are in today\'s money. Someday is an estimate based on these assumptions, not financial advice, and isn\'t meant to be relied on to make decisions about your super or other financial products. Consider getting advice from a licensed financial adviser before you make financial decisions. Past returns aren\'t a reliable guide to future returns.</p>' +
        '<p><a href="../about/">About Someday: who makes it and how the sums are done</a>. Engine ' + E.ENGINE_VERSION + '.</p>';
    }
    var FIELDS = [['a-ret', 'returnNominal', 0, 12, 0.1], ['a-low', 'returnLowNominal', 0, 12, 0.1], ['a-fee', 'adminFeePct', 0, 2, 0.05],
      ['a-wage', 'wageGrowthNominal', 0, 7, 0.1], ['a-cpi', 'cpi', 0, 6, 0.1], ['a-to', 'horizonAge', 80, 100, 1]];
    var isAge = function (f) { return f[1] === 'horizonAge'; };
    function change(values) {
      CHANGED = {};
      FIELDS.forEach(function (f) { var n = parseFloat(values[f[0]]);
        if (!isFinite(n) || n < f[2] || n > f[3]) return;
        n = Math.round(n / f[4]) * f[4];
        n = isAge(f) ? Math.round(n) : Math.round(n * 100) / 10000;
        if (Math.abs(n - E.DEFAULTS[f[1]]) > 1e-9) CHANGED[f[1]] = n; });
      if (CHANGED.wageGrowthNominal != null) CHANGED.wageDeflator = CHANGED.wageGrowthNominal;
      var ret = CHANGED.returnNominal != null ? CHANGED.returnNominal : E.DEFAULTS.returnNominal, low = CHANGED.returnLowNominal != null ? CHANGED.returnLowNominal : E.DEFAULTS.returnLowNominal;
      if (low > ret) CHANGED.returnLowNominal = ret;
      settings();
    }
    function fieldValues() { var o = {}; FIELDS.forEach(function (f) { var val = CHANGED[f[1]] != null ? CHANGED[f[1]] : E.DEFAULTS[f[1]];
      o[f[0]] = isAge(f) ? String(val) : f[4] < 0.1 ? String(Math.round(val * 10000) / 100) : (val * 100).toFixed(1); }); return o; }
    function showFields() { var fv = fieldValues(); FIELDS.forEach(function (f) { $(f[0]).value = fv[f[0]]; }); $('a-reset').hidden = Object.keys(CHANGED).length === 0; }
    if (ROOT) {
      $('assume').addEventListener('change', function () { var typed = {}; FIELDS.forEach(function (f) { typed[f[0]] = $(f[0]).value; }); change(typed); showFields(); update(false); });
      $('a-reset').addEventListener('click', function () { change({}); showFields(); update(false); });
      showFields();
      global.addEventListener('beforeprint', function () { $('how').open = true; });
    }
    var list = ROOT && $('list'), wrap = ROOT && $('list-wrap'), done = ROOT && $('done');
    function listDone() {
      wrap.classList.add('sent', 'play');
      list.setAttribute('aria-hidden', 'true'); list.inert = true;
      done.removeAttribute('aria-hidden'); wrap.querySelector('.after').removeAttribute('aria-hidden'); wrap.querySelector('.before').setAttribute('aria-hidden', 'true');
      done.focus({ preventScroll: true });
    }
    function listError(words) {
      var em = $('em');
      $('em-err').textContent = words;
      if (words) em.setAttribute('aria-invalid', 'true'); else em.removeAttribute('aria-invalid');
    }
    if (list) {
      list.noValidate = true;
      list.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var em = $('em'), btn = $('send'), address = em.value.trim();
        if (!/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(address) || address.length > 254) { listError('We can\'t take that address here. Check it, or email someday@somedayretire.com and we\'ll add you.'); em.focus(); return; }
        listError('');
        btn.disabled = true; btn.textContent = 'Sending';
        var body = new URLSearchParams();
        body.set('email', address); body.set('page', $('list-page').value); body.set('wording', list.elements.wording.value); body.set('leave_empty', $('list-trap').value); body.set('reply', 'json');
        var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 12000);
        var back = function (ok) {
          clearTimeout(timer); btn.disabled = false; btn.textContent = btn.getAttribute('data-label');
          if (ok) listDone(); else listError('That may not have gone through. Try again.');
        };
        global.fetch(list.action, { method: 'POST', body: body, mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: stop.signal })
          .then(function (res) { return res.ok ? res.json() : { ok: false }; })
          .then(function (j) { back(j && j.ok === true); }, function () { back(false); });
      });
      $('em').addEventListener('input', function () { if ($('em-err').textContent) listError(''); });
    }
    if (ROOT) {
      var m = $('bm'), y = $('by');
      MONTHS.forEach(function (name, i) { m.add(new Option(name, String(i + 1))); });
      for (var yr = asAt.year - 18; yr >= asAt.year - 101; yr--) y.add(new Option(String(yr), String(yr)));
      form.addEventListener('input', function (ev) { if (ev.target.id === 'sb' || ev.target.id === 'sal') tidy(ev.target); update(false); });
      form.addEventListener('change', function () { update(false); });
      $('go').addEventListener('click', function () { update('press'); });
      form.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT' && ev.target.type === 'text') { ev.preventDefault(); if (!$('go').disabled) update('press'); } });
      $('nojs').hidden = true; form.hidden = false; out.hidden = false;
      update(false);
    }
    return { gate: gate, asksWork: asksWork, ready: ready, leftOf: leftOf, workHint: workHint, waiting: waiting, result: result, how: how, after: after,
      change: change, fieldValues: fieldValues };
  }
  if (typeof module === 'object' && module.exports) module.exports = make;
  else make(global.SomedayEngine, global.document);
})(typeof window !== 'undefined' ? window : globalThis);
