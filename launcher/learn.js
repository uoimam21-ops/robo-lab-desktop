// The lessons reader (offline). Routes live in the address hash:
//   #/                      the two journeys
//   #/robotics              a journey: its parts and lessons
//   #/robotics/7/1-1        a lesson
// Data: /learn-data/index.json (the journeys and their parts) and /learn-data/<book>/<NN>.json (a part, as on the website).
(() => {
  const $app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const pad = (n) => String(n).padStart(2, '0');
  const cache = {};
  const getJSON = (u) => cache[u] || (cache[u] = fetch(u).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
  const KEY = 'robo-learn-done', LAST = 'robo-learn-last';
  const doneList = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } };
  const isDone = (id) => doneList().includes(id);
  const setDone = (id, on) => { const L = doneList().filter((x) => x !== id); if (on) L.push(id); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) {} };
  const num = (l) => `${l.chapter}.${l.slug.split('-')[1]}`;
  const label = (l) => l.short || l.sub || l.title;
  const linux = () => { try { return (window.roboDesktop || (window.parent && window.parent.roboDesktop) || {}).linux || null; } catch (_) { return null; } };

  // ---------- Python: one hidden /lab/run.html (Robo Python's own Pyodide worker) for the whole page, like the website ----------
  let frame = null, ready = false, seq = 0; const waiting = [], subs = new Map();
  function runPython(code, on) {
    if (!frame) {
      frame = document.createElement('iframe'); frame.src = '/lab/run.html'; frame.title = 'Python'; frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden'; document.body.appendChild(frame);
      addEventListener('message', (e) => {
        if (e.origin !== location.origin || !e.data || !e.data.rl) return;
        const d = e.data;
        if (d.type === 'ready') { ready = true; waiting.splice(0).forEach((f) => f()); return; }
        const f = subs.get(d.id); if (f) { f(d); if (d.type === 'done' || d.type === 'fail') subs.delete(d.id); }
      });
    }
    const id = ++seq; subs.set(id, on);
    const go = () => frame.contentWindow.postMessage({ rl: 1, type: 'run', id, code }, location.origin);
    if (ready) go(); else waiting.push(go);
  }

  // ---------- blocks (same kinds as components/learn/Blocks.tsx) ----------
  const LANG = { python: 'Python', cpp: 'C++ (Arduino)', bash: 'Terminal', c: 'C', sql: 'SQL', javascript: 'JavaScript', java: 'Java', rust: 'Rust', go: 'Go', html: 'HTML', css: 'CSS', yaml: 'YAML', out: 'النتيجة' };
  const CODE_LAB = { sql: ['sql', '🗄'], javascript: ['js', '⚡'], js: ['js', '⚡'], lua: ['lua', '🌙'], c: ['c', '🔧'], java: ['java', '☕'] };
  const REF_ICON = { video: '🎬', course: '🎓', book: '📘', docs: '📄', tool: '🧪' };
  const REF_KIND = { video: 'فيديو', course: 'كورس جامعي', book: 'كتاب', docs: 'مرجع', tool: 'أداة تفاعلية' };
  const labA = (href, text, cls) => `<a class="lb ${cls || ''}" href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
  const web = (href, text) => `<a class="lb" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-web>${text} 🌐</a>`;
  const b64 = (o) => btoa(JSON.stringify(o).replace(/[\u007F-￿]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')));

  function codeBlock(b, out) {
    const lang = b.lang, code = b.code, run = b.run, open = b.open, nolab = b.nolab;
    const webJava = lang === 'java' && nolab === true;
    const L = linux(), dk = nolab === true && !!L, rosOk = !!(b.ros && L && (L.features || []).includes('ros'));
    const btn = [];
    if (run) btn.push(`<button type="button" class="lb run" data-act="py">▶ شغّل هنا</button>`);
    if (!nolab && !CODE_LAB[lang] && (run || open)) btn.push(labA('/lab/python.html#code=' + encodeURIComponent(run || open), '🐍 افتح في روبو بايثون'));
    if (b.web) btn.push(labA('/lab/code.html?lang=web#web=' + encodeURIComponent(JSON.stringify(b.web)), '🌐 افتح في روبو كود'));
    if (lang === 'rust') btn.push(web('https://play.rust-lang.org/?version=stable&mode=release&edition=2021&code=' + encodeURIComponent(open || code), '🦀 افتح في Rust Playground'));
    if (b.exec) btn.push(web('https://godbolt.org/clientstate/' + b64({ sessions: [{ id: 1, language: 'c++', source: b.exec, compilers: [], executors: [{ arguments: '', stdin: '', compiler: { id: 'g142', libs: [], options: '-O2 -std=c++20' } }] }] }), '⚙️ شغّله على Compiler Explorer'));
    if (b.asm) btn.push(web('https://godbolt.org/clientstate/' + b64({ sessions: [{ id: 1, language: lang, source: code, compilers: b.asm }] }), '🔍 شوف الـ assembly'));
    if ((!nolab || webJava) && !b.web && CODE_LAB[lang]) btn.push(labA(`/lab/code.html?lang=${CODE_LAB[lang][0]}#code=` + encodeURIComponent(open || code), CODE_LAB[lang][1] + ' افتح في روبو كود'));
    if (rosOk) btn.push(`<button type="button" class="lb dark" data-act="ros">🤖 شغّل على ROS 2 الحقيقي</button>`);
    if (dk) btn.push(`<button type="button" class="lb run" data-act="linux">🖥 شغّل على الجهاز</button>`);
    if (typeof nolab === 'string') btn.push(`<span class="hint">🖥 ${esc(nolab)} · النتيجة من الكتاب</span>`);
    if (nolab === true && !dk && !webJava) btn.push(`<span class="hint">🖥 بيشتغل في روبو لاب على الكمبيوتر · النتيجة من الكتاب</span>`);
    if (lang === 'cpp' && b.bench) btn.push(labA('/lab/arduino.html#lesson=' + encodeURIComponent(JSON.stringify({ name: b.bench.name, esp32: b.bench.esp32, parts: b.bench.parts, wires: b.bench.wires, net: b.bench.net, code })), '🔌 افتح الدايرة في روبو ميكر', 'green'));
    if (lang === 'cpp' && !b.bench && !b.maker && !b.exec && !nolab) btn.push(labA('/lab/arduino.html#code=' + encodeURIComponent(code), '🤖 افتح في روبو ميكر'));
    if (b.maker) btn.push(labA('/lab/arduino.html?book=' + b.maker, '🔬 شغّله في روبو ميكر'));
    const extra = !!run && !run.includes(code.trim());
    const el = document.createElement('div'); el.className = 'code'; el.dir = 'ltr';
    el.innerHTML = `<div class="cbar" dir="rtl"><span class="lang">${esc(LANG[lang] || lang)}</span><span class="sp"></span>${btn.join('')}</div>`
      + (b.hl ? `<pre class="hl"><code>${b.hl}</code></pre>` : `<pre><code>${esc(code)}</code></pre>`)
      + (extra ? `<div class="more" dir="rtl"><button type="button" data-act="full">الكود الكامل اللي بيتشغّل (بالمحاكاة كلها)</button></div><pre class="full" hidden><code>${esc(run)}</code></pre>` : '')
      + `<div class="live" hidden></div>`
      + (out !== undefined ? `<div class="out"><div class="olab" dir="rtl">${run || dk ? 'النتيجة المتوقعة (من الكتاب):' : 'النتيجة:'}</div><pre>${esc(out)}</pre></div>` : '');
    const live = el.querySelector('.live'), outBox = el.querySelector('.out');
    let busy = false, first = true;
    const start = (msg) => { busy = true; first = true; live.hidden = false; if (outBox) outBox.hidden = true; live.innerHTML = `<span>${esc(msg)}</span>`; el.querySelectorAll('[data-act=py],[data-act=linux],[data-act=ros]').forEach((x) => { x.disabled = true; }); };
    const add = (s, err) => { if (first) { live.innerHTML = ''; first = false; } const sp = document.createElement('span'); if (err) sp.className = 'err'; sp.textContent = s; live.appendChild(sp); };
    const stop = (er) => { if (er) add('\n' + er, true); else if (first) add('✓ اتنفّذ'); busy = false; el.querySelectorAll('[data-act=py],[data-act=linux],[data-act=ros]').forEach((x) => { x.disabled = false; }); };
    el.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-act]'); if (!a || busy && a.dataset.act !== 'full') return;
      if (a.dataset.act === 'full') { const f = el.querySelector('.full'); f.hidden = !f.hidden; a.textContent = f.hidden ? 'الكود الكامل اللي بيتشغّل (بالمحاكاة كلها)' : 'اخفي الكود الكامل'; return; }
      if (a.dataset.act === 'py') {
        start('⏳ بيجهّز بايثون والمكتبات… (أول مرة بتاخد شوية)\n');
        runPython(run, (m) => {
          if (m.type === 'out') add(m.s || '', !!m.err);
          else if (m.type === 'img' && m.png) { if (first) { live.innerHTML = ''; first = false; } const i = document.createElement('img'); i.alt = 'رسم بياني'; i.src = URL.createObjectURL(new Blob([m.png], { type: 'image/png' })); live.appendChild(i); }
          else if (m.type === 'done' || m.type === 'fail') stop(m.type === 'fail' ? m.msg : m.error && m.error.msg);
        });
        return;
      }
      // the real Linux (RoboLinux, WSL2 on Windows) for fork/threads/servers, and the real ROS 2 for Part 10
      const Lx = linux(); if (!Lx) return;
      start('⏳ بنشوف بيئة Linux…\n');
      let st = await Lx.status();
      if (!st.tools) {
        first = true; add('أول مرة: بنجهّز بيئة Linux على جهازك (WSL2 + Ubuntu + gcc + python3)…\n');
        const r = await Lx.setup((x) => add(x + '\n')); if (!r.ok) { stop(r.msg || 'مقدرناش نجهّزها'); return; }
      }
      first = true;
      const real = a.dataset.act === 'ros' ? b.ros : null;
      const r = await Lx.run({ lang: real ? 'ros' : ['c', 'java', 'bash'].includes(lang) ? lang : 'python', code: real || open || code }, (x, err) => add(x, err));
      stop(r.ok ? '' : r.msg || '');
    });
    return el;
  }

  function quiz(qs) {
    const el = document.createElement('section'); el.className = 'quiz';
    el.innerHTML = '<h2>اختبر نفسك</h2>' + qs.map((x, i) => `<fieldset data-i="${i}"><legend>${i + 1}. ${esc(x.q)}</legend><div class="ans">${x.a.map((a, j) => `<button type="button" data-j="${j}">${esc(a)}</button>`).join('')}</div><p class="why" hidden></p></fieldset>`).join('') + '<p class="score" hidden></p>';
    const pick = qs.map(() => null);
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-j]'); if (!btn) return;
      const fs = btn.closest('fieldset'), i = +fs.dataset.i, j = +btn.dataset.j, x = qs[i];
      if (pick[i] !== null) return; pick[i] = j;
      fs.querySelectorAll('button').forEach((b, k) => { b.disabled = true; if (k === x.ok) b.classList.add('right'); else if (k === j) b.classList.add('wrong'); });
      const w = fs.querySelector('.why'); w.hidden = false; w.className = 'why ' + (j === x.ok ? 'ok' : 'no'); w.textContent = (j === x.ok ? '✓ صح: ' : '✗ مش دي: ') + x.why;
      if (pick.every((p) => p !== null)) { const s = pick.filter((p, k) => p === qs[k].ok).length; const sc = el.querySelector('.score'); sc.hidden = false; sc.textContent = `النتيجة: ${s} من ${qs.length} ${s === qs.length ? '🎉' : ''}`; }
    });
    return el;
  }

  // ---------- the six layers (the website's components/learn/edtech): callouts, terms, the debugging lab ----------
  const CALL = { hook: ['💡', 'لماذا نتعلم هذا؟'], science: ['⚙️', 'التشريح العلمي / تحت الغطاء'], formula: ['📐', 'معادلة وقانون هندسي'], warning: ['⚠️', 'انتبه! خطأ شائع'], challenge: ['🧪', 'تحدي ماذا لو؟'] };
  function callout(kind, title, html, formula, answer, id) {
    const c = CALL[kind] || CALL.hook, el = document.createElement('aside'); el.className = 'ed ed-' + kind; if (id) el.id = id;
    el.innerHTML = `<div class="edT"><span aria-hidden="true">${c[0]}</span><span>${esc(title || c[1])}</span></div>` + (formula ? `<div class="edF" dir="ltr">${esc(formula)}</div>` : '') + `<div class="edB">${html}</div>`
      + (kind === 'challenge' && answer ? `<button type="button" class="edA">👀 إظهار الإجابة والتحقق</button><div class="edAns" hidden><b>✓ التفسير العلمي:</b> ${answer}</div>` : '');
    const btn = el.querySelector('.edA'); if (btn) btn.onclick = () => { const a = el.querySelector('.edAns'); a.hidden = !a.hidden; btn.textContent = a.hidden ? '👀 إظهار الإجابة والتحقق' : '🙈 إخفاء الإجابة'; };
    return el;
  }
  const terms = (items) => `<div class="terms">${items.map((t) => `<button type="button" class="term" title="${esc(t.definition || '')}"><span>${esc(t.ar)}</span><span dir="ltr" class="en">${esc(t.en)}</span></button>`).join('')}</div><p class="termDef" hidden></p>`;
  document.addEventListener('click', (e) => { const t = e.target.closest('.term'); if (!t) return; const p = t.closest('.termsBox, #layer-terms').querySelector('.termDef'); p.hidden = false; p.innerHTML = `<b>${esc(t.children[0].textContent)}</b> <code dir="ltr">${esc(t.children[1].textContent)}</code>: ${esc(t.title)}`; });
  const DEBUG = 'robo-debug-done';
  const debugDone = () => { try { return JSON.parse(localStorage.getItem(DEBUG) || '[]'); } catch (_) { return []; } };
  const debugPass = (id) => { const L = debugDone(); if (!L.includes(id)) { L.push(id); try { localStorage.setItem(DEBUG, JSON.stringify(L)); } catch (_) {} } dispatchEvent(new Event('robo-debug')); };
  function debugLab(spec, labHref) {
    const el = document.createElement('section'); el.className = 'dbg'; el.id = 'debugging-lab'; const done = debugDone().includes(spec.id);
    const head = `<div class="dbgH"><span class="ic">🔧</span><div><small>مختبر الأخطاء · Debugging Lab</small><h3>${esc(spec.title)}</h3></div><span class="tagS ${done ? 'ok' : ''}">${done ? '✓ تم اجتياز الاختبار' : 'مطلوب لاكتمال القسم'}</span></div><p class="muted">${esc(spec.scenario)}</p>`;
    if (spec.mode === 'code') {
      el.innerHTML = head + `<div class="code" dir="ltr"><div class="cbar" dir="rtl"><span class="lang">أصلِح الكود مباشرة هنا (${esc(String(spec.language).toUpperCase())})</span><span class="sp"></span><button type="button" class="lb" data-d="reset">↺ إعادة الكود الأصلي</button></div><textarea spellcheck="false" aria-label="محرر كود مختبر الأخطاء"></textarea></div>
        <div class="dbgB"><button type="button" class="go" data-d="check">▶ شغّل الاختبار وتحقق من الحل</button><button type="button" data-d="hint">💡 تلميح</button><button type="button" data-d="sol">👀 الحل النموذجي</button>${labHref ? `<a href="${esc(labHref)}" target="_blank" rel="noopener">جرّب في روبو لاب ↗</a>` : ''}</div>
        <p class="hint" hidden>💡 ${esc(spec.hint)}</p><pre class="sol" dir="ltr" hidden><code>${esc(spec.solutionCode)}</code></pre><p class="msg" hidden></p>`;
      const ta = el.querySelector('textarea'); ta.value = spec.buggyCode; ta.rows = Math.max(5, spec.buggyCode.split('\n').length + 1);
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const d = b.dataset.d, msg = el.querySelector('.msg');
        if (d === 'reset') { ta.value = spec.buggyCode; msg.hidden = true; }
        else if (d === 'hint') el.querySelector('.hint').hidden = !el.querySelector('.hint').hidden;
        else if (d === 'sol') el.querySelector('.sol').hidden = !el.querySelector('.sol').hidden;
        else if (d === 'check') { const ok = spec.mustMatch.every((p) => new RegExp(p, 'm').test(ta.value)) && (spec.mustNotMatch || []).every((p) => !new RegExp(p, 'm').test(ta.value));
          msg.hidden = false; msg.className = 'msg ' + (ok ? 'ok' : 'no'); msg.textContent = ok ? spec.successMessage : spec.failureMessage; if (ok) { debugPass(spec.id); el.querySelector('.tagS').className = 'tagS ok'; el.querySelector('.tagS').textContent = '✓ تم اجتياز الاختبار'; } } });
    } else {
      el.innerHTML = head + `<div class="setup"><small>التوصيل / الإعداد الحالي (به خطأ):</small><ul>${spec.faultySetup.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><p class="q">${esc(spec.question)}</p>
        <div class="opts">${spec.options.map((o, i) => `<button type="button" data-o="${i}">${esc(o.label)}</button>`).join('')}</div><button type="button" class="hintB">💡 تلميح</button><p class="hint" hidden>💡 ${esc(spec.hint)}</p><p class="msg" hidden></p>`;
      el.addEventListener('click', (e) => { const h = e.target.closest('.hintB'); if (h) { el.querySelector('.hint').hidden = !el.querySelector('.hint').hidden; return; }
        const b = e.target.closest('[data-o]'); if (!b) return; const o = spec.options[+b.dataset.o], msg = el.querySelector('.msg');
        el.querySelectorAll('[data-o]').forEach((x) => x.classList.remove('right', 'wrong')); b.classList.add(o.ok ? 'right' : 'wrong');
        msg.hidden = false; msg.className = 'msg ' + (o.ok ? 'ok' : 'no'); msg.textContent = o.feedback; if (o.ok) { debugPass(spec.id); el.querySelector('.tagS').className = 'tagS ok'; el.querySelector('.tagS').textContent = '✓ تم اجتياز الاختبار'; } });
    }
    return el;
  }
  // the lesson in its six layers, as on the website's lesson page (LessonSixLayers)
  const LAYERS = [['layer-hook', '💡', 'لماذا نتعلم هذا؟'], ['layer-science', '⚙️', 'التشريح العلمي'], ['layer-example', '🪜', 'المثال خطوة بخطوة'], ['layer-whatif', '🧪', 'تحدي ماذا لو؟'], ['layer-debug', '🔧', 'مختبر الأخطاء'], ['layer-terms', '🏷️', 'ملخص المصطلحات']];
  function sixLayers(six, body, labHref) {
    const w = document.createElement('div'); w.className = 'six';
    const nav = document.createElement('nav'); nav.className = 'layNav'; nav.setAttribute('aria-label', 'طبقات الدرس العلمية');
    nav.innerHTML = LAYERS.map((x, i) => `<a href="#" data-to="${x[0]}"><b>${i + 1}.</b> ${x[1]} ${x[2]}</a>`).join(''); w.appendChild(nav);
    nav.addEventListener('click', (e) => { const a = e.target.closest('[data-to]'); if (!a) return; e.preventDefault(); const t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    w.appendChild(callout('hook', '1. لماذا نتعلم هذا؟', `<p>${esc(six.hook)}</p>`, null, null, 'layer-hook'));
    const sc = document.createElement('div'); sc.id = 'layer-science'; sc.className = 'col';
    sc.appendChild(callout('science', '2. التشريح العلمي · تحت الغطاء', `<p>${esc(six.science)}</p>`));
    if (six.formula) sc.appendChild(callout('formula', six.formula.title, `<p>${esc(six.formula.note)}</p>`, six.formula.expression));
    w.appendChild(sc);
    const ex = document.createElement('section'); ex.id = 'layer-example'; ex.className = 'col';
    ex.innerHTML = `<div class="stepc"><span class="badge">3</span><div><h3>المثال المشروح والتطبيق خطوة بخطوة</h3><p class="muted">اقرأ الفكرة، تأمّل المثال المشروح، ثم جرّب التعديل بنفسك مباشرة داخل المختبر.</p></div></div>`;
    ex.appendChild(body); w.appendChild(ex);
    w.appendChild(callout('challenge', '4. تحدي ماذا لو؟', `<p>${esc(six.whatIf.question)}</p>`, null, `<p>${esc(six.whatIf.answer)}</p>`, 'layer-whatif'));
    const dg = document.createElement('div'); dg.id = 'layer-debug'; dg.className = 'col';
    dg.appendChild(callout('warning', '5. انتبه! خطأ شائع في المختبر', `<p>${esc(six.warning)}</p>`)); dg.appendChild(debugLab(six.debugLab, labHref)); w.appendChild(dg);
    const tm = document.createElement('section'); tm.id = 'layer-terms'; tm.className = 'termsBox big';
    tm.innerHTML = `<h2>6. 🏷️ ملخص المصطلحات التقنية</h2><small class="muted">اضغط على أي مصطلح لعرض تعريفه المختصر</small>` + terms(six.terms); w.appendChild(tm);
    return w;
  }

  function blocks(list, inBook) {
    const box = document.createElement('div'); box.className = 'blocks';
    const H = (cls, html, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; e.innerHTML = html; box.appendChild(e); return e; };
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.t === 'code') { const nx = list[i + 1]; const o = nx && nx.t === 'out' ? nx.code : undefined; if (o !== undefined) i++; box.appendChild(codeBlock(b, o)); }
      else if (b.t === 'out') { const e = document.createElement('div'); e.className = 'code'; e.dir = 'ltr'; e.innerHTML = `<div class="cbar" dir="rtl"><span class="lang">النتيجة</span></div><pre>${esc(b.code)}</pre>`; box.appendChild(e); }
      else if (b.t === 'p') H('p', b.html, 'p');
      else if (b.t === 'points') H('points', b.items.map((x) => `<li><i></i><span>${x}</span></li>`).join(''), 'ul');
      else if (b.t === 'tip') H('tip', `<b>ملاحظة</b><span>${b.html}</span>`);
      else if (b.t === 'task') H('task learn-html', b.html);
      else if (b.t === 'book') { const d = H('book', '<summary>📖 الشرح الكامل من الكتاب</summary>', 'details'); const inner = document.createElement('div'); inner.className = 'bookIn'; inner.appendChild(blocks(b.blocks, true)); d.appendChild(inner); }
      else if (b.t === 'sep') H('sep', 'الشرح بالتفصيل', 'h2');
      else if (b.t === 'lead') H('lead', b.html, 'p');
      else if (b.t === 'h') { const e = H('h', '', 'h3'); e.textContent = b.text; }
      else if (b.t === 'html') H('learn-html prose' + (inBook ? ' small' : ''), b.html);
      else if (b.t === 'note') H('note', b.html);
      else if (b.t === 'circ') {
        const href = b.lab === 'circuits' ? '/lab/circuits.html#lesson=' + encodeURIComponent(JSON.stringify({ name: b.name, s: b.s, run: b.run }))
          : '/lab/arduino.html#lesson=' + encodeURIComponent(JSON.stringify({ name: b.name, parts: (b.bench || {}).parts || [], wires: (b.bench || {}).wires || [], esp32: (b.bench || {}).esp32, net: (b.bench || {}).net, code: b.code || '' }));
        H('fig', `<img src="${esc(b.img)}" alt="" loading="lazy"><figcaption class="row"><span>${b.cap}</span>${labA(href, '🔌 افتح الدايرة في ' + (b.lab === 'circuits' ? 'روبو سيركتس' : 'روبو ميكر'), 'green')}</figcaption>`, 'figure');
      }
      else if (b.t === 'fig') H('fig', `<img src="${esc(b.src)}" alt="" loading="lazy"><figcaption>${b.cap}</figcaption>`, 'figure');
      else if (b.t === 'paper') H('paper', `<div class="pt">📄 من الأبحاث</div><div class="pn">${esc(b.tag.replace(/^📄\s*/, ''))}</div><div class="pc" dir="ltr">${b.cite}</div><p>${b.html}</p>`);
      else if (b.t === 'deep') H('deep', `<b>${esc(b.title)}</b><p>${b.html}</p>`);
      else if (b.t === 'exs') H('exs', '<h2>تمارين</h2>' + b.items.map((x) => `<div class="ex"><b dir="ltr">${esc(x.id)}</b><div>${x.html}</div></div>`).join(''), 'section');
      else if (b.t === 'next') H('next', '⬅ ' + b.html);
      else if (b.t === 'callout') box.appendChild(callout(b.kind, b.title, b.html, b.formula, b.answer));
      else if (b.t === 'step') H('stepc', `<span class="badge">${esc(b.number)}</span><div><h3>${esc(b.title)}</h3><div class="learn-html">${b.html}</div></div>`);
      else if (b.t === 'terms') H('termsBox', (b.title ? `<b>🏷️ ${esc(b.title)}</b>` : '') + terms(b.items));
      else if (b.t === 'debug') box.appendChild(debugLab(b.spec));
      else if (b.t === 'quiz') box.appendChild(quiz(b.qs));
      else if (b.t === 'refs') H('refs', '<h2>📚 عاوز تتعلم أكتر؟</h2><ul>' + b.items.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><span class="ri">${REF_ICON[r.k] || '🔗'}</span><span><b dir="auto">${esc(r.t)}</b><small>${REF_KIND[r.k] || ''} · ${esc(r.by)} · ${r.ar ? '<em>عربي</em>' : 'English'} · 🌐</small></span></a></li>`).join('') + '</ul>', 'section');
    }
    return box;
  }

  // ---------- pages ----------
  const crumbs = (items) => `<nav class="crumbs" aria-label="مسار الصفحة">${items.map((x) => x[1] ? `<a href="${x[1]}">${x[0]}</a>` : `<b>${x[0]}</b>`).join(' ‹ ')}</nav>`;
  const fail = (e) => { $app.innerHTML = `<div class="wrap"><p class="err">مقدرناش نفتح الدرس ده (${esc(e && e.message)}). ارجع <a href="#/">للفهرس</a>.</p></div>`; };

  async function home() {
    const idx = await getJSON('/learn-data/index.json');
    const D = doneList();
    let last = null; try { last = JSON.parse(localStorage.getItem(LAST) || 'null'); } catch (_) {}
    $app.innerHTML = `<div class="wrap"><header class="top"><h1>📚 الدروس</h1><p class="muted">كل دروس الرحلتين على جهازك: بتشتغل من غير إنترنت، والمعامل بتفتح جوه التطبيق.</p></header>
      ${last ? `<a class="resume" href="#/${esc(last.book)}/${last.part}/${esc(last.slug)}">⏯ كمّل من آخر درس: <b>${esc(last.title)}</b></a>` : ''}
      <div class="books">${idx.books.map((b) => { const total = b.parts.reduce((s, p) => s + p.lessons, 0), done = D.filter((x) => x.startsWith(b.slug + '/')).length;
        return `<a class="bookCard" href="#/${b.slug}"><span class="em">${b.emoji}</span><b>${esc(b.title)}</b><small>${esc(b.blurb)}</small><span class="meta">${b.parts.length} جزء · ${total} درس</span><span class="bar"><i style="width:${total ? 100 * done / total : 0}%"></i></span><span class="meta">خلّصت ${done} من ${total}</span></a>`; }).join('')}</div></div>`;
  }

  async function book(slug) {
    const idx = await getJSON('/learn-data/index.json'); const b = idx.books.find((x) => x.slug === slug); if (!b) return fail(new Error(slug));
    const D = doneList();
    $app.innerHTML = `<div class="wrap">${crumbs([['الدروس', '#/'], [b.emoji + ' ' + esc(b.title)]])}<header class="top"><h1>${b.emoji} ${esc(b.title)}</h1><p class="muted">${esc(b.blurb)}</p></header>
      <div class="parts">${b.parts.map((p) => { const done = D.filter((x) => x.startsWith(`${slug}/${p.n}/`)).length;
        return `<details class="part" data-n="${p.n}"><summary><span class="pn">الجزء ${p.n}</span><b>${esc(p.title)}</b><span class="meta">${done} من ${p.lessons}</span></summary><div class="chs">…</div></details>`; }).join('')}</div></div>`;
    $app.querySelectorAll('details.part').forEach((d) => d.addEventListener('toggle', async () => {
      if (!d.open || d.dataset.ok) return; d.dataset.ok = 1;
      const n = +d.dataset.n, P = await getJSON(`/learn-data/${slug}/${pad(n)}.json`), D2 = doneList();
      const chs = [...new Map(P.lessons.map((l) => [l.chapter, l])).values()];
      d.querySelector('.chs').innerHTML = chs.map((c) => `<div class="ch"><b>الفصل ${c.chapter}: ${c.chapterHtml || esc(c.chapterTitle)}</b><ul>${P.lessons.filter((l) => l.chapter === c.chapter).map((l) => `<li><span class="${D2.includes(`${slug}/${n}/${l.slug}`) ? 'ok' : 'no'}">${D2.includes(`${slug}/${n}/${l.slug}`) ? '✓' : '○'}</span><a href="#/${slug}/${n}/${l.slug}"><span class="num" dir="ltr">${num(l)}</span> ${esc(label(l))}</a> <small>· ${l.mins} د</small></li>`).join('')}</ul></div>`).join('');
    }));
    const want = sessionStorage.getItem('robo-learn-open-' + slug); if (want) { const d = $app.querySelector(`details.part[data-n="${want}"]`); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }
  }

  async function lesson(slug, n, ls) {
    const idx = await getJSON('/learn-data/index.json'); const b = idx.books.find((x) => x.slug === slug); if (!b) return fail(new Error(slug));
    const P = await getJSON(`/learn-data/${slug}/${pad(n)}.json`);
    const i = P.lessons.findIndex((x) => x.slug === ls); if (i < 0) return fail(new Error(ls));
    const l = P.lessons[i], prev = P.lessons[i - 1], next = P.lessons[i + 1], id = `${slug}/${n}/${l.slug}`, D = doneList();
    try { sessionStorage.setItem('robo-learn-open-' + slug, n); localStorage.setItem(LAST, JSON.stringify({ book: slug, part: n, slug: l.slug, title: `${b.title} · ${n}.${num(l)} ${label(l)}` })); } catch (_) {}
    const ids = P.lessons.map((y) => `${slug}/${n}/${y.slug}`), doneN = D.filter((x) => ids.includes(x)).length;
    const chs = [...new Map(P.lessons.map((y) => [y.chapter, y])).values()];
    $app.innerHTML = `<div class="wrap">${crumbs([['الدروس', '#/'], [b.emoji + ' ' + esc(b.title), '#/' + slug], ['الجزء ' + n], ['الدرس <span dir="ltr">' + num(l) + '</span>']])}
      <div class="prog"><span>تقدّمك في الجزء</span><span class="bar"><i style="width:${100 * doneN / ids.length}%"></i></span><b>${doneN} من ${ids.length}</b></div>
      <div class="lay"><aside class="toc" aria-label="فهرس الجزء"><div class="tp">الجزء ${n} · ${esc(P.meta.level || '')}</div><b class="tt">${esc(P.meta.title)}</b>
        <ol>${chs.map((c) => `<li class="${c.chapter === l.chapter ? 'cur' : ''}"><span class="cn">${c.chapter}</span><details ${c.chapter === l.chapter ? 'open' : ''}><summary>${c.chapterHtml || esc(c.chapterTitle)}</summary><ul>${P.lessons.filter((y) => y.chapter === c.chapter).map((y) => `<li><a class="${y.slug === l.slug ? 'on' : ''}" href="#/${slug}/${n}/${y.slug}"><span class="${D.includes(`${slug}/${n}/${y.slug}`) ? 'ok' : 'no'}">${D.includes(`${slug}/${n}/${y.slug}`) ? '✓' : '○'}</span><span class="num" dir="ltr">${num(y)}</span>${esc(label(y))}</a></li>`).join('')}</ul></details></li>`).join('')}</ol></aside>
      <article class="les"><div class="tags"><span class="tag">الدرس ${num(l)} · ${esc(l.sub)}</span><span class="tag soft">⏱ ${l.mins} دقيقة</span></div>
        <div class="chap">الفصل ${l.chapter}: ${l.chapterHtml || esc(l.chapterTitle)}</div><h1>${l.titleHtml || esc(l.title)}</h1><div id="blk"></div>
        <div class="doneRow"><button type="button" id="done" class="${isDone(id) ? 'on' : ''}">${isDone(id) ? '✓ خلّصت الدرس ده' : 'خلّصت الدرس ده ✓'}</button></div>
        <div class="nav">${prev ? `<a class="pv" href="#/${slug}/${n}/${prev.slug}">→ السابق: ${esc(label(prev))}</a>` : '<span></span>'}${next ? `<a class="nx" href="#/${slug}/${n}/${next.slug}">التالي: ${esc(label(next))} ←</a>` : `<a class="nx" href="#/${slug}">رجوع لفهرس الرحلة ←</a>`}</div>
      </article></div></div>`;
    const labHref = slug === 'robotics' ? '/lab/arduino.html' : '/lab/python.html';
    $app.querySelector('#blk').appendChild(l.six ? sixLayers(l.six, blocks(l.blocks), labHref) : blocks(l.blocks));
    // the last lesson of a chapter is done only after its debugging lab (as on the website)
    const chapterEnd = !next || next.chapter !== l.chapter, need = chapterEnd && l.six ? l.six.debugLab.id : null;
    const btn = $app.querySelector('#done'), paint = () => { const on = isDone(id), locked = !on && need && !debugDone().includes(need);
      btn.classList.toggle('on', on); btn.disabled = !!locked; btn.textContent = on ? '✓ خلّصت الدرس ده' : locked ? '🔒 حل مختبر الأخطاء الأول' : 'خلّصت الدرس ده ✓'; };
    paint(); addEventListener('robo-debug', paint);
    btn.onclick = () => { setDone(id, !isDone(id)); paint(); };
    document.title = `${n}.${num(l)} ${label(l)} | الدروس`;
    scrollTo(0, 0);
  }

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
    const go = parts.length >= 3 ? lesson(parts[0], +parts[1], parts[2]) : parts.length >= 1 ? book(parts[0]) : home();
    Promise.resolve(go).catch(fail);
    if (window.roboPrefs) roboPrefs.paint(document);
  }
  // website links inside lesson text (/learn/<book>/<part>/<lesson>) stay in this reader
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="/learn/"]'); if (!a) return;
    const m = a.getAttribute('href').match(/^\/learn\/(\w+)(?:\/(\d+)(?:\/([\w-]+))?)?/); if (!m) return;
    e.preventDefault(); location.hash = '#/' + [m[1], m[2], m[3]].filter(Boolean).join('/');
  });
  addEventListener('hashchange', route);
  route();
})();
