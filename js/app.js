/* Школа щитовика — экраны приложения и запуск */
(function () {
  'use strict';
  const S = window.SHK;
  const V = S.svg;
  const B = S.B;
  const esc = S.esc;
  const E = S.engine, W = S.studio;
  const store = S.store;
  const R = S.rpg;

  const allLessons = () => S.course.reduce((a, m) => a.concat(m.lessons.map((l) => Object.assign({ module: m }, l))), []);
  const lessonById = (id) => allLessons().find((l) => l.id === id);
  const isDone = (id) => !!store.data.done[id];
  const isKnown = (l) => l.known && S.profile.known.includes(l.known);
  const crumbs = (items) => `<nav class="crumbs" aria-label="Навигация">${items.map(([t, r], i) => r ? `<a href="#${r}" data-go="${r}">${esc(t)}</a>${i < items.length - 1 ? '<span>/</span>' : ''}` : `<span>${esc(t)}</span>`).join('')}</nav>`;
  const head = (eyebrow, title, sub, cr) => `<div class="page-head">${cr || ''}${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1 class="h1">${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>`;
  const ttsRow = (label) => `<div class="row" style="margin:-6px 0 16px">${S.tts.btn(label)}</div>`;
  const levelDots = (n) => `<span class="badge" title="Сложность ${n} из 5">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span>`;
  const LVLC = ['', '#2da44e', '#0969da', '#8250df', '#fb8500', '#cf222e'];
  const xpBadge = (got, n) => got ? `<span class="badge xp got">✓ ${n} XP</span>` : `<span class="badge xp">+${n} XP</span>`;
  const nextLesson = () => {
    const L = allLessons();
    const next = L.find((l) => !isDone(l.id) && !isKnown(l)) || L.find((l) => !isDone(l.id));
    const last = store.data.last && store.data.last.startsWith('lesson.') ? lessonById(store.data.last.slice(7)) : null;
    return last && !isDone(last.id) ? last : next || null;
  };
  const modStars = (m) => {
    const ls = m.lessons;
    if (!ls.every((l) => isDone(l.id))) return 0;
    const qs = ls.map((l) => store.data.quiz[l.id]).filter(Boolean);
    const avg = qs.length ? qs.reduce((s, q) => s + q.s / q.t, 0) / ls.length : 0;
    return ls.every((l) => store.data.quiz[l.id] && store.data.quiz[l.id].s === store.data.quiz[l.id].t) ? 3 : avg >= 0.8 ? 2 : 1;
  };
  const starsHTML = (n, lbl) => `<span class="stars" aria-label="${lbl || n + ' из 3 звёзд'}">${[0, 1, 2].map((k) => `<span class="${k < n ? 'on' : ''}">★</span>`).join('')}</span>`;
  const ringNode = (pct, label, full) => { const r = 23, c = 2 * Math.PI * r; return `<span class="node${full ? ' full' : ''}"><svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true"><circle cx="26" cy="26" r="${r}" fill="none" stroke="var(--bg-muted)" stroke-width="4"/><circle cx="26" cy="26" r="${r}" fill="none" stroke="${full ? 'var(--success-em)' : 'var(--accent)'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}"/></svg><b>${label}</b></span>`; };
  const continueCTA = () => {
    const l = nextLesson();
    if (!l) return `<a class="cta" href="#game.exam" data-go="game.exam"><span class="t"><b>Курс пройден! Время босса</b><span>Итоговый экзамен: 30 вопросов из всех тем</span></span><span class="btn game">${S.icon('play')}Экзамен</span></a>`;
    const started = Object.keys(store.data.done).length > 0;
    return `<a class="cta" href="#lesson.${l.id}" data-go="lesson.${l.id}"><span class="t"><span>${started ? 'Продолжить' : 'Начать обучение'} · ${esc(modLabel(l.module))}</span><b>${esc(l.title)}</b><span>${l.min} мин · ${esc(l.module.title)}</span></span><span class="btn game" aria-hidden="true">${S.icon('play')}${started ? 'Дальше' : 'Старт'}</span></a>`;
  };

  /* ================= ГЛАВНАЯ — ЛОББИ ================= */
  S.view('home', {
    tab: 'home', top: true, live: true,
    render() {
      const info = R.info();
      const L = allLessons();
      const done = L.filter((l) => isDone(l.id)).length;
      const achs = R.achList();
      const got = achs.filter((a) => a.got).sort((a, b) => b.got - a.got);
      const streak = R.streak();
      const qs = R.quests();
      const heat = R.heat(20);
      const unread = S.sync.unread();
      const firstDay = S.dayKey(store.data.profile.since) === S.today() && done === 0;
      const showMedals = got.slice(0, 7).concat(achs.filter((a) => !a.got).slice(0, Math.max(0, 9 - Math.min(7, got.length))));
      const follow=nextLesson();
      const model=E.build(store.data.draft?.cfg||E.defaultCfg());
      return `<div class="wrap wide school-home">
        <div class="guide-head"><h1 class="h1">Мастерская</h1><a href="#profile" data-go="profile" class="level">${S.icon('trophy')} Уровень ${R.info().L}</a></div>
        <div class="welcome">
          <div class="welcome-study">
          <a href="#course" data-go="course" class="small">${done||store.data.last?'Твой курс':'Первый урок'} <span>${done} / ${L.length}</span></a>
          <div class="lesson-art">${S.topicArt(follow?.id)}</div>
          <div class="bar"><i style="width:${100*done/L.length}%"></i></div>
          <h2>${esc(follow?.title||'Итоговый экзамен')}</h2>
          <p>${follow?follow.min+' мин · Теория и практика':'Проверь знания по всем разделам'}</p>
          <div class="row"><a class="btn primary" href="#${follow?'lesson.'+follow.id:'game.exam'}" data-go="${follow?'lesson.'+follow.id:'game.exam'}">${S.icon('book')}${done||store.data.last?'Продолжить':'Начать'}</a>${follow?`<button class="btn" data-listen-id="${follow.id}">${S.icon('volume')}Слушать</button>`:''}</div></div>
          <div class="welcome-board">${S.art('board')}<div><h2>Собрать щит</h2><p>${esc(model.cfg.name)}</p><div class="pg-home"><a class="btn primary" href="#builder" data-go="builder">Открыть щит</a><a class="btn" href="#builder.3d" data-go="builder.3d">3D</a><a class="btn" href="#builder.guide" data-go="builder.guide">Гид</a><a class="btn" href="#sim" data-go="sim">Тренажёр</a></div></div></div>
        </div>
        <div class="quick-paths">${[['editor','layers','Редактор'],['ref.norms','doc','Нормы'],['ref.formulas','calc','Расчёты'],['lab.films','play','Видео и GIF']].map(([r,ic,t])=>`<a href="#${r}" data-go="${r}">${S.icon(ic)}${t}</a>`).join('')}</div>
        ${S.labEntry()}
        <section style="margin-top:24px" aria-labelledby="qh"><div class="sec-title" id="qh">${S.icon('quest')}Квесты дня<span class="small muted" style="font-weight:400;margin-left:auto">обновятся в полночь</span></div>
          <div class="list">${qs.map(({ q, have, done: ok }) => `<div class="quest${ok ? ' ok' : ''}"><span class="qi">${S.icon(ok ? 'check' : q.ic)}</span><div style="min-width:0"><div class="qt2">${esc(q.t)}${q.n > 1 ? ` · ${Math.min(have,q.n)}/${q.n}` : ""}</div><div class="bar"><i style="width:${Math.round(have / q.n * 100)}%"></i></div></div><span class="badge xp${ok ? ' got' : ''}">${ok ? '✓' : '+' + q.xp} XP</span></div>`).join('')}</div>
          ${qs.length && qs.every((x) => x.done) ? '<p class="small" style="margin-top:8px;color:var(--success)">Все квесты выполнены — бонус +50 XP получен. Так держать!</p>' : '<p class="small muted" style="margin-top:8px">Выполни все три — получишь ещё +50 XP.</p>'}
        </section>
        <section style="margin-top:24px"><div class="sec-title">${S.icon('inbox')}Разборы от Claude<a href="#claude" data-go="claude">Все</a></div>
          ${unread.length ? `<div class="list">${unread.slice(0, 3).map((x) => `<a class="issue" href="#claude.${x.id}" data-go="claude.${x.id}">${S.icon('issue', 'new')}<span style="min-width:0"><b>${esc(x.title)}</b><span>новый разбор · ${esc(S.ago(x.at))}</span></span><span class="badge info">новый</span></a>`).join('')}</div>` : `<div class="card row" style="gap:12px;flex-wrap:nowrap"><span class="cmt"><span class="who cl">${S.icon('sparkle')}</span></span><div style="flex:1;min-width:0"><b style="display:block">Спроси Claude</b><span class="small muted">Отправь щит, вопрос или фото — разбор сохранится здесь.</span></div><button class="btn sm primary" type="button" data-compose>${S.icon('send')}Отправить</button></div>`}
        </section>
        <section style="margin-top:24px"><div class="sec-title">${S.icon('flame')}Активность<span class="small muted" style="font-weight:400;margin-left:auto">${heat.total} ${S.plural(heat.total, 'действие', 'действия', 'действий')} за 20 недель</span></div><div class="card">${heat.html}</div></section>
        <section style="margin-top:24px"><div class="sec-title">${S.icon('trophy')}Достижения<a href="#profile.ach" data-go="profile.ach">Все ${achs.length}</a></div>
          <div class="card"><div class="ach-row">${showMedals.map((a) => `<span title="${esc(a.t + ' — ' + a.d)}">${R.medal(a, a.got ? '' : 'locked')}</span>`).join('')}</div>${got.length ? `<p class="small muted" style="margin-top:8px">Последнее: <b style="color:var(--fg)">${esc(got[0].t)}</b> — ${esc(got[0].d)}</p>` : '<p class="small muted" style="margin-top:8px">Первое достижение — за первый пройденный урок.</p>'}</div></section>
        ${S.installEvt && !S.isStandalone() ? `<div class="flash" style="margin-top:20px;display:flex;gap:12px;align-items:center"><span style="flex:1">Установи приложение на телефон — откроется как игра, работает без интернета.</span><button class="btn sm primary" type="button" data-install>${S.icon('install')}Установить</button></div>` : ''}
        <p class="small muted" style="margin-top:24px">Нормы в курсе — по ПУЭ (действующие главы 6-го и 7-го изданий), СП 256.1325800.2016 с изменениями, ГОСТ и ПОТЭЭ. Перед работой на объекте сверяйся с проектом и паспортами аппаратов.</p>
      </div>`;
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const hear=e.target.closest('[data-listen-id]');if(hear)S.listenLesson(hear.dataset.listenId);
        if (e.target.closest('[data-compose]')) S.sync.compose();
        if (e.target.closest('[data-install]')) S.install();
      });
      const rz = () => { if (S.current.name === 'home') S.softRender(); };
      const t = setTimeout(() => S.bus.on('rz', rz), 50);
      S.cleanup.push(() => { clearTimeout(t); S.bus.off('rz', rz); });
    }
  });
  S.install = async () => {
    if (S.installEvt) {
      const ev = S.installEvt;
      S.installEvt = null;
      try { ev.prompt(); await ev.userChoice; } catch (e) { /* ignore */ }
      S.render();
      return;
    }
    if (S.isIOS()) S.sheet('Установка на iPhone', `<ol class="prose" style="padding-left:20px"><li>Открой сайт в Safari.</li><li>Нажми кнопку «Поделиться» (квадрат со стрелкой).</li><li>Выбери «На экран „Домой“» и нажми «Добавить».</li></ol>`);
    else S.sheet('Установка', `<div class="prose"><p>В Chrome на Android: меню «⋮» → «Установить приложение» (или «Добавить на главный экран»).</p><p>На компьютере: значок установки в адресной строке Chrome или Edge.</p></div>`);
  };

  /* ================= КУРС — КАРТА УРОВНЕЙ ПО НАПРАВЛЕНИЯМ ================= */
  const modLabel = (m) => m.track === 'shchit' ? `Модуль ${m.n}` : m.trackTitle;
  S.view('course', {
    tab: 'course', top: (arg) => !arg, live: true, parent: 'course',
    render(arg) {
      const cont = nextLesson();
      const track = S.program.find((t) => t.id === (arg || cont?.module.track)) || S.program[0];
      const L = allLessons();
      const done = L.filter((l) => isDone(l.id)).length;
      const pct = L.length ? Math.round(done / L.length * 100) : 0;
      const mods = S.course.filter((m) => m.track === track.id);
      const tl = mods.reduce((a, m) => a.concat(m.lessons), []);
      const resume = tl.find(l=>l.id===cont?.id) || tl.find(l=>!isDone(l.id));
      return `<div class="wrap school-track">
        ${S.courseTabs(false)}
        <div class="bench-title"><h1 class="h1">Курс <span class="learn-total" aria-label="Пройдено ${done} из ${L.length} уроков">${done}/${L.length}</span></h1><div class="row"><a class="btn" href="#inside" data-go="inside">Внутри щита</a><a class="btn" href="#program" data-go="program">Программа</a><a class="btn" href="#repeat" data-go="repeat" aria-label="Выбрать колоду Anki">${S.icon('layers')}<span>Anki</span></a></div></div>
        <div class="bar" role="progressbar" aria-label="Пройдено уроков" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${L.length}"><i style="width:${pct}%"></i></div>
        <div class="learn-filters"><input type="search" class="inp" id="lessonFilter" placeholder="Найти урок" aria-label="Поиск по всем урокам"></div>
        <div id="lessonFound"></div><div data-tracks>
        <nav class="tabs-in" aria-label="Направления" style="margin-top:18px">${S.program.map((t) => { const n = S.course.filter((m) => m.track === t.id).reduce((x, m) => x + m.lessons.length, 0); if(!n && track.id!==t.id)return ''; return `<a href="#course.${t.id}" data-go="course.${t.id}" aria-selected="${t.id === track.id}">${esc(t.title.split(':')[0])} <span class="counter">${n}</span></a>`; }).join('')}</nav>
        ${S.missionTrail(tl)||S.trackPicture(track)}
        ${tl.length?'':'<p class="track-about muted">Уроки этого направления сейчас пишутся.</p>'}
        <div>${mods.map((m) => {
          const md = m.lessons.filter((l) => isDone(l.id)).length;
          const open = resume ? m.lessons.some(l=>l.id===resume.id) : mods[0]===m;
          const st = m.lessons.length ? modStars(m) : 0;
          const planned = m.plan.filter((p) => !m.lessons.some((l) => l.id === p.id));
          const play=(open&&resume)||m.lessons.find(l=>!isDone(l.id))||m.lessons[0];
          return `<div class="learn-module"><details class="mod"${open ? ' open' : ''}><summary title="${esc(m.sub)}">${ringNode(m.lessons.length ? md / m.lessons.length : 0, m.n, m.lessons.length > 0 && md === m.lessons.length)}<span class="mt"><b>${esc(m.title)}</b></span><span class="side">${st ? starsHTML(st) : ''}<span>${md}/${m.lessons.length}${planned.length ? ` · +${planned.length} скоро` : ''}</span></span></summary>
            ${m.lessons.map((l,i) => { const q = store.data.quiz[l.id]; const now = resume?.id === l.id; return `<a class="lrow${now?' learn-resume':''}" href="#lesson.${l.id}" data-go="lesson.${l.id}"><span class="learn-mark">${S.lessonArt(l.id,i)}<span class="dot ${isDone(l.id) ? 'done' : isKnown(l) ? 'known' : now ? 'now' : ''}">${isDone(l.id) ? S.icon('check') : ''}</span></span><span class="t"><b>${esc(l.title)}</b><span>${l.min} мин${S.missionMark(l.id)}${q ? ` · тест ${q.s}/${q.t}` : ''}${isKnown(l) && !isDone(l.id) ? ' · ты это делал' : ''}</span></span>${now?`<span class="btn primary">${done||store.data.last==='lesson.'+l.id?'Дальше':'Начать'}</span>`:xpBadge(isDone(l.id),40)}</a>`; }).join('')}
            ${planned.map((p) => `<div class="lrow" style="opacity:.55"><span class="dot"></span><span class="t"><b>${esc(p.title)}</b><span>скоро</span></span>${S.icon('lock')}</div>`).join('')}</details>${play?`<button type="button" class="btn listen-track" data-listen-id="${play.id}" aria-label="Слушать с урока «${esc(play.title)}»" title="Слушать с урока «${esc(play.title)}»">${S.icon('volume')}</button>`:''}</div>`;
        }).join('')}</div>
        </div></div>`;
    },
    mount(root){S.courseFilter(root);}
  });

  S.view('lesson', {
    tab: 'course', parent: 'course',
    render(id) {
      const L = allLessons();
      const i = L.findIndex((l) => l.id === id);
      if (i < 0) return `<div class="wrap"><div class="empty">Урок не найден. ${B.go('course', 'К списку уроков')}</div></div>`;
      const l = L[i];
      const prev = L[i - 1], next = L[i + 1];
      const q = store.data.quiz[l.id];
      const plan = S.programLessons().find((x) => x.id === l.id);
      const needs = plan ? plan.needs.map((nid) => S.lessonIndex[nid]).filter((x) => x && !isDone(x.id)) : [];
      const number=l.module.lessons.findIndex(x=>x.id===id)+1;
      return `<div class="wrap reader">
        <h1 class="h1">${esc(l.title)}</h1>
        <div class="read-bar">
          <div class="read-tools"><label class="read-index" title="Содержание урока">${S.icon('list')}<span data-pagecount></span>${S.icon('next')}<select id="jumpSection" aria-label="Содержание урока"></select></label>
          <span class="muted">${l.min} мин</span>
          <div class="read-sound" role="group" aria-label="Слушать"><button class="btn" type="button" data-listen aria-label="Слушать урок" title="Слушать весь урок">${S.icon('volume')}Урок</button><button type="button" class="btn" data-hear-section aria-label="Слушать текущую часть" title="Слушать текущую часть">Часть</button></div>
          </div>
          <div class="seg"><button data-play-tab>Игра</button><button data-read>Теория</button>${l.problems?.length?'<button data-read>Задачи</button>':''}${l.quiz?.length?'<button data-read>Тест</button>':''}</div>
          ${S.simSite?.entry(l.id)||S.simLessons?.entry(l.id)||''}
          <div class="bar read-progress"><i></i></div>
        </div>
        <article class="prose">${l.html}</article>
        ${needs.length ? `<details class="acc prerequisites"><summary>Что пригодится для этого урока</summary><div class="in"> ${needs.map((x) => `<a href="#lesson.${x.id}" data-go="lesson.${x.id}">${esc(x.title)}</a>`).join(', ')}. </div></details>` : ''}
        ${l.problems && l.problems.length ? `<section class="stack" data-part="Задачи">${l.problems.map((p, i) => `<div class="card prob"><div class="row"><h3>Задача ${i + 1} из ${l.problems.length}</h3><span class="difficulty">${['','Разминка','Как на объекте','С подвохом'][p.lvl]||'★'.repeat(p.lvl)}</span></div><div class="pq">${p.q}</div><details><summary>Показать решение</summary><div class="sol">${p.sol}<p class="answer"><b>Ответ</b> ${p.a}</p></div></details></div>`).join('')}</section>` : ''}
        ${l.quiz && l.quiz.length ? `<section class="stack" data-part="Тест"><div class="row"><b>Для зачёта — ${Math.ceil(l.quiz.length/2)} из ${l.quiz.length}</b>${q ? `<span class="badge ${q.s === q.t ? 'ok' : 'warn'}">Лучший результат ${q.s}/${q.t}</span>` : '<span class="badge xp" title="Бонус за все верные ответы">до +25 XP</span>'}</div>${S.quizHTML(l.quiz, l.id)}</section>` : ''}
        <div class="reader-steps"><button class="btn" data-prevpage title="Предыдущая часть">${S.icon('prev')}Назад</button><button class="btn primary" data-nextpage></button></div>
        ${crumbs([['Курс','course.'+l.module.track],[modLabel(l.module),null],[`Урок ${number} из ${l.module.lessons.length}`,null]])}
        ${S.fieldLink(l.id)}
        ${S.anki && S.anki.deckOf(l.id) ? S.anki.box(l.id) : ''}
        <div class="row" style="margin-top:20px"><button class="btn ${isDone(l.id) ? '' : 'game'}" type="button" data-done>${S.icon('check')}${isDone(l.id) ? 'Пройден' : 'Отметить пройденным'}</button><button class="btn" type="button" data-ask>${S.icon('chat')}Спросить Claude</button></div>
        <nav class="row lesson-nav" style="margin-top:18px" aria-label="Соседние уроки">${prev ? `<a class="btn wrap" href="#lesson.${prev.id}" data-go="lesson.${prev.id}">${S.icon('prev')}${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn wrap nx" href="#lesson.${next.id}" data-go="lesson.${next.id}">${esc(next.title)}${S.icon('next')}</a>` : ''}</nav>
      </div>`;
    },
    mount(root, id) {
      const l = lessonById(id);
      if (!l) return;
      const btn = root.querySelector('[data-done]');
      const setBtn = () => { const d = isDone(l.id); btn.classList.toggle('game', !d); btn.innerHTML = S.icon('check') + (d ? 'Пройден' : 'Отметить пройденным'); };
      if (l.quiz) S.mountQuiz(root, l.quiz, l.id, (s, t) => { if (s / t >= 0.5) { store.markDone(l.id); setBtn(); } });
      btn.addEventListener('click', () => {
        if (isDone(l.id)) { store.unmarkDone(l.id); setBtn(); }
        else { store.markDone(l.id); setBtn(); }
      });
      S.readLesson(root,l);
      root.querySelector('[data-ask]').addEventListener('click', () => S.sync.compose({ type: 'question', title: 'Вопрос по уроку: ' + l.title, lesson: l.id }));
    }
  });

  /* ================= СПРАВОЧНИК ================= */
  const REF = [
    ['formulas', 'Формулы', 'calc', () => S.formulas.length, 'Ток, мощность, сечение, потери, КЗ, утечки — с калькуляторами'],
    ['devices', 'Аппараты', 'panel', () => S.devices.length, 'Что это, как выбрать и подключить'],
    ['tables', 'Таблицы', 'list', () => S.tables.length, 'ПУЭ 1.3, номиналы, IP, цвета, высоты, нормы испытаний'],
    ['norms', 'Нормы', 'doc', () => S.norms.length, 'ПУЭ, СП 256, ГОСТ, ПОТЭЭ и главные правила'],
    ['symbols', 'Обозначения', 'target', () => S.SYMS.length, 'УГО и буквенные коды на схемах'],
    ['glossary', 'Словарь', 'book', () => S.glossary.length, 'Все термины простыми словами']
  ];
  const refNav = (cur) => `<nav class="section-switch" aria-label="Разделы справочника"><a href="#ref" data-go="ref">${S.icon('ref')}Справочник</a><select class="inp" aria-label="Перейти в раздел" data-ref-pick>${REF.map(([id,t])=>`<option value="${id}"${cur===id?' selected':''}>${t}</option>`).join('')}</select></nav>`;
  S.view('ref', {
    tab: 'ref', top: (arg) => !arg,
    render(arg) {
      if (arg === 'formulas') return refFormulas();
      if (arg === 'devices') return refDevices();
      if (arg === 'tables') return refTables();
      if (arg === 'norms') return refNorms();
      if (arg === 'symbols') return refSymbols();
      if (arg === 'glossary') return refGlossary();
      return `<div class="wrap">${head('', 'Справочник', '')}
        <a href="#products" data-go="products" class="ref-showcase">${S.hero('products','Аппараты и щиты','Сравнить модели и открыть паспорт')}${S.icon('next')}</a>
        <div class="guide-directory"><a href="#gear" data-go="gear">${S.art('gear')}<span><b>Оборудование</b><small>Провода, монтаж, приборы</small></span>${S.icon('next')}</a>
        <a href="#inside" data-go="inside">${S.art('devices')}<span><b>Внутри щита</b><small>Как устроены аппараты</small></span><em>${S.atlasData.length}</em></a>
        ${REF.map(([id,t,ic,n])=>`<a href="#ref.${id}" data-go="ref.${id}">${S.art(id)}<span><b>${t}</b><small>${({formulas:'Посчитать по формуле',devices:'Разобрать маркировку',tables:'Токи, сечения и размеры',norms:'Найти пункт или правило',symbols:'Прочитать схему',glossary:'Понять термин'})[id]}</small></span><em>${n()}</em></a>`).join('')}</div>
        <p class="muted" style="margin-top:18px">Для подбора защиты проверь условия прокладки, допустимый ток кабеля и параметры сети. В разделе «Нормы» есть поиск и памятка приёмки.</p>
      </div>`;
    },
    mount(root, arg) {
      if (arg === 'glossary') mountGlossary(root);
      if (arg === 'norms') { W.normSearch(root); root.querySelector('[data-accept]').onclick=W.acceptance; }
      const pages = root.querySelector('[data-ref-pick]');
      if (pages) pages.onchange = () => S.go('ref.' + pages.value);
      const tables = root.querySelector('[data-table-pick]');
      if (tables) tables.onchange = () => {
        const target = document.getElementById('t-' + tables.value);
        if (!target) return;
        root.querySelectorAll('[data-table-index]').forEach(x=>x.hidden=x!==target);
      };
    },
    parent: (arg) => arg ? 'ref' : 'home'
  });
  function refFormulas() {
    return `<div class="wrap">${head('', 'Формулы и калькуляторы', '')}${refNav('formulas')}
      <div class="stack-lg">${S.formulaCats.map((c) => { const fs = S.formulas.filter((f) => f.cat === c); return fs.length ? `<section class="stack-sm"><h2 class="h3">${c}</h2><div class="list">${fs.map((f) => `<a class="li" href="#formula.${f.id}" data-go="formula.${f.id}"><span class="t"><b>${esc(f.name)}</b><span class="mono">${S.strip(f.f)}</span></span>${store.data.xp['f:' + f.id] ? `<span class="badge ok">${S.icon('check')}считал</span>` : ''}${S.icon('next')}</a>`).join('')}</div></section>` : ''; }).join('')}</div></div>`;
  }
  S.view('formula', {
    tab: 'ref', parent: 'ref.formulas',
    render(id) {
      const f = S.formulaById[id];
      if (!f) return '<div class="wrap"><div class="empty">Формула не найдена.</div></div>';
      return `<div class="wrap">${head(esc(f.cat), esc(f.name), '', crumbs([['Справочник', 'ref'], ['Формулы', 'ref.formulas']]))}${ttsRow()}
        <div class="stack">${S.formulaLab(f)}<details class="acc"><summary>Обозначения и единицы</summary><div class="in"><dl class="kv">${f.vars.map((v) => `<dt>${v[0]}</dt><dd>${esc(v[1])}${v[2] ? `, <span class="mono">${v[2]}</span>` : ''}</dd>`).join('')}</dl></div></details>
        <div data-calc="${f.id}"></div><p class="prose">${f.about}</p>${B.ex(`<p>${f.ex}</p>`)}
        ${f.lesson ? `<p>${B.go('lesson.' + f.lesson, 'Подробнее в уроке')}</p>` : ''}</div></div>`;
    }
  });
  function refDevices() {
    return `<div class="wrap">${head('', 'Аппараты', '')}${refNav('devices')}
      <div class="stack-lg">${S.deviceCats.map((c) => { const ds = S.devices.filter((d) => d.cat === c); return ds.length ? `<section class="stack-sm"><h2 class="h3">${c}</h2><div class="list">${ds.map((d) => `<a class="li" href="#device.${d.id}" data-go="device.${d.id}"><span class="guide-face">${d.face?S.devCard(d.face):S.art(d.id==='box'?'board':'symbols')}<small>${esc(d.code)}</small></span><span class="t"><b>${esc(d.name)}</b><span>${esc(d.short)}</span></span>${S.icon('next')}</a>`).join('')}</div></section>` : ''; }).join('')}</div></div>`;
  }
  const symFor = (name) => {
    const f = { mcb: (x) => V.sym.mcb(x, 8, 64), rcd: (x) => V.sym.rcd(x, 8, 64), rcbo: (x) => V.sym.rcbo(x, 8, 64), sw: (x) => V.sym.sw(x, 8, 64), spd: (x) => V.sym.spd(x, 4, 72), rn: (x) => V.sym.rn(x, 8, 64), meter: (x) => V.sym.meter(x, 8, 64), km: (x) => V.sym.contact(x, 8, 64, 'km'), fuse: (x) => V.sym.fuse(x, 8, 64), ct: (x) => V.ln(x, 8, x, 72) + V.sym.ct(x, 40) }[name];
    return f ? V.svg(80, 90, f(40), { width: 80, label: 'Условное обозначение' }) : '';
  };
  S.view('device', {
    tab: 'ref', parent: 'ref.devices',
    render(id) {
      const d = S.devices.find((x) => x.id === id);
      if (!d) return '<div class="wrap"><div class="empty">Аппарат не найден.</div></div>';
      const list = (arr) => arr && arr.length ? `<ul>${arr.map((x) => `<li>${x}</li>`).join('')}</ul>` : '';
      return `<div class="wrap">${head(`${esc(d.cat)} · код ${esc(d.code)}`, esc(d.name), esc(d.alt), crumbs([['Справочник', 'ref'], ['Аппараты', 'ref.devices']]))}${ttsRow()}
        ${S.productLink?.(d.id)||''}<div class="row" style="align-items:flex-end;gap:18px">${d.face ? `<figure class="ill" style="padding:6px">${S.devCard(d.face)}<figcaption>так выглядит</figcaption></figure>` : ''}${d.sym ? `<figure class="ill" style="padding:6px">${symFor(d.sym)}<figcaption>на схеме</figcaption></figure>` : ''}</div>
        <div class="prose" style="margin-top:16px"><p>${d.what}</p>${S.devExtra && S.devExtra[d.id] ? `</div>${S.devExtra[d.id]()}<div class="prose" style="margin-top:16px">` : ""}
        ${d.marks && d.marks.length ? `<h2>Что написано на корпусе</h2>${B.tbl(['Надпись', 'Значит'], d.marks.map((m) => [`<span class="mono">${esc(m[0])}</span>`, esc(m[1])]))}` : ''}
        <h2>Как подключить</h2>${list(d.connect)}
        ${d.choose && d.choose.length ? `<h2>Как выбрать</h2>${list(d.choose)}` : ''}
        ${d.mistakes && d.mistakes.length ? B.bad(list(d.mistakes)) : ''}
        ${d.lesson ? `<p>${B.go('lesson.' + d.lesson, 'Урок по теме')}</p>` : ''}</div></div>`;
    },
    mount(root, id) { if (S.devMount && S.devMount[id]) S.devMount[id](root); }
  });
  function refTables() {
    return `<div class="wrap"><div class="guide-head"><h1 class="h1">Таблицы</h1>${S.tts.btn('Слушать')}</div>${refNav('tables')}
      <label class="table-pick"><select class="inp" aria-label="Выбери таблицу" data-table-pick>${S.tables.map((t,i) => `<option value="${t.id}">${i+1}. ${esc(t.title)}</option>`).join('')}</select></label>
      <div class="stack-lg">${S.tables.map((t,i) => `<section class="stack-sm" id="t-${t.id}" data-table-index="${i}" ${i?'hidden':''}><div class="table-illustration">${S.art(/кабел|мед|сечен|провод/i.test(t.title)?'tables':/автомат|узо/i.test(t.title)?'board':'formulas')}<h2 class="h3">${esc(t.title)}</h2></div>${t.about ? `<p class="small muted">${esc(t.about)}</p>` : ''}${B.tbl(t.head, t.rows, t.cap)}</section>`).join('')}</div></div>`;
  }
  function refNorms() {
    return `<div class="wrap">${head('', 'Нормы и правила', '')}${refNav('norms')}<div class="row" style="margin-bottom:16px"><input type="search" class="inp" id="normFilter" style="flex:1 1 270px" placeholder="Например, 7.1.83 или ток утечки" aria-label="Поиск по нормам, таблицам и формулам"><button class="btn" data-accept>${S.icon('check')}Приёмка</button>${S.tts.btn('Слушать')}</div><div id="normMatches" class="stack"></div>
      <section class="stack-sm"><h2 class="h3">Главные правила щитовика</h2><div class="list">${S.rules.map((r, i) => `<div class="li" style="cursor:default"><span class="mono small" style="color:var(--fg-muted);width:22px">${i + 1}</span><span class="t"><b style="font-weight:500">${esc(r[0])}</b><span class="mono">${esc(r[1])}</span></span></div>`).join('')}</div></section>
      <section class="stack-sm" style="margin-top:26px"><h2 class="h3">Документы</h2><div class="list">${S.norms.map((n) => `<a class="li" href="#norm.${n.id}" data-go="norm.${n.id}"><span class="badge">${esc(n.kind)}</span><span class="t"><b>${esc(n.code)}</b><span>${esc(n.title)}</span></span>${S.icon('next')}</a>`).join('')}</div></section></div>`;
  }
  S.view('norm', {
    tab: 'ref', parent: 'ref.norms',
    render(id) {
      const n = S.norms.find((x) => x.id === id);
      if (!n) return '<div class="wrap"><div class="empty">Документ не найден.</div></div>';
      return `<div class="wrap">${head(esc(n.kind), esc(n.code), esc(n.title), crumbs([['Справочник', 'ref'], ['Нормы', 'ref.norms']]))}${ttsRow()}<div class="prose"><p>${esc(n.about)}</p><h2>Что важно щитовику</h2><ul>${n.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div></div>`;
    }
  });
  function refSymbols() {
    const codes = S.tables.find((t) => t.id === 'letters');
    return `<div class="wrap">${head('', 'Обозначения на схемах', 'Условные графические обозначения (УГО) по ГОСТ 2.755, 2.721, 2.727 и буквенные коды по ГОСТ 2.710. Изображения на планах — ГОСТ 21.210.')}${refNav('symbols')}
      <div class="grid-2">${S.SYMS.map(([n, f]) => `<div class="card" style="text-align:center">${V.svg(120, 100, f(60), { width: 120, label: n })}<div class="small" style="margin-top:4px">${esc(n)}</div></div>`).join('')}</div>
      <section class="stack-sm" style="margin-top:22px"><h2 class="h3">Буквенные коды</h2>${B.tbl(codes.head, codes.rows, codes.cap)}</section>
      <p style="margin-top:14px">${B.go('game.symbols', 'Потренироваться: «Угадай обозначение»')}</p></div>`;
  }
  function refGlossary() {
    const seen = Object.keys(store.data.xp).filter((k) => k.startsWith('t:')).length;
    return `<div class="wrap">${head('', 'Словарь', `Изучено ${seen} из ${S.glossary.length}.`)}${refNav('glossary')}${ttsRow('Слушать словарь')}
      <input class="inp" id="gq" aria-label="Поиск по словарю" type="search" placeholder="Найти термин: PEN, УЗО, ПуГВ…" autocomplete="off" style="margin-bottom:14px">
      <div class="list" id="glist">${S.glossary.map((g) => `<details class="acc" style="border:0;border-radius:0;border-top:1px solid var(--border-muted)" data-s="${esc((g.term + ' ' + (g.alt || '') + ' ' + S.strip(g.def)).toLowerCase())}" data-gid="${esc(g.id)}"><summary><span>${esc(g.term)}${g.alt ? `<span class="small muted" style="font-weight:400">${esc(g.alt)}</span>` : ''}</span></summary><div class="in"><p>${g.def}</p>${g.go ? `<p style="margin-top:8px">${B.go(g.go, 'Подробнее')}</p>` : ''}</div></details>`).join('')}</div></div>`;
  }
  function mountGlossary(root) {
    const q = root.querySelector('#gq');
    const empty = document.createElement('p');
    empty.className = 'empty'; empty.hidden = true; empty.textContent = 'Такого термина нет. Попробуй другое слово.';
    root.querySelector('#glist').after(empty);
    q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); S.$$('#glist > details', root).forEach((d) => { d.hidden = !d.dataset.s.includes(v); }); empty.hidden = !!root.querySelector('#glist > details:not([hidden])'); });
    S.$$('#glist > details', root).forEach((d) => d.addEventListener('toggle', () => { if (d.open) S.bus.emit('term', d.dataset.gid); }));
  }

  /* ================= ПРАКТИКА ================= */
  const GAMEC = { wire: ['#1f6feb', '#54aeff'], errors: ['#cf222e', '#ff8182'], trip: ['#bf8700', '#f2cc60'], pick: ['#1a7f37', '#4ac26b'], phases: ['#8250df', '#c297ff'], order: ['#bc4c00', '#fb8f44'], symbols: ['#0550ae', '#218bff'], colors: ['#bf3989', '#ff80c8'], calc: ['#116329', '#2da44e'], control: ['#6639ba', '#a475f9'], exam: ['#24292f', '#cf222e'] };
  const medal = (p) => p >= 100 ? '<span class="medal-s b3" title="Золото: 100 %">★</span>' : p >= 80 ? '<span class="medal-s b2" title="Серебро: от 80 %">★</span>' : p >= 50 ? '<span class="medal-s b1" title="Бронза: от 50 %">★</span>' : '';
  S.view('practice', {
    tab: 'practice', top: (arg) => !arg, parent: 'practice', live: true,
    render(arg) {
      const projs = S.projects.filter((p) => !p.photos).sort((a, b) => a.level - b.level);
      const g = S.games;
      const pdone = projs.filter((p) => store.data.xp['ps:' + p.id] || store.data.xp['ctl:' + p.control]).length;
      return `<div class="wrap wide">${head('', 'Практика', '')}
        <nav class="practice-links" aria-label="Виды практики">
          <a href="#practice" data-go="practice" aria-current="${arg !== 'games'?'page':'false'}">${S.icon('home')}Проекты</a>
          <a href="#practice.games" data-go="practice.games" aria-current="${arg==='games'?'page':'false'}">${S.icon('game')}Мини-игры</a>
          <a href="#photos" data-go="photos">${S.icon('photo')}Щиты с фото</a>
          ${S.exams ? `<a href="#exam" data-go="exam">${S.icon('exam')}Экзамены</a>` : ''}
        </nav>
        ${arg==='games'?S.labEntry():''}<a href="#sim" data-go="sim" class="btn">${S.icon("game")}Тренажёр электрика · 3D</a><section ${arg==='games'?'hidden':''} class="mission-list"><div class="guide-head"><h2 class="h3">Выбери объект</h2><span>${pdone} из ${projs.length}</span></div>
          <div class="missions">${projs.map((p,i) => { const ok = p.control ? store.data.xp['ctl:' + p.control] : store.data.xp['ps:' + p.id]; return `<a href="#project.${p.id}" data-go="project.${p.id}"><div class="mission-img">${S.siteArt(p.id)}</div><div><small>${ok?'✓ Пройдено':`Уровень ${p.level} · +${p.control?25:40} XP`}</small><b>${esc(p.title)}</b><span>${esc(p.sub)}</span></div>${S.icon('next')}</a>`; }).join('')}</div></section>
        <section ${arg==='games'?'':'hidden'} style="margin-top:24px"><div class="sec-title">${S.icon('game')}Мини-игры <span class="counter">${S.gameOrder.length}</span></div>
          <div class="grid games">${S.gameOrder.map((id) => { const c = GAMEC[id] || ['#1f6feb', '#54aeff']; const best = store.data.games[id] || 0; return `<a class="arcade" href="#game.${id}" data-go="game.${id}">${id === 'exam' ? '<span class="boss">БОСС</span>' : ''}<span class="art" style="--g1:${c[0]};--g2:${c[1]}">${S.icon(g[id].icon)}${best ? `<span class="lvlb">${best}%</span>` : ''}</span><span class="bd"><b>${esc(g[id].title)}</b><p>${esc(g[id].sub)}</p><span class="ft">${best ? `${medal(best)}<span>${best}%</span>` : '<span class="badge info">новая</span>'}<span class="play">ИГРАТЬ ▶</span></span></span></a>`; }).join('')}</div></section>
      </div>`;
    }
  });
  S.view('game', {
    tab: 'practice', parent: 'practice',
    render(id) {
      const g = S.games[id];
      if (!g) return '<div class="wrap"><div class="empty">Игра не найдена.</div></div>';
      const best = store.data.games[id] || 0;
      return `<div class="wrap">${crumbs([['Практика', 'practice'], [g.title, null]])}<div class="page-head" style="margin-top:8px"><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="type-card"><span class="ti" style="width:44px;height:44px;background:linear-gradient(135deg,${(GAMEC[id] || [])[0]},${(GAMEC[id] || [])[1]})">${S.icon(g.icon)}</span></span><div style="flex:1;min-width:0"><h1 class="h1">${esc(g.title)}</h1><p class="muted">${esc(g.sub)}</p></div></div><div class="row small muted">${best ? `${medal(best)} Рекорд: ${best}%` : 'Медали: бронза от 50 %, серебро от 80 %, золото — 100 %'}</div></div><div id="gameBox"></div></div>`;
    },
    mount(root, id) { const g = S.games[id]; if (g) g.mount(root.querySelector('#gameBox')); }
  });

  /* ---------- общий блок результата щита ---------- */
  const RT = [['steps', 'Шаги'], ['panel', 'Щит'], ['scheme', 'Схема'], ['groups', 'Группы'], ['bom', 'Смета'], ['checks', 'Проверки']];
  S.resultsUI = function (el, R0, opts) {
    opts = opts || {};
    const R1 = R0;
    const nErr = R1.checks.filter((c) => c.level === 'err').length, nWarn = R1.checks.filter((c) => c.level === 'warn').length;
    let tab = opts.tab || (R1.blocked ? 'checks' : 'steps');
    let si = 0;
    const panelSVG = S.renderPanel(R1);
    const vbW = Number((panelSVG.match(/viewBox="[^"]*?\s([\d.]+)\s[\d.]+"/) || [])[1]) || 400;
    const stepsDone = () => opts.pid && store.data.xp['ps:' + opts.pid];
    const summary = `<div class="row" style="gap:6px"><span class="badge">${R1.three ? '3 фазы' : '1 фаза'} · ${S.fmt(R1.cfg.kw)} кВт</span><span class="badge">вводной ${R1.devices.find((d) => d.role === 'input').curve || ''}${R1.totals.inRating}</span><span class="badge">${R1.devices.length} аппаратов</span><span class="badge">${R1.enclosure.modules} мод.</span>${nErr ? `<span class="badge bad">${nErr} ошиб.</span>` : ''}${nWarn ? `<span class="badge warn">${nWarn} замеч.</span>` : ''}${!nErr && !nWarn ? '<span class="badge ok">замечаний нет</span>' : ''}${opts.pid ? (stepsDone() ? '<span class="badge xp got">✓ 40 XP</span>' : '<span class="badge xp">+40 XP за сборку</span>') : ''}</div>`;
    el.innerHTML = opts.edit ? '<div data-rbody></div>' : `<div class="stack">${summary}<div class="tabs-in" role="tablist">${RT.map(([k, t]) => `<button type="button" role="tab" data-rt="${k}" aria-selected="${k === tab}">${t}${k === 'checks' && (nErr || nWarn) ? ` <span class="counter">${nErr + nWarn}</span>` : ''}</button>`).join('')}</div><div data-rbody></div></div>`;
    { const sm = el.querySelector('.stack > .row'); if (sm && S.openInEditor && !R1.blocked) { sm.insertAdjacentHTML('beforeend', `<button class="btn sm" type="button" data-toed>${S.icon('edit')}В редактор щита</button>`); sm.querySelector('[data-toed]').addEventListener('click', () => S.openInEditor(R1.cfg)); } }
    const body = el.querySelector('[data-rbody]');
    const legend = `<div class="legend">${(R1.three?['L1','L2','L3','N','PE']:['L1','N','PE']).map((c) => `<span><i class="wire-sw" style="${V.swatch(c)}"></i>${c === 'L1' ? (R1.three ? 'L1' : 'L — фаза') : c}</span>`).join('')}</div>`;
    const draw = () => {
      if (tab === 'steps' && R1.blocked) {
        body.innerHTML='<div class="flash warn">Сначала исправь ошибки на вкладке «Проверки». Учебные шаги недоступны.</div>';
      } else if (tab === 'steps') {
        const s = R1.steps[si];
        const last = si === R1.steps.length - 1;
        if(!body.querySelector('.guided')){
          body.innerHTML = `<div class="guided"><div class="guide-picture">${S.zoomBox(panelSVG, { min: 0, h: '64vh' })}</div>
            <div class="stack"><div class="steps-nav">
              <button class="btn sm" type="button" data-sp aria-label="Предыдущий шаг">${S.icon('prev')}</button>
              <input type="range" min="0" max="${R1.steps.length - 1}" data-sr aria-label="Шаг сборки" style="flex:1;accent-color:var(--accent)">
              <span class="mono small" data-number style="min-width:52px;text-align:center"></span>
              <button class="btn sm primary" type="button" data-sn aria-label="Следующий шаг">${S.icon('next')}</button>
            </div><div class="step-card stack-sm" aria-live="polite"></div>${legend}</div></div>`;
          S.enhance(body);
          body.querySelector('[data-z="0"]').setAttribute('aria-label','Вписать щит');
        }
        body.querySelector('[data-sp]').disabled=si===0;
        body.querySelector('[data-sn]').disabled=last;
        body.querySelector('[data-sr]').value=si;
        body.querySelector('[data-number]').textContent=`${si+1}/${R1.steps.length}`;
        body.querySelector('.step-card').innerHTML=`<div class="n">Шаг ${si+1} из ${R1.steps.length}</div><div class="h3">${esc(s.title)}</div><p>${esc(s.text)}</p>${s.why ? `<p class="small muted">${S.icon('info')} ${esc(s.why)}</p>` : ''}${last ? `<div class="flash ok">${S.icon('check')} Сборка пройдена до конца.${opts.pid ? ' Награда за проект начислена.' : ''}</div>` : ''}`;
        S.panelHighlight(body, si>0 && s.hl && Object.keys(s.hl).length ? s.hl : null);
        if (last && opts.pid) S.bus.emit('steps', opts.pid);
        else if (last) { store.bump('steps'); store.touch('award'); }
        requestAnimationFrame(() => { const box = body.querySelector('.svgbox'); const g = body.querySelector('.panel-svg .glow'); if (box && g) { const br = box.getBoundingClientRect(), gr = g.getBoundingClientRect(); box.scrollTo({ left: Math.max(0, box.scrollLeft + gr.left - br.left - box.clientWidth / 2 + Math.min(gr.width, box.clientWidth) / 2), top: Math.max(0, box.scrollTop + gr.top - br.top - box.clientHeight / 2 + Math.min(gr.height, box.clientHeight) / 2), behavior: 'smooth' }); } });
      } else if (tab === 'panel') {
        W.board(body,R1,panelSVG,opts);
      } else if (tab === 'scheme') {
        const sl = S.renderSingleLine(R1);
        const w = Number((sl.match(/width="([\d.]+)"/) || [])[1]) || 800;
        body.innerHTML = `${S.zoomBox(sl, { min: w, h: '75vh' })}<p class="small muted" style="margin-top:8px">Однолинейная схема: сверху ввод, ниже группы с таблицей. Так рисуют схему на дверцу щита.</p>`;
        S.enhance(body);
      } else if (tab === 'groups') {
        body.innerHTML = `<div class="stack">${S.renderPhaseBars(R1)}${S.renderGroupsTable(R1)}${S.renderCableJournal ? `<h3 class="h3">Кабельный журнал</h3>${S.renderCableJournal(R1)}` : ''}</div>`;
      } else if (tab === 'bom') {
        body.innerHTML = `<div class="stack"><div data-estimate></div><div class="row"><button class="btn sm" type="button" data-exp="txt">${S.icon('download')}Скачать всё текстом</button><button class="btn sm" type="button" data-exp="svg">${S.icon('download')}Скачать схему щита (SVG)</button><button class="btn sm" type="button" data-exp="copy">${S.icon('copy')}Скопировать</button></div></div>`;
        W.estimate(body.querySelector('[data-estimate]'),R1,opts);
      } else if (tab === 'checks') {
        body.innerHTML = `<div class="stack">${R1.lines.length?`<div><button class="btn" data-compare>${S.icon('upload')}Сверить с фото или PDF</button></div>`:''}${S.renderChecks(R1)}${W.audit(R1)}<div class="card stack-sm"><b>Второе мнение</b><p class="small muted">Здесь можно подготовить запрос на разбор. На GitHub содержимое опубликованной заявки будет общедоступным. Файлы из ручной сверки в заявку не входят.</p><div class="row"><button class="btn sm primary" type="button" data-sendpanel>${S.icon('send')}Подготовить запрос</button>${S.ai && S.ai.state === 'ready' ? `<button class="btn sm" type="button" data-review>${S.icon('sparkle')}Быстрая проверка ИИ</button>` : ''}</div><div data-revout></div></div></div>`;
      }
    };
    el.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-rt]');
      if (t) { tab = t.dataset.rt; S.$$('[data-rt]', el).forEach((b) => b.setAttribute('aria-selected', String(b === t))); draw(); return; }
      if (e.target.closest('[data-sp]')) { si = Math.max(0, si - 1); draw(); return; }
      if (e.target.closest('[data-sn]')) { si = Math.min(R1.steps.length - 1, si + 1); draw(); return; }
      const ex = e.target.closest('[data-exp]');
      if (ex) { exportR(R1, ex.dataset.exp, panelSVG); return; }
      if (e.target.closest('[data-compare]')) { W.compare(R1); return; }
      if (e.target.closest('[data-sendpanel]')) { S.sync.compose({ type: 'panel', cfg: R1.cfg, title: 'Проверь щит: ' + (R1.cfg.name || 'щит') }); return; }
      if (e.target.closest('[data-review]')) { S.ai.review(R1, el.querySelector('[data-revout]')); }
    });
    el.addEventListener('input', (e) => { if (e.target.matches('[data-sr]')) { si = Number(e.target.value); draw(); } });
    draw();
  };
  const cssResolve = (svg) => {
    const cs = getComputedStyle(document.documentElement);
    let out = svg;
    for (let k = 0; k < 3 && /var\(--/.test(out); k++) out = out.replace(/var\((--[a-z0-9-]+)\)/gi, (m, v) => (cs.getPropertyValue(v) || '#000').trim() || '#000');
    return out;
  };
  async function exportR(R1, kind, panelSVG) {
    const name = (R1.cfg.name || 'shchit').replace(/[^\wА-Яа-яЁё -]+/g, '').trim().replace(/\s+/g, '_') || 'shchit';
    if (kind === 'copy') { S.copy(S.exportText(R1)); return; }
    if (kind === 'svg') { await S.saveFile(name + '_shchit.svg', cssResolve(panelSVG).replace('<svg ', '<svg style="background:#fff" '), 'image/svg+xml'); return; }
    await S.saveFile(name + '.txt', S.exportText(R1), 'text/plain;charset=utf-8');
  }

  /* ================= ПРОЕКТ ================= */
  S.view('project', {
    tab: 'practice', parent: 'practice',
    render(id) {
      const p = S.projects.find((x) => x.id === id);
      if (!p) return '<div class="wrap"><div class="empty">Проект не найден.</div></div>';
      if (p.photos) { setTimeout(() => S.go('photos', { replace: true }), 0); return '<div class="wrap"></div>'; }
      return `<div class="wrap wide">${crumbs([['Практика', 'practice'], [p.title, null]])}<div class="page-head" style="margin-top:8px"><div class="row"><span class="badge"><span class="lang"><i style="background:${LVLC[p.level]}"></i></span>${p.control ? 'Автоматика' : 'Щит'}</span>${levelDots(p.level)}</div><h1 class="h1" style="margin-top:6px">${esc(p.title)}</h1><p class="muted">${esc(p.sub)}</p><div class="row" style="margin-top:8px">${S.tts.btn('Слушать проект')}</div></div>
        <div class="project-intro">${S.siteArt(p.id)}<div class="prose">${p.intro}</div></div>
        ${p.cfg ? `<div class="row" style="margin-bottom:12px"><button class="btn primary" type="button" data-open>${S.icon('panel')}Открыть в конструкторе</button><span class="small muted">там можно менять потребителей и аппараты</span></div><div id="projRes"></div>` : ''}
        ${p.control ? `<div id="ctlBox"></div>` : ''}
        ${p.tips ? `<div class="box tip" style="margin-top:16px"><div class="lbl">${S.icon('check')}Советы</div><ul>${p.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}</div>`;
    },
    mount(root, id) {
      const p = S.projects.find((x) => x.id === id);
      if (!p) return;
      if (p.cfg) {
        const R1 = E.build(p.cfg);
        S.resultsUI(root.querySelector('#projRes'), R1, { pid: p.id });
        root.querySelector('[data-open]').addEventListener('click', () => { loadIntoBuilder(p.cfg); });
      }
      if (p.control) S.mountControl(root.querySelector('#ctlBox'), p.control);
    }
  });

  /* ================= ТВОИ ЩИТЫ ================= */
  S.view('photos', {
    tab: 'practice', parent: 'practice',
    render() {
      const pinSeen = (ph, i) => !!store.data.xp['pn:' + ph + ':' + i];
      return `<div class="wrap wide">${crumbs([['Практика', 'practice'], ['Твои щиты', null]])}<div class="page-head" style="margin-top:8px"><h1 class="h1">Твои щиты: офис</h1><p class="muted">Разбор фото, которые ты прислал. Нажимай на жёлтые метки — появится объяснение. Изучи все метки фото — +15 XP.</p><div class="row" style="margin-top:8px">${S.tts.btn('Слушать разбор фото')}</div></div>
        <section class="stack"><h2 class="h2">Как связаны щиты</h2><div class="row" style="align-items:flex-start;gap:18px"><figure class="ill" style="flex:1 1 320px;max-width:460px">${S.photoSystemSVG()}</figure><div class="prose" style="flex:1 1 300px">
          <p>На снимке четыре щита. В учебной схеме питание от здания проходит через <b>щит учёта (ЩУ)</b> к трём другим щитам.</p>
          <p>В примере <b>ЩР-1</b> и <b>ЩР-2</b> питают рабочие места, <b>ЩО</b> — шесть групп освещения. На фото 2 видна маркировка автоматов, но подключённых проводов не видно.</p>
          ${B.warn('<p><b>Связи на схеме условные.</b> Подтвердить по фото путь питания, защиту и сечение жил нельзя. Не открывай щиты и не выполняй переключения в здании. Проверку проводит уполномоченный персонал.</p>')}
          <p>Почти всё внутри — EKF: автоматы ВА 47-63 и ВА 47-100, дифавтоматы АВДТ-63М, счётчик СКАТ 315, автоматы AVERES (бренд EKF).</p></div></div></section>
        <div class="stack-lg" style="margin-top:28px">${S.photos.map((ph, pi) => { const all = ph.pins.every((_, i) => pinSeen(ph.id, i)); return `<section class="stack" aria-labelledby="ph-${ph.id}"><div class="row"><h2 class="h2" id="ph-${ph.id}" style="flex:1">Фото ${pi + 1}. ${esc(ph.title)}</h2>${all ? `<span class="badge ok">${S.icon('check')}изучено</span>` : `<span class="badge xp">+15 XP</span>`}</div>
          <div class="row" style="align-items:flex-start;gap:16px"><div class="photo-wrap" style="flex:1 1 300px;max-width:${ph.w > ph.h ? 760 : 480}px"><img src="${ph.src}" alt="${esc(ph.title)}" width="${ph.w}" height="${ph.h}" decoding="async"><svg viewBox="0 0 ${ph.w} ${ph.h}" aria-hidden="false">${ph.pins.map((p, i) => `<g class="pin${pinSeen(ph.id, i) ? ' seen' : ''}" data-ph="${ph.id}" data-pi="${i}" role="button" tabindex="0" aria-label="${esc(p.t)}"><circle cx="${p.x}" cy="${p.y}" r="${ph.w > 1000 ? 30 : 34}"/><text x="${p.x}" y="${p.y + 1}">${i + 1}</text></g>`).join('')}</svg></div>
          <div style="flex:1 1 280px;min-width:0" class="stack-sm"><div class="box ex" data-pinbox="${ph.id}"><div class="lbl">${S.icon('info')}Нажми на метку</div><p>На фото ${ph.pins.length} меток.</p></div>
          <ol class="small" style="padding-left:20px;margin:0">${ph.pins.map((p, i) => `<li><button type="button" class="lnk" data-ph="${ph.id}" data-pi="${i}">${esc(p.t)}</button></li>`).join('')}</ol>
          ${(() => { const pp = S.photoPanels.find((x) => x.photo === ph.id); return pp ? `<div class="row"><button class="btn primary sm" type="button" data-wire="${pp.id}">${S.icon('cable')}Разобрать схему</button><button class="btn sm" type="button" data-openb="${pp.id}">${S.icon('panel')}В конструктор</button></div>` : ''; })()}</div></div>
          <div data-wirebox="${(S.photoPanels.find((x) => x.photo === ph.id) || {}).id || ''}"></div></section>`; }).join('')}</div>
        <div class="box tip" style="margin-top:24px"><div class="lbl">${S.icon('camera')}Есть ещё фото?</div><p>Подготовь вопрос по снимку. До передачи скрой лица, адреса, номера и чужие данные. По одному фото нельзя подтвердить исправность щита.</p><p><button class="btn sm primary" type="button" data-sendphoto>${S.icon('camera')}Подготовить вопрос</button></p></div>
      </div>`;
    },
    mount(root) {
      const showPin = (phId, i) => {
        const ph = S.photos.find((x) => x.id === phId);
        const p = ph.pins[i];
        const box = root.querySelector(`[data-pinbox="${phId}"]`);
        box.innerHTML = `<div class="lbl">${S.icon('info')}Метка ${i + 1}</div><b>${esc(p.t)}</b><p>${esc(p.d)}</p>`;
        S.$$(`.pin[data-ph="${phId}"]`, root).forEach((g) => { g.classList.toggle('on', Number(g.dataset.pi) === i); });
        const g = root.querySelector(`.pin[data-ph="${phId}"][data-pi="${i}"]`); if (g) g.classList.add('seen');
        S.bus.emit('pin', { ph: phId, i });
      };
      root.addEventListener('click', (e) => {
        const pin = e.target.closest('[data-pi]');
        if (pin) { showPin(pin.dataset.ph, Number(pin.dataset.pi)); return; }
        const w = e.target.closest('[data-wire]');
        if (w) {
          const pp = S.photoPanels.find((x) => x.id === w.dataset.wire);
          const box = root.querySelector(`[data-wirebox="${pp.id}"]`);
          if (box.dataset.open) { box.innerHTML = ''; delete box.dataset.open; return; }
          box.dataset.open = '1';
          box.innerHTML = `<div class="card"><div class="h3" style="margin-bottom:10px">${esc(pp.title)} · учебная схема</div><div data-res></div></div>`;
          S.resultsUI(box.querySelector('[data-res]'), E.build(pp.cfg), { pid: 'f-' + pp.id });
          box.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const ob = e.target.closest('[data-openb]');
        if (ob) { loadIntoBuilder(S.photoPanels.find((x) => x.id === ob.dataset.openb).cfg); return; }
        if (e.target.closest('[data-sendphoto]')) S.sync.compose({ type: 'photo' });
      });
      root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.pin')) { e.preventDefault(); const p = e.target.closest('.pin'); showPin(p.dataset.ph, Number(p.dataset.pi)); } });
    }
  });

  /* ================= КОНСТРУКТОР ================= */
  const cloneCfg = (c) => { const x = JSON.parse(JSON.stringify(c)); x.lines = (x.lines || []).map((l) => Object.assign(l, { id: E.uid() })); return x; };
  let B_ = null; // состояние конструктора
  const bInit = () => {
    if (B_) return;
    const d = store.data.draft && store.data.draft.cfg ? store.data.draft.cfg : E.defaultCfg();
    B_ = { cfg: E.normalize(cloneCfg(d)), pane: 'panel', id: (store.data.draft && store.data.draft.id) || null };
  };
  const history=[], future=[], enabled=new Set();
  const snapshot=()=>JSON.stringify({cfg:B_.cfg,id:B_.id});
  let previous='', lastKey='', lastTime=0;
  const saveDraft = () => {
    store.data.draft = {cfg:JSON.parse(JSON.stringify(B_.cfg)), id:B_.id, updated:Date.now()};
    if(!store.saveLocal()) S.toast('Черновик не сохранён. Проверь свободное место.');
    store.scheduleRemote();
  };
  function record(key) {
    const next=snapshot();
    if(previous && next!==previous) {
      if(!key || key!==lastKey || Date.now()-lastTime>900) history.push(previous);
      if(history.length>60) history.shift();
      future.length=0;
    }
    previous=next; lastKey=key; lastTime=Date.now(); saveDraft();
  }
  function loadIntoBuilder(cfg) { bInit(); previous=snapshot(); B_.cfg = E.normalize ? E.normalize(cloneCfg(cfg)) : cloneCfg(cfg); B_.id = null; B_.pane = 'panel'; record(); S.go('builder'); S.toast('Загружено в конструктор'); }
  S.loadIntoBuilder = loadIntoBuilder;
  S.getBuilderCfg = () => { bInit(); return cloneCfg(B_.cfg); };
  const sel = (id, opts, val) => `<select class="inp" id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const seg = (name, opts, val) => `<div class="seg" role="group" data-seg="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${String(v) === String(val)}">${esc(t)}</button>`).join('')}</div>`;
  const lineSummary = (l, R1) => {
    const r = R1 && R1.lines.find((x) => x.id === l.id);
    const k = E.KINDS[l.kind];
    const parts = [`${S.fmt(l.p, 2)} кВт`, l.len ? `${l.len} м` : '', l.room && l.room !== 'dry' ? E.ROOMS[l.room] : ''].filter(Boolean);
    const prot = r ? (r.how === 'rcbo' ? `АВДТ ${r.curve}${r.In} ${r.ma} мА` : `${r.dev?.poles>1 ? r.dev.poles+'P ' : ''}${r.curve}${r.In}${r.how === 'grp' || r.how === 'grp4' ? ' + УЗО' : ''}`) + ' · ' + (r.cableStatus || `${r.cores} × ${String(r.s).replace('.', ',')} мм²`) + (r.phase && R1.three ? ` · ${r.phase === 'L123' ? 'L1-3' : r.phase}` : '') : '';
    return `<div class="line-item" data-line="${esc(l.id)}">
      <button class="line-open" type="button" data-edit="${esc(l.id)}" aria-label="Изменить линию ${esc(l.name)}">
        <span class="lic">${S.icon(k.icon)}</span>
        <span class="line-about"><b>${esc(l.name || 'Линия без названия')}</b><span>${esc(parts.join(' · '))}</span></span>
        <span class="line-spec">${esc(prot)}</span>${S.icon('edit')}
      </button>
      <button class="icon-btn" type="button" data-dup="${esc(l.id)}" title="Копировать" aria-label="Копировать ${esc(l.name)}">${S.icon('copy')}</button>
      <button class="icon-btn" type="button" data-del="${esc(l.id)}" title="Удалить" aria-label="Удалить ${esc(l.name)}">${S.icon('trash')}</button>
    </div>`;
  };
  S.view('builder', {
    tab: 'builder', top: true,
    render() {
      bInit();
      const c = B_.cfg;
      return `<div class="wrap wide bench">
        <div class="bench-title"><h1 class="h1">Конструктор щита</h1><div class="row">
          <button class="btn" data-undo title="Отменить (Ctrl+Z)" aria-label="Отменить">↶</button>
          <button class="btn" data-redo title="Повторить (Ctrl+Y)" aria-label="Повторить">↷</button>
          <button class="btn primary" data-save title="Ctrl+S">${S.icon('save')}Сохранить</button></div></div>
        <div class="bench-bar"><input class="inp" id="bName" maxlength="120" value="${esc(c.name||'')}" aria-label="Название щита">
          <button class="btn" data-tpl>${S.icon('layers')}Шаблоны</button><button class="btn" data-my>${S.icon('list')}Мои щиты</button><button class="btn" data-new>${S.icon('plus')}Новый</button></div>
        <nav class="tabs-in bench-tabs" aria-label="Проект">${[['input','Ввод'],['lines','Линии'],['panel','Щит'],['checks','Проверки'],['scheme','Схема'],['groups','Группы'],['bom','Смета'],['steps','Шаги']].map(([k,t])=>`<button data-pane="${k}">${t}${k==='lines'?'<span class="counter" data-lcount></span>':k==='checks'?'<span class="counter" data-alerts></span>':''}</button>`).join('')}</nav>
        <div id="bAdvice"></div><div id="bPane"></div>
        <p class="small muted" style="margin-top:16px">Учебная модель. Для реального монтажа нужны проект, паспорта оборудования, измерения и проверка специалистом.</p></div>`;
    },
    mount(root) {
      const pane = root.querySelector('#bPane');
      previous=snapshot();
      const controls=()=>{
        root.querySelector('[data-undo]').disabled=!history.length;
        root.querySelector('[data-redo]').disabled=!future.length;
      };
      const restore=(from,to)=>{
        if(!from.length) return;
        to.push(snapshot()); Object.assign(B_,JSON.parse(from.pop()));
        previous=snapshot();lastKey='';saveDraft();S.render();
      };
      const shortcut=e=>{
        if(!(e.ctrlKey||e.metaKey)||document.querySelector('#sheetBg')) return;
        const k=e.code;
        if(k==='KeyS'){e.preventDefault();root.querySelector('[data-save]').click();return;}
        if(e.target.closest('input,textarea,select,[contenteditable]')) return;
        if(k==='KeyZ'||k==='KeyY'){e.preventDefault();if(k==='KeyY'||e.shiftKey) restore(future,history);else restore(history,future);}
      };
      document.addEventListener('keydown',shortcut); S.cleanup.push(()=>document.removeEventListener('keydown',shortcut));
      let R1 = null;
      const rebuild = () => { try { R1 = E.build(B_.cfg); } catch (e) { console.error(e); R1 = null; } };
      const status = () => {
        controls();
        const quick=pane.querySelector('[data-quick]');
        if (quick && R1) quick.innerHTML = W.quick(R1);
        const alerts=R1?.checks.filter(x=>x.level!=='ok')||[];
        root.querySelector('[data-alerts]').textContent=alerts.length || '';
        root.querySelector('[data-alerts]').classList.toggle('limit',!!R1?.blocked);
        root.querySelector('#bAdvice').innerHTML=R1?.blocked && B_.pane!=='checks'?`<button class="flash warn" data-goto="checks">${esc(alerts.find(x=>x.level==='err')?.text)} Открыть проверки</button>`:'';
      };
      const drawPane = (view) => {
        rebuild();status();
        if (guide?.draw(view)) return;
        const c = B_.cfg;
        S.$$('[data-pane]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.pane === B_.pane)));
        const lc = root.querySelector('[data-lcount]'); if (lc) lc.textContent = c.lines.length;
        if (B_.pane === 'input') {
          pane.innerHTML = `<div class="stack">
            <div class="st-head"><h2 class="h3">Питание</h2><button class="btn primary" type="button" data-goto="lines">К линиям ${S.icon('next')}</button></div>
            <div class="form-grid input-settings">
              <div class="field"><label for="bObj">Что подключаем</label>${sel('bObj', Object.entries(E.OBJECTS), c.object)}</div>
              <div class="field"><span class="lab">Ввод</span>${seg('phases', [[1, '1 фаза 230 В'], [3, '3 фазы 400 В']], c.phases)}</div>
              <div class="field"><label for="bKw">Выделенная мощность, кВт</label><input class="inp num" id="bKw" type="number" inputmode="decimal" min="1" step="0.5" value="${c.kw}"></div>
            </div>
            <div class="bench-summary" data-quick aria-live="polite"></div>
            <h2 class="h3">Ввод и корпус</h2>
            <div class="form-grid input-settings">
              <div class="field"><label for="bEarth">Заземление по проекту</label>${sel('bEarth', Object.entries(E.EARTH), c.earthing)}</div>
              <div class="field"><label for="bMeter">Счётчик в этом щите</label>${sel('bMeter', [['none', 'Нет (стоит в другом месте)'], ['din', 'Да, на DIN-рейку'], ['panel', 'Да, навесной (как СКАТ 315)']], c.meter)}</div>
              <div class="field"><label for="bInK">Вводной аппарат</label>${sel('bInK', [['auto', 'Автомат (авто)'], ['mcb', 'Автомат'], ['sw', 'Выключатель нагрузки']], c.input.kind)}</div>
              <div class="field"><label for="bInR">Номинал вводного</label>${sel('bInR', [['auto', 'По мощности (авто)']].concat(S.K.mcb.map((x) => [x, x + ' А'])), c.input.rating)}</div>
              <div class="field"><label for="bWidth">Мест на DIN-рейке</label>${sel('bWidth',[['auto','Автоподбор'],[12,'12 · узкий щит'],[18,'18 · средний щит'],[24,'24 · широкий щит']],c.railWidth||'auto')}</div>
              <div class="field"><label for="bRes">Запас мест, %</label><input class="inp num" id="bRes" type="number" min="0" max="60" step="5" value="${c.reserve}"></div>
            </div>
            <hr class="bench-rule">
            <h2 class="h3">Дополнительная защита</h2>
            <label class="check"><input type="checkbox" id="bOver" ${c.overhead ? 'checked' : ''}><span>Питание по воздушной линии от опоры</span></label>
            <div class="form-grid protection">
              <div class="field"><span class="lab">Реле напряжения</span>${seg('rn', [['auto', 'Авто'], ['yes', 'Да'], ['no', 'Нет']], c.rn)}</div>
              <div class="field"><span class="lab">УЗИП</span>${seg('spd', [['auto', 'Авто'], ['yes', 'Да'], ['no', 'Нет']], c.spd)}</div>
              <div class="field"><span class="lab">Противопожарное УЗО</span>${seg('fire', [['auto', 'Авто'], ['yes', 'Да'], ['no', 'Нет']], c.fire)}</div>
              <div class="field"><span class="lab">Защита от утечки</span>${seg('scheme', [['auto', 'Авто'], ['rcd', 'УЗО на группы'], ['rcbo', 'Дифавтомат на линию']], c.scheme)}</div>
            </div>
            <p class="small muted">В режиме «Авто» проверь подбор на вкладке «Проверки». Реле следит за напряжением сети, УЗИП ограничивает короткие импульсы.</p>
            <details class="acc"><summary>Размер аппаратов и сопротивление сети</summary><div class="in stack">
            <div class="field"><label for="bZ">Внешняя петля, Ом · значение по замеру или расчёту</label><input id="bZ" type="number" class="inp" min="0.001" step="0.001" value="${esc(c.zext||'')}" placeholder="Оценка для учебного примера"></div>
            <label class="check"><input type="checkbox" id="bCompact" ${c.compact ? 'checked' : ''}><span>Компактные дифавтоматы 1 модуль (как АВДТ-63М)</span></label>
            <label class="check"><input type="checkbox" id="bWide" ${c.wide ? 'checked' : ''}><span>Трёхполюсные автоматы с широким полюсом (как ВА 47-100)</span></label></div></details>
            </div>`;status();
        } else if (B_.pane === 'lines') {
          pane.innerHTML = `<div class="stack"><div class="row line-tools"><button class="btn primary" type="button" data-add>${S.icon('plus')}Добавить линию</button><button class="btn" data-import>Из таблицы</button></div>
            <div class="line-list">${c.lines.map((l) => lineSummary(l, R1)).join('') || `<div class="empty">${S.icon('plus')}Начни с освещения, розеток или плиты.</div>`}</div>
            <div class="row" ${c.lines.length?"":"hidden"}><button class="btn primary" type="button" data-goto="panel">Показать щит ${S.icon('next')}</button></div></div>`;
        } else {
          if (!R1) { pane.innerHTML = '<div class="empty">Не получилось посчитать щит. Проверь линии.</div>'; return; }
          if (!c.lines.length) { pane.innerHTML = '<div class="empty">Добавь потребителей, чтобы увидеть щит.<br><button class="btn primary" data-add>Добавить линию</button></div>'; return; }
          pane.innerHTML = '<div id="bRes"></div>';
          S.resultsUI(pane.querySelector('#bRes'), R1, {
            tab:B_.pane,edit:true,enabled,view,move:(plan,camera)=>{ c.railPlan=plan;changed();drawPane(camera); },prices:c.prices||{},keep:prices=>{ c.prices=prices;changed('prices'); }
          });
          W.present(pane,R1,B_.pane);
        }
      };
      const changed = key => {
        if(B_.cfg.railPlan && !key && !W.fits(E.build(B_.cfg),B_.cfg.railPlan)){
          delete B_.cfg.railPlan; S.toast('Состав щита изменился. Раскладка пересчитана. Можно отменить.');
        }
        record(key);controls();
      };
      root.querySelector('#bName').oninput=e=>{B_.cfg.name=e.target.value;changed('name');};
      root.addEventListener('click', (e) => {
        if(e.target.closest('[data-undo]')) return restore(history,future);
        if(e.target.closest('[data-redo]')) return restore(future,history);
        if(e.target.closest('[data-import]')) return W.importLines(B_.cfg,lines=>{B_.cfg.lines.push(...lines);changed();drawPane();});
        const p = e.target.closest('[data-pane]');
        if (p) { B_.pane = p.dataset.pane; drawPane(); if(p.getBoundingClientRect().top<60) window.scrollTo(0,0); return; }
        const gt = e.target.closest('[data-goto]');
        if (gt) { B_.pane = gt.dataset.goto; drawPane(); window.scrollTo(0, 0); return; }
        const sg = e.target.closest('[data-seg] button');
        if (sg) {
          const k = sg.parentElement.dataset.seg;
          let v = sg.dataset.v;
          if (k === 'phases') v = Number(v);
          B_.cfg[k] = v;
          S.$$('button', sg.parentElement).forEach((b) => b.setAttribute('aria-pressed', String(b === sg)));
          if(k==='phases' && v===1) B_.cfg.lines.forEach(l=>{l.phase='auto';}); rebuild();status();
          changed(); return;
        }
        if (e.target.closest('[data-add]')) { openKinds(); return; }
        const ed = e.target.closest('[data-edit]');
        if (ed) { openLine(ed.dataset.edit); return; }
        const du = e.target.closest('[data-dup]');
        if (du) { const l = B_.cfg.lines.find((x) => x.id === du.dataset.dup); const n = JSON.parse(JSON.stringify(l)); n.id = E.uid(); n.name = l.name + ' (копия)'; B_.cfg.lines.splice(B_.cfg.lines.indexOf(l) + 1, 0, n); changed(); drawPane(); return; }
        const de = e.target.closest('[data-del]');
        if (de) { B_.cfg.lines = B_.cfg.lines.filter((x) => x.id !== de.dataset.del); changed(); drawPane(); S.toast('Линия удалена'); return; }
        if (e.target.closest('[data-tpl]')) { openTemplates(); return; }
        if (e.target.closest('[data-my]')) { openMine(); return; }
        if (e.target.closest('[data-save]')) {
          if (!B_.cfg.lines.length) { S.toast('Добавь хотя бы одну линию'); return; }
          if (!B_.id) B_.id = 'p' + E.uid();
          store.saveProject({ id: B_.id, name: B_.cfg.name || 'Щит', cfg: JSON.parse(JSON.stringify(B_.cfg)) });
          previous=snapshot(); saveDraft();
          rebuild();
          S.bus.emit('build', { id: B_.id, R: R1 });
          S.toast('Сохранено в «Мои щиты»');
          return;
        }
        if (e.target.closest('[data-send]')) { S.sync.compose({ type: 'panel', cfg: B_.cfg, title: 'Проверь щит: ' + (B_.cfg.name || 'щит') }); return; }
        if (e.target.closest('[data-new]')) { B_.cfg = { v: 1, name: 'Новый щит', object: 'flat', phases: 1, kw: 7, earthing: 'TN-C-S', overhead: false, meter: 'none', input: { kind: 'auto', rating: 'auto' }, rn: 'auto', spd: 'auto', fire: 'auto', scheme: 'auto', compact: false, wide: false, reserve: 25, lines: [] }; B_.id = null; B_.pane = 'input'; changed(); S.render(); return; }
      });
      root.addEventListener('change', (e) => {
        const t = e.target, c = B_.cfg;
        if (t.id === 'bName') return;
        else if (t.id === 'bObj') c.object = t.value;
        else if(t.id==='bZ'){if(+t.value>0)c.zext=+t.value;else {delete c.zext;t.value='';}}
        else if (t.id === 'bKw') {c.kw=Math.max(1,Number(t.value)||c.kw);t.value=c.kw;}
        else if (t.id === 'bEarth') c.earthing = t.value;
        else if (t.id === 'bMeter') c.meter = t.value;
        else if (t.id === 'bInK') c.input.kind = t.value;
        else if (t.id === 'bInR') c.input.rating = t.value === 'auto' ? 'auto' : Number(t.value);
        else if (t.id === 'bWidth') c.railWidth=t.value==='auto'?'auto':Number(t.value);
        else if (t.id === 'bRes') {c.reserve=S.clamp(Number(t.value)||0,0,60);t.value=c.reserve;}
        else if (t.id === 'bOver') c.overhead = t.checked;
        else if (t.id === 'bCompact') c.compact = t.checked;
        else if (t.id === 'bWide') c.wide = t.checked;
        else return;
        changed();rebuild();status();
      });
      const openKinds = () => {
        const body = S.sheet('Добавить линию', `<div class="stack">${E.KIND_GROUPS.map(([g, ks]) => `<section class="stack-sm"><div class="eyebrow">${g}</div><div class="kind-grid">${ks.map((k) => `<button type="button" class="kind" data-k="${k}">${S.icon(E.KINDS[k].icon)}<span>${esc(E.KINDS[k].name)}</span></button>`).join('')}</div></section>`).join('')}</div>`);
        body.addEventListener('click', (e) => {
          const k = e.target.closest('[data-k]');
          if (!k) return;
          const kind = k.dataset.k;
          const l = E.newLine(kind);
          if (l.ph===3 && B_.cfg.phases!==3) S.toast('Линия требует трёхфазного ввода');
          B_.cfg.lines.push(l);
          S.closeSheet(); changed(); drawPane(); openLine(l.id);
        });
      };
      const openLine = (id) => {
        const l = B_.cfg.lines.find((x) => x.id === id);
        if (!l) return;
        const three = B_.cfg.phases === 3;
        const d = l.dev;
        const body = S.sheet('Параметры линии', `<div class="stack line-settings">
          <div class="field"><label for="lName">Название</label><input class="inp" id="lName" value="${esc(l.name)}"></div>
          <div class="form-grid">
            <div class="field"><label for="lKind">Тип потребителя</label>${sel('lKind', Object.keys(E.KINDS).map((k) => [k, E.KINDS[k].name]), l.kind)}</div>
            <div class="field"><label for="lP">Мощность, кВт</label><input class="inp num" id="lP" type="number" inputmode="decimal" min="0" step="0.001" value="${l.p}"></div>
            <div class="field"><label for="lLen">Длина кабеля, м</label><input class="inp num" id="lLen" type="number" inputmode="decimal" min="0" step="0.1" value="${l.len}"></div>
            <div class="field"><label for="lRoom">Помещение</label>${sel('lRoom', Object.entries(E.ROOMS), l.room)}</div>
            ${three ? `<div class="field"><label for="lPh">Фазность</label>${sel('lPh', [[1, '1 фаза'], [3, '3 фазы']], l.ph)}</div><div class="field"><label for="lPhase">Фаза</label>${sel('lPhase', [['auto', 'Авто'], ['L1', 'L1'], ['L2', 'L2'], ['L3', 'L3']], l.phase)}</div>` : ''}
          </div>
          <div class="form-grid">
            <div class="field method"><label for="lMethod">Прокладка · медь, ПВХ</label>${sel('lMethod',Object.entries(S.K.methods),l.method||'B2')}</div>
            <div class="field"><label for="lSec">Сечение, мм²</label>${sel('lSec',[['auto','Автоподбор'],...[1.5,2.5,4,6,10,16,25,35].map(n=>[n,S.fmt(n,1)])],l.sec||'auto')}</div>
            <div class="field"><label for="lFactor">Коэффициент снижения</label><input id="lFactor" class="inp" type="number" step="0.01" min="0.01" max="1" value="${esc(l.factor??1)}"></div>
          </div>
          <div data-line-info aria-live="polite"></div>
          <details class="acc"><summary>Задать защиту вручную</summary><div class="in form-grid">
            <div class="field"><label for="lRcd">УЗО</label>${sel('lRcd', [['auto', 'Автоподбор'], ['yes', 'Да'], ['no', 'Нет']], l.rcd)}</div>
            <div class="field"><label for="lType">Аппарат</label>${sel('lType', [['auto', 'Авто'], ['mcb', 'Автомат (+УЗО группы)'], ['rcbo', 'Дифавтомат']], d.type)}</div>
            <div class="field"><label for="lIn">Номинал</label>${sel('lIn', [['auto', 'Авто']].concat(S.K.mcb.map((x) => [x, x + ' А'])), d.in)}</div>
            <div class="field"><label for="lCurve">Характеристика</label>${sel('lCurve', [['auto', 'Авто'], ['B', 'B'], ['C', 'C'], ['D', 'D']], d.curve)}</div>
            <div class="field"><label for="lMa">Уставка утечки</label>${sel('lMa', [['auto', 'Авто'], [10, '10 мА'], [30, '30 мА'], [100, '100 мА']], d.ma)}</div>
            <div class="field"><label for="lRt">Тип УЗО</label>${sel('lRt', [['auto', 'Авто'], ['AC', 'AC'], ['A', 'A']], d.rt)}</div>
          </div></details>
          <p class="small muted" data-kind-note hidden></p>
          <div class="row"><button class="btn primary" type="button" data-close>Готово</button></div></div>`);
        const lineInfo=()=>{
          const r=R1?.lines.find(x=>x.id===id);
          const issues=R1?.checks.filter(c=>c.level!=='ok' && c.text.includes('«'+l.name+'»'))||[];
          body.querySelector('[data-line-info]').innerHTML=(r?W.details(r):'Проверь данные')+issues.map(c=>`<p class="small limit">${esc(c.text)}</p>`).join('');
          const phase=body.querySelector('#lPhase');if(phase) phase.disabled=l.ph===3;
          body.querySelector('#lMethod').closest('.form-grid').hidden=!!r?.cableStatus;
          body.querySelector('#lP').readOnly=l.kind==='spare' && !l.p;
          body.querySelector('#lLen').readOnly=l.kind==='spare' && !l.len;
          const note=body.querySelector('[data-kind-note]');
          note.textContent=E.KINDS[l.kind].note || '';
          note.hidden=!note.textContent;
        };
        // Меняем вид в том же окне. Обмеры и ручные настройки принадлежат линии.
        // У резерва нет кабеля и нагрузки. Держим исходные значения до закрытия окна.
        let load=null, ownRoom=l.room!==(E.KINDS[l.kind].room||'dry');
        let ownName=l.name!==E.KINDS[l.kind].name, ownPh=l.ph!==E.KINDS[l.kind].ph?l.ph:null;
        const changeKind=kind=>{
          const k=E.KINDS[kind];
          if(kind==='spare'){
            load={p:l.p,len:l.len};
            l.p=l.len=0;
          }else if(l.kind==='spare'){
            l.p=load?.p ?? (l.p || k.p);
            l.len=load?.len ?? (l.len || k.len);
          }
          l.kind=kind;
          if(!l.name || !ownName){l.name=k.name;ownName=false;}
          if(!ownRoom)l.room=k.room||'dry';
          // У вариантов с указанной фазностью она задана самим типом.
          l.ph=k.ph===3 || ['stove1','feeder1','fire'].includes(kind) ? k.ph : (ownPh??k.ph);
          for(const [key,value] of Object.entries({lName:l.name,lP:l.p,lLen:l.len,lRoom:l.room,lPh:l.ph})){
            const input=body.querySelector('#'+key);
            if(input)input.value=value;
          }
        };
        lineInfo();
        body.addEventListener('change', (e) => {
          const t = e.target;
          if(t.id==='lName') return;
          else if(t.id==='lSec') l.sec=t.value==='auto'?'auto':Number(t.value);
          else if(t.id==='lMethod') l.method=t.value;
          else if (t.id==='lFactor') l.factor=Number.isFinite(t.valueAsNumber)?t.valueAsNumber:0;
          else if (t.id === 'lKind') changeKind(t.value);
          else if (t.id === 'lP') l.p = Math.max(0, parseFloat(String(t.value).replace(',', '.')) || 0);
          else if (t.id === 'lLen') l.len = Math.max(0, parseFloat(String(t.value).replace(',', '.')) || 0);
          else if (t.id === 'lRoom') { l.room = t.value; ownRoom=true; }
          else if (t.id === 'lPh') {
            l.ph = Number(t.value); ownPh=l.ph;
            if (l.kind === 'stove1' || l.kind === 'stove3') {
              const previous = E.KINDS[l.kind].name;
              l.kind = l.ph === 1 ? 'stove1' : 'stove3';
              body.querySelector('#lKind').value = l.kind;
              if (!l.name || (!ownName && l.name === previous)) body.querySelector('#lName').value = l.name = E.KINDS[l.kind].name;
            }
          }
          else if (t.id === 'lPhase') l.phase = t.value;
          else if (t.id === 'lRcd') l.rcd = t.value;
          else if (t.id === 'lType') d.type = t.value;
          else if (t.id === 'lIn') d.in = t.value === 'auto' ? 'auto' : Number(t.value);
          else if (t.id === 'lCurve') d.curve = t.value;
          else if (t.id === 'lMa') d.ma = t.value === 'auto' ? 'auto' : Number(t.value);
          else if (t.id === 'lRt') d.rt = t.value;
          changed(); drawPane(); lineInfo();
        });
        body.addEventListener('input', (e) => { if (e.target.id === 'lName') { l.name = e.target.value; ownName=true; changed('line'+id); drawPane(); } });
      };
      const openTemplates = () => {
        const items = S.projects.filter((p) => p.cfg).map((p) => ['p:' + p.id, p.title, p.sub]).concat(S.photoPanels.map((p) => ['f:' + p.id, p.title, 'с твоих фото']));
        const body = S.sheet('Шаблоны', `<div class="list">${items.map(([k, t, s]) => `<button type="button" class="li" data-t="${k}"><span class="t"><b>${esc(t)}</b><span>${esc(s)}</span></span>${S.icon('next')}</button>`).join('')}</div>`);
        body.addEventListener('click', (e) => {
          const b = e.target.closest('[data-t]');
          if (!b) return;
          const [kind, id] = b.dataset.t.split(':');
          const cfg = kind === 'p' ? S.projects.find((p) => p.id === id).cfg : S.photoPanels.find((p) => p.id === id).cfg;
          B_.cfg = E.normalize(cloneCfg(cfg)); B_.id = null; B_.pane = 'panel';
          S.closeSheet(); changed(); S.render();
        });
      };
      const openMine = () => {
        const ps = Object.values(store.data.projects).sort((a, b) => b.updated - a.updated);
        const body = S.sheet('Мои щиты', ps.length ? `<div class="list">${ps.map((p) => `<div class="li"><span class="t"><b>${esc(p.name)}</b><span>${new Date(p.updated).toLocaleDateString('ru-RU')} · ${p.cfg.lines.length} линий</span></span><button class="btn sm" type="button" data-o="${esc(p.id)}">Открыть</button><button class="icon-btn" type="button" data-x="${esc(p.id)}" aria-label="Удалить">${S.icon('trash')}</button></div>`).join('')}</div><p class="small muted" style="margin-top:10px">${S.synced ? 'Сохраняется в твоём аккаунте Claude — видно и на телефоне, и на компьютере.' : 'Сохраняется в этом браузере. Резервная копия — в профиле.'}</p>` : '<div class="empty">Пока пусто. Нажми «Сохранить» в конструкторе.</div>');
        body.addEventListener('click', (e) => {
          const o = e.target.closest('[data-o]');
          if (o) { const p = store.data.projects[o.dataset.o]; if (!p) return; B_.cfg = E.normalize(cloneCfg(p.cfg)); B_.id = p.id; B_.pane = 'panel'; S.closeSheet(); changed(); S.render(); return; }
          const x = e.target.closest('[data-x]');
          if (x) { const old=store.data.projects[x.dataset.x]; store.deleteProject(x.dataset.x); S.closeSheet(); openMine(); S.toast('Проект удалён',{label:'Отменить',run:()=>{store.saveProject(old); if(document.querySelector('[data-o]')) openMine();}}); }
        });
      };
      root.addEventListener('change', () => { if (B_.pane === 'lines') drawPane(); });
      const guide = W.guide?.(root,{state:B_, changed, drawPane, output:()=>R1, openLine, openMine, openTemplates, enabled});
      const lessonLink=/^guide(\d{0,2})$/.exec(S.current.arg||'');
      const volumeLink=S.current.arg==='3d';
      if(volumeLink)B_.pane='panel';
      drawPane();
      if(lessonLink)S.panelGuide(Math.max(0,Number(lessonLink[1])-1));
      if(volumeLink){
        S.current.arg='';
        window.history.replaceState(window.history.state,'','#builder');
        root.querySelector('[data-volume]')?.click();
      }
    }
  });

  /* ================= ПРОФИЛЬ ================= */
  const profNav = (cur) => `<nav class="tabs-in" aria-label="Профиль" style="margin-bottom:18px">${[['', 'Обзор', 'user'], ['ach', 'Достижения', 'trophy'], ['data', 'Копии', 'shield'], ['set', 'Настройки', 'gear']].map(([k, t, ic]) => `<a href="#profile${k ? '.' + k : ''}" data-go="profile${k ? '.' + k : ''}" aria-selected="${cur === k}">${S.icon(ic)}${t}</a>`).join('')}</nav>`;
  S.view('profile', {
    tab: 'profile', top: (arg) => !arg, live: true, parent: 'profile',
    render(arg) {
      const info = R.info();
      const top = `<div class="lobby" style="margin-bottom:18px">${R.avatarRing(96)}<div style="min-width:0"><div class="nm">${esc(R.nick())}</div><div class="rk"><span class="rank">${S.icon('trophy')}${esc(info.rank)}</span><span class="badge xp">LVL ${info.L}</span></div><div class="small muted" style="margin-top:6px">${info.xp} XP · с нами с ${new Date(store.data.profile.since).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</div></div></div>`;
      if (arg === 'ach') return `<div class="wrap"><h1 class="h1">Достижения</h1>${profNav('ach')}${achHTML()}</div>`;
      if (arg === 'data') return `<div class="wrap"><h1 class="h1">Прогресс и копии</h1>${profNav('data')}${dataHTML()}</div>`;
      if (arg === 'set') return `<div class="wrap"><h1 class="h1">Настройки</h1>${profNav('set')}${setHTML()}</div>`;
      const heat = R.heat(53);
      const L = allLessons(), done = L.filter((l) => isDone(l.id)).length;
      const games = Object.keys(store.data.games).length;
      return `<div class="wrap">${top}${profNav('')}
        <div class="bar xp"><i style="width:${Math.round(info.pct * 100)}%"></i></div><div class="xpline"><span>До уровня ${info.L + 1}: ${info.span - info.cur} XP</span><b>${info.cur}/${info.span} XP</b></div>
        <div class="stats4" style="margin-top:14px"><div class="st fl"><b>${R.streak()}</b><span>серия, дней</span></div><div class="st fl"><b>${R.maxStreak()}</b><span>лучшая серия</span></div><div class="st ls"><b>${done}</b><span>уроков</span></div><div class="st xp"><b>${games}</b><span>игр с рекордом</span></div></div>
        <section style="margin-top:22px"><div class="sec-title">${S.icon('flame')}Активность за год<span class="small muted" style="font-weight:400;margin-left:auto">${heat.daysActive} ${S.plural(heat.daysActive, 'день', 'дня', 'дней')} с занятиями</span></div><div class="card">${heat.html}</div></section>
        <section style="margin-top:22px"><div class="sec-title">${S.icon('trophy')}Ранги</div><div class="list">${R.RANKS.map(([lv, name], i) => { const nextLv = (R.RANKS[i + 1] || [99])[0]; const cur = info.L >= lv && info.L < nextLv; const got = info.L >= lv; return `<div class="setting"${cur ? ' style="background:var(--done-subtle)"' : ''}><span class="badge ${got ? 'fill-done' : ''}" style="min-width:58px;justify-content:center">LVL ${lv}</span><span class="t"><b${got ? '' : ' style="color:var(--fg-muted)"'}>${esc(name)}</b><span>${cur ? 'твой ранг сейчас' : got ? 'пройден' : `нужно ${R.need(lv)} XP`}</span></span>${got ? S.icon('check') : S.icon('lock')}</div>`; }).join('')}</div></section>
      </div>`;
    },
    mount(root, arg) {
      if (arg === 'data') mountData(root);
      if (arg === 'set') mountSet(root);
    }
  });
  function achHTML() {
    const list = R.achList();
    const order = { l: 0, e: 1, r: 2, c: 3 };
    const sorted = list.slice().sort((a, b) => (!!b.got - !!a.got) || (b.got || 0) - (a.got || 0) || order[a.r] - order[b.r]);
    return `<p class="small muted" style="margin-bottom:12px">Открыто ${list.filter((a) => a.got).length} из ${list.length}. Обычные — +25 XP, редкие — +50, эпические — +100, легендарные — +200.</p><div class="ach-grid">${sorted.map((a) => `<div class="ach${a.got ? '' : ' locked'}" data-r="${a.r}">${R.medal(a)}<span class="rar">${R.RARITY[a.r]}</span><b>${esc(a.t)}</b><span>${esc(a.d)}</span><span>${a.got ? 'получено ' + new Date(a.got).toLocaleDateString('ru-RU') : `+${a.xp} XP`}</span></div>`).join('')}</div>`;
  }
  function dataHTML() {
    const d = store.data;
    const where = S.env === 'artifact'
      ? 'Прогресс хранится в твоём аккаунте Claude и в этом браузере. Другие люди его не видят и изменить не могут.'
      : 'Прогресс хранится в этом браузере. Перед очисткой данных или сменой устройства скачай копию.';
    const size = (() => { try { const kb = new Blob([JSON.stringify(d)]).size / 1024; return kb < 1 ? 'меньше 1 КБ' : Math.round(kb) + ' КБ'; } catch (e) { return '—'; } })();
    return `<div class="stack">
      <p>${where}</p>
      <section class="list"><div class="list-head">${S.icon('save')}<b>Резервная копия</b></div>
        <div class="setting"><span class="t"><b>Сохранить прогресс</b><span>Файл JSON · ${size}</span></span><button class="btn sm primary" type="button" data-exp>${S.icon('download')}Скачать</button></div>
        <div class="setting"><span class="t"><b>Код для переноса</b><span>Короткий текст: вставь его на другом телефоне или компьютере.</span></span><button class="btn sm" type="button" data-code>${S.icon('copy')}Показать код</button></div>
      </section>
      <section class="list"><div class="list-head">${S.icon('upload')}<b>Восстановить</b></div>
        <div class="setting"><span class="t"><b>Из файла копии</b><span>Только добавляет: пройденное не исчезнет, рекорды не уменьшатся.</span></span><label class="btn sm" style="cursor:pointer">${S.icon('upload')}Выбрать файл<input type="file" accept=".json,.txt,application/json,text/plain" data-imp hidden></label></div>
        <div class="setting"><span class="t"><b>Из кода</b><span>Вставь код копии с другого устройства.</span></span><button class="btn sm" type="button" data-impcode>${S.icon('edit')}Вставить код</button></div>
      </section>
      <section class="list"><div class="list-head">${S.icon('send')}<b>Показать прогресс Claude</b></div>
        <div class="setting"><span class="t"><b>Отправить на разбор</b><span>Claude посмотрит, что получается хуже, и даст план повторения.</span></span><button class="btn sm" type="button" data-sendprog>${S.icon('send')}Отправить</button></div>
      </section>
      <section class="list" style="border-color:color-mix(in srgb,var(--danger) 50%,var(--border))"><div class="list-head" style="color:var(--danger)">${S.icon('alert')}<b>Опасная зона</b></div>
        <div class="setting"><span class="t"><b>Сбросить весь прогресс</b><span>Удалит уроки, тесты, рекорды, XP и щиты на этом устройстве. Сначала скачай копию.</span></span><button class="btn sm danger" type="button" data-reset>${S.icon('trash')}Сбросить</button></div>
      </section>
    </div>`;
  }
  const importData = async (raw) => {
    const before = R.total();
    const lessonsBefore = Object.keys(store.data.done).length;
    const oldDraft = store.data.draft;
    let changed;
    try { changed = await store.restore(raw); }
    catch (e) { S.toast(e.message || 'Не удалось восстановить копию.'); return; }
    // При следующем открытии прочитать новый черновик, даже если конструктор
    // уже открывали в этом сеансе. Предыдущий остаётся доступен по Ctrl+Z.
    if (changed && store.data.draft && (!oldDraft || store.data.draft.updated > oldDraft.updated)) {
      if (B_) history.push(snapshot());
      else if (oldDraft) history.push(JSON.stringify({ cfg: oldDraft.cfg, id: oldDraft.id }));
      if (history.length > 60) history.shift();
      future.length = 0;
      previous = lastKey = '';
      B_ = null;
    }
    const lessonsAfter = Object.keys(store.data.done).length;
    S.closeSheet();
    const delta = [lessonsAfter > lessonsBefore ? `+${lessonsAfter - lessonsBefore} ${S.plural(lessonsAfter - lessonsBefore, 'урок', 'урока', 'уроков')}` : '', R.total() > before ? `+${R.total() - before} XP` : ''].filter(Boolean);
    S.toast(changed ? ['Копия восстановлена', ...delta].join(' · ') : 'Все записи из копии уже есть.');
    S.render();
  };
  function mountData(root) {
    root.addEventListener('click', async (e) => {
      if (e.target.closest('[data-exp]')) {
        const r = await S.saveFile(`shkola-progress-${S.today()}.json`, JSON.stringify(store.exportObj()), 'application/json');
        if (r === 'saved' || r === 'shown') S.bus.emit('backup');
        return;
      }
      if (e.target.closest('[data-code]')) {
        let code = '';
        try { code = await S.codec.encode(store.exportObj()); } catch (er) { S.toast('Не получилось сделать код'); return; }
        S.sheet('Код для переноса', `<div class="stack-sm"><p class="small muted">Скопируй код и вставь его на другом устройстве: Профиль → Прогресс и копия → «Вставить код». ${code.length > 4000 ? 'Код длинный — проще перенести файлом.' : ''}</p><div class="codebox" data-cb>${esc(code)}</div><button class="btn primary" type="button" data-cp>${S.icon('copy')}Скопировать код</button></div>`, {
          mount(b) { b.querySelector('[data-cp]').addEventListener('click', async () => { if (await S.copy(code, 'Код скопирован')) S.bus.emit('backup'); }); }
        });
        return;
      }
      if (e.target.closest('[data-impcode]')) {
        S.sheet('Вставить код копии', `<div class="stack-sm"><textarea class="inp" id="impTxt" placeholder="SHK1z.…" style="min-height:140px;font-family:var(--font-mono);font-size:12px"></textarea><button class="btn primary" type="button" data-go-imp>${S.icon('upload')}Восстановить</button><p class="small muted">Восстановление только добавляет — твой текущий прогресс не пропадёт.</p></div>`, {
          focus: true,
          mount(b) { b.querySelector('[data-go-imp]').addEventListener('click', () => importData(b.querySelector('#impTxt').value)); }
        });
        return;
      }
      if (e.target.closest('[data-sendprog]')) { S.sync.compose({ type: 'progress' }); return; }
      if (e.target.closest('[data-reset]')) {
        S.sheet('Сбросить прогресс?', `<div class="stack-sm"><div class="flash bad">Это удалит весь прогресс на этом устройстве: уроки, тесты, рекорды, XP, достижения и сохранённые щиты. Отменить нельзя.</div><label class="small" for="rsTxt">Чтобы подтвердить, напиши <b>СБРОС</b>:</label><input class="inp" id="rsTxt" autocomplete="off"><button class="btn danger" type="button" data-rs disabled>${S.icon('trash')}Сбросить навсегда</button></div>`, {
          focus: true,
          mount(b) {
            const inp = b.querySelector('#rsTxt'), btn = b.querySelector('[data-rs]');
            inp.addEventListener('input', () => { btn.disabled = inp.value.trim().toUpperCase() !== 'СБРОС'; });
            btn.addEventListener('click', () => { if (inp.value.trim().toUpperCase() !== 'СБРОС') return; store.resetAll(); B_ = null; S.closeSheet(); S.toast('Прогресс сброшен'); S.go('home'); });
          }
        });
      }
    });
    const f = root.querySelector('[data-imp]');
    if (f) f.addEventListener('change', () => {
      const file = f.files && f.files[0];
      if (!file) return;
      f.value = '';
      if (!file.size || file.size > S.codec.maxBytes) { S.toast('Выбери непустую копию до 5 МБ.'); return; }
      const rd = new FileReader();
      rd.onload = () => {
        try { importData(new TextDecoder('utf-8', { fatal:true }).decode(rd.result)); }
        catch (e) { S.toast('Файл должен быть копией в формате UTF-8.'); }
      };
      rd.onerror = () => S.toast('Не получилось прочитать файл');
      rd.readAsArrayBuffer(file);
    });
    if (!S.persist.asked) S.askPersist().then(() => { if (S.current.name === 'profile' && S.current.arg === 'data') S.softRender(); });
  }
  const sw = (k, on, label, sub) => `<div class="setting"><span class="t"><b>${label}</b><span>${sub}</span></span><button class="switch" type="button" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-sw="${k}"></button></div>`;
  function setHTML() {
    const t = S.themeMode();
    const inst = S.isStandalone() ? '<span class="badge ok">установлено</span>' : `<button class="btn sm primary" type="button" data-install>${S.icon('install')}Установить</button>`;
    return `<div class="stack">
      <section class="list"><div class="list-head">${S.icon('user')}<b>Твой персонаж</b></div>
        <div class="setting"><span class="t"><b>Имя</b></span><input class="inp" id="nick" aria-label="Имя" maxlength="24" value="${esc(store.data.profile.nick)}" placeholder="Щитовик" style="max-width:180px"></div>
        <div class="setting change-look">${R.avatar(64)}<span class="t"><b>Аватар</b></span><button class="btn sm" type="button" data-ava>${S.icon('refresh')}Другой</button></div>
      </section>
      <section class="list"><div class="list-head">${S.icon('theme')}<b>Вид и звук</b></div>
        <div class="setting"><span class="t"><b>Тема</b></span><div class="seg" role="group" data-theme-seg>${[['auto', 'Авто'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div></div>
        ${sw('sound', S.settings.sound, 'Звуки', 'Сигналы за ответы, опыт и новые уровни')}
        ${sw('vibro', S.settings.vibro, 'Вибрация', 'Короткий отклик на телефоне')}
        ${sw('splash', S.settings.splash, 'Заставка при запуске', 'Экран загрузки как в игре')}
      </section>
      <section class="list"><div class="list-head">${S.icon('install')}<b>Приложение</b></div>
        <div class="setting"><span class="t"><b>Установить на телефон</b><span>Иконка на главном экране, запуск без браузера, работает без интернета</span></span>${S.env === 'pages' ? inst : '<span class="small muted">на сайте</span>'}</div>
        <div class="setting"><span class="t"><b>Сайт</b><span><a href="${S.SITE}" target="_blank" rel="noopener">${S.SITE.replace('https://', '')}</a></span></span></div>
        <div class="setting"><span class="t"><b>Исходный код</b><span><a href="https://github.com/${S.REPO}" target="_blank" rel="noopener">github.com/${S.REPO}</a></span></span></div>
        <div class="setting"><span class="t"><b>Версия внутри Claude</b><span>С живым чатом и разбором фото: <a href="${S.ARTIFACT}" target="_blank" rel="noopener">открыть в Claude</a></span></span></div>
        <div class="setting"><span class="t"><b>Нашёл ошибку?</b><span>Отправь Claude — исправит</span></span><button class="btn sm" type="button" data-bug>${S.icon('alert')}Сообщить</button></div>
        <div class="setting"><span class="t"><b>Версия</b><span>Школа щитовика ${S.VERSION}</span></span></div>
      </section>
    </div>`;
  }
  function mountSet(root) {
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-sw]');
      if (s) { const k = s.dataset.sw; S.setSetting(k, !S.settings[k]); s.setAttribute('aria-checked', String(!!S.settings[k])); if (k === 'sound' && S.settings.sound) R.sfx('ok'); if (k === 'vibro' && S.settings.vibro) R.buzz(40); return; }
      const th = e.target.closest('[data-theme-seg] button');
      if (th) { S.setTheme(th.dataset.v); S.$$('[data-theme-seg] button', root).forEach((b) => b.setAttribute('aria-pressed', String(b === th))); return; }
      if (e.target.closest('[data-ava]')) { store.data.profile.seed = Math.random().toString(36).slice(2, 12); store.touch(); S.render(); return; }
      if (e.target.closest('[data-install]')) { S.install(); return; }
      if (e.target.closest('[data-bug]')) S.sync.compose({ type: 'bug' });
    });
    const nick = root.querySelector('#nick');
    nick.addEventListener('change', () => { store.data.profile.nick = nick.value.trim().slice(0, 24); store.touch(); R.hud(); S.toast('Имя сохранено'); });
  }
  S.bus.on('install', () => { if (S.current.name === 'home' || (S.current.name === 'profile' && S.current.arg === 'set')) S.softRender(); });

  /* что читать кнопкой «Слушать» */
  S.tts.handlers.lesson = (id) => {
    const l = lessonById(id);
    if (!l) return null;
    return { title: l.title, paras: [`${modLabel(l.module)}: ${l.module.title}.`, `Урок: ${l.title}.`].concat(S.tts.fromHTML(l.html), S.tts.problemsText(l.problems), l.quiz && l.quiz.length ? S.tts.quizText(l.quiz) : []) };
  };
  S.tts.handlers.project = (id) => {
    const p = S.projects.find((x) => x.id === id);
    if (!p) return null;
    const paras = [`Проект: ${p.title}.`, `${p.sub}.`].concat(S.tts.fromHTML(p.intro || ''));
    if (p.cfg) {
      try {
        const R1 = E.build(p.cfg);
        paras.push(`Сборка по шагам. Всего шагов: ${R1.steps.length}.`);
        R1.steps.forEach((s, i) => paras.push(`Шаг ${i + 1}: ${s.title}. ${s.text}${s.why ? ' Почему так: ' + s.why : ''}`));
      } catch (e) { /* без шагов */ }
    }
    if (p.control) { const v = S.$('#view .ctl-exp'); if (v) paras.push('Схема управления. ' + v.textContent); }
    if (p.tips) { paras.push('Советы.'); p.tips.forEach((t) => paras.push(t)); }
    return { title: p.title, paras };
  };
  S.tts.handlers.photos = () => {
    const first = S.$('#view section');
    const paras = ['Офисные щиты. Разберём учебную версию схемы. Снимки не подтверждают фактические соединения или отсутствие напряжения.'].concat(first ? S.tts.fromElement(first) : []);
    S.photos.forEach((ph, i) => {
      paras.push(`Фото ${i + 1}: ${ph.title}.`);
      ph.pins.forEach((p, k) => paras.push(`Метка ${k + 1}: ${p.t}. ${p.d}`));
    });
    return { title: 'Твои щиты', paras };
  };

  /* старые адреса */
  S.aliases = { ai: (arg) => (S.env === 'artifact' ? { name: 'ai', arg } : { name: 'claude', arg: 'how' }) };

  /* ================= ЗАПУСК ================= */
  S.buildCourse();
  S.boot();
  if (S.ai && S.ai.init) S.ai.init();
})();
