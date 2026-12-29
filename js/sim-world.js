/* Планшет практики. Порядок на полке независим от номеров деталей в черновике. */
(function () {
  'use strict';
  const S = window.SHK, esc = S.esc, icon = S.icon;

  // Одни правила для открытого планшета, загруженного черновика и лучшего решения.
  function rules(level) {
    const {kind, pairs, take, steps, extra = []} = level;
    const pick = kind === 'pick', order = kind === 'order', number = kind === 'number';
    const right = pick ? take : order ? steps : pairs.map(pair => pair[1]);
    const labels = right.concat(extra), count = right.length, total = count + Number(number);
    const valid = n => Number.isInteger(n) && n >= 0 && n < labels.length;
    const blank = () => ({slots: Array(count).fill(-1), answer: '', checked: false});

    // Восстанавливаем только допустимые позиции. Разметка и подписи всегда берутся из урока.
    function restore(raw) {
      const out = blank();
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
      if (Array.isArray(raw.slots) && raw.slots.length === count) {
        for (let i = 0; i < count; i++) {
          const n = raw.slots[i];
          if (valid(n) && !out.slots.includes(n)) out.slots[i] = n;
        }
      }
      if (number && typeof raw.answer === 'string' && raw.answer.length <= 32 &&
        /^[\d.,+\-− ]*$/.test(raw.answer)) out.answer = raw.answer;
      out.checked = raw.checked === true;
      return out;
    }
    function numeric(answer) {
      const s = answer.trim().replace(',', '.').replace('−', '-');
      return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) ? Number(s) : NaN;
    }
    function answerOK(answer) {
      if (!number) return true;
      const diff = Math.abs(numeric(answer) - level.answer);
      return diff <= (level.tolerance ?? 0) + Number.EPSILON * Math.max(1, Math.abs(level.answer));
    }
    const fits = (n, i) => pick ? n >= 0 && n < count : n === i;
    const solved = d => d.checked && d.slots.every(fits) && answerOK(d.answer);
    const copy = d => ({slots: d.slots.slice(), answer: d.answer, checked: d.checked});
    function read(progress) {
      const draft = restore(progress), saved = restore(progress?.best);
      const best = solved(saved) ? saved : solved(draft) ? copy(draft) : null;
      const shelf = progress?.shelf;
      if (Array.isArray(shelf) && shelf.length === labels.length &&
          shelf.every(valid) && new Set(shelf).size === labels.length) draft.shelf = shelf.slice();
      return {...draft, best, done: !!best};
    }
    return {pick, order, number, labels, count, total, valid, blank, numeric, answerOK, fits, solved, copy, read};
  }
  function restore(id, progress) {
    if (!Object.hasOwn(S.simLevels || {}, id) || !progress || typeof progress !== 'object' || Array.isArray(progress)) return null;
    return rules(S.simLevels[id]).read(progress);
  }
  function mount(host, id, {save, progress, exit} = {}) {
    const level = S.simLevels && Object.hasOwn(S.simLevels, id) && S.simLevels[id];
    const title = S.lessonIndex?.[id]?.title || id;
    const nav = '<a href="#lesson.' + esc(id) + '" data-go="lesson.' + esc(id) + '" title="' + esc(title) + '">' +
      icon('back') + 'К уроку</a><a href="#sim.rooms" data-go="sim.rooms">' + icon('list') + 'Комнаты</a>';
    if (!level) {
      host.innerHTML = '<aside class="sl-panel"><nav class="sl-nav">' + nav +
        '</nav><p class="sl-body">Для этого урока пока нет задания.</p></aside>';
      return () => host.replaceChildren();
    }
    const {kind, pairs} = level;
    const {pick, order, number, labels, count, total, valid, blank, numeric, answerOK, fits, solved, copy, read} = rules(level);
    const atlas = S.simAtlas?.(id);
    const $ = sel => host.querySelector(sel);
    const events = new AbortController();
    const on = (name, fn) => host.addEventListener(name, fn, {signal: events.signal});
    const history = [];
    let selected = -1, target = -1, drag = null, frame = 0, over = null;
    const initial = read(progress);
    let draft = copy(initial), best = initial.best;
    function persist() {
      if (solved(draft)) best = copy(draft);
      save?.({...copy(draft), shelf: shelf.slice(), done: !!best, best: best ? copy(best) : null});
    }
    function remember() {
      if (history.length >= 50) history.shift();
      history.push(copy(draft));
    }
    function shuffle() {
      const a = labels.map((_, i) => i);
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (a.slice(0, count).every(fits)) [a[0], a[a.length - 1]] = [a[a.length - 1], a[0]];
      return a;
    }
    let shelf = initial.shelf || shuffle();
    const guide = pick ? 'Собери комплект. Нажми на предмет или перетащи его в ящик.' :
      order ? 'Нажимай по порядку или перетащи каждый шаг на своё место.' :
        'Перетащи предмет на место или нажми сначала на предмет, потом на место.';
    const help = pick ? 'Выбери ещё один предмет.' : 'Заполни свободные места.';
    const button = (cmd, text, attrs = '') =>
      '<button type="button" data-sl="' + cmd + '" ' + attrs + '>' + text + '</button>';
    host.innerHTML = '<aside class="sl-panel" aria-label="Практика по уроку">' +
      '<nav class="sl-nav">' + nav + button('fold', icon('eye') + 'Свернуть', 'aria-expanded="true"') + '</nav>' +
      '<div class="sl-body" tabindex="0" aria-label="Условия и стенд">' +
      (atlas ? '<figure class="sl-figure"><small>Пример из урока</small><div class="sl-art">' + atlas.art + '</div><figcaption>' +
        esc(atlas.note) + '</figcaption></figure>' : '') +
      '<small class="sx-title">Твоё задание</small><h2>' + esc(level.name) + '</h2><p class="sl-brief">' + esc(level.brief) + '</p>' +
      '<div class="sl-work">' + (number ? '<label class="sl-number">' + esc(level.question) +
        '<span><input class="inp" type="text" inputmode="decimal" maxlength="32" autocomplete="off" placeholder="Ответ"> ' +
        esc(level.unit) + '</span></label>' : '') +
      '<p class="sl-guide">' + esc(guide) + '</p><div class="sl-board"></div></div>' +
      '<div class="sl-result" role="status" hidden></div></div>' +
      '<footer class="sl-foot"><div class="sl-message" role="status"></div><div class="sl-actions">' +
      button('undo', icon('refresh'), 'aria-label="Отменить" title="Отменить · Ctrl + Z"') +
      '<span class="sl-meter"></span>' + button('main', '', 'class="btn" data-primary') +
      '</div></footer></aside>' +
      button('unfold', icon('target') + 'Задание', 'class="btn sl-unfold" aria-expanded="false" hidden');
    const body = $('.sl-body'), board = $('.sl-board'), work = $('.sl-work'), field = $('.sl-number input');
    const meter = $('.sl-meter'), message = $('.sl-message'), result = $('.sl-result');
    const main = $('[data-sl=main]'), undo = $('[data-sl=undo]'), panel = $('.sl-panel'), unfold = $('.sl-unfold');
    function say(text, error = false) {
      message.textContent = text;
      message.classList.toggle('sl-error', error);
    }
    function focus(node) {
      node?.focus({preventScroll: true});
    }
    function reveal(node, start = false) {
      if (!node) return;
      const b = body.getBoundingClientRect(), r = node.getBoundingClientRect();
      if (start || r.top < b.top || r.height > b.height) body.scrollTop += r.top - b.top - 10;
      else if (r.bottom > b.bottom) body.scrollTop += r.bottom - b.bottom + 10;
    }
    function primary() {
      if (panel.hidden) return;
      const b = body.getBoundingClientRect(), shelfTop = $('.sl-shelf')?.getBoundingClientRect().top;
      const jump = work.getBoundingClientRect().top > b.top + 24 && shelfTop > b.bottom - 58 &&
        !draft.checked && !draft.slots.some(valid) && !draft.answer && selected === -1 && target === -1;
      const text = solved(draft) ? 'Повторить' : jump ? 'К заданию' : 'Проверить';
      if (text !== main.textContent) main.textContent = text;
      main.dataset.jump = jump ? '1' : '0';
    }
    function progressBar() {
      const marks = draft.slots.map((n, i) => valid(n) ? draft.checked ? fits(n, i) ? 'ok' : 'bad' : 'set' : '');
      if (number) marks.unshift(draft.answer.trim() ? draft.checked ? answerOK(draft.answer) ? 'ok' : 'bad' : 'set' : '');
      const made = marks.filter(Boolean).length;
      meter.innerHTML = '<span class="sl-track" aria-hidden="true">' +
        marks.map(k => '<i class="' + k + '"></i>').join('') + '</span>' +
        '<span aria-label="Заполнено ' + made + ' из ' + total + '">' + made + ' / ' + total + '</span>';
      undo.disabled = !history.length;
      primary();
    }
    function render() {
      const won = solved(draft);
      const slots = draft.slots.map((n, i) => {
        const filled = valid(n), tested = filled && draft.checked;
        const mark = tested ? (fits(n, i) ? 'ok' : 'bad') : '';
        const name = order ? '<b class="sl-index">' + (i + 1) + '</b>' :
          pick ? '' : '<span class="sl-place">' + esc(pairs[i][0]) + '</span>';
        const content = filled ? esc(labels[n]) : pick ? 'В ящик' : order ? 'Выбери шаг' : 'Выбери';
        const symbol = tested ? icon(mark === 'ok' ? 'check' : 'alert') : filled ? icon('x') : icon('plus');
        return button('slot', name + '<span class="sl-fit">' + content + symbol + '</span>',
          'class="sl-slot ' + mark + '" data-slot="' + i + '" data-item="' + n + '" aria-pressed="' +
          (target === i) + '" ' + (won ? 'disabled' : '') + (filled && !won ? ' title="Нажми, чтобы снять, или перетащи"' : ''));
      });
      const items = shelf.filter(n => !draft.slots.includes(n)).map(n =>
        button('item', '<i aria-hidden="true"></i>' + esc(labels[n]),
          'data-item="' + n + '" aria-pressed="' + (selected === n) + '"'));
      board.innerHTML = '<div class="sl-rack sl-' + (number ? 'match' : kind) + '">' + slots.join('') + '</div>' +
        (won ? '' : '<div class="sl-shelf" role="group" aria-label="Полка">' + items.join('') + '</div>');
      if (field) {
        field.value = draft.answer;
        field.readOnly = won;
        field.setAttribute('aria-invalid', String(draft.checked && !answerOK(draft.answer)));
      }
      $('.sl-guide').hidden = won;
      result.hidden = !won;
      result.innerHTML = won ? '<strong>' + icon('check') + 'Задание выполнено</strong><p>' + esc(level.result) + '</p>' : '';
      progressBar();
    }

    const slotNode = i => $('[data-slot="' + i + '"]');
    const itemNode = n => $('[data-sl=item][data-item="' + n + '"]');
    function change(next, text, toFocus) {
      remember();
      draft = next;
      selected = target = -1;
      say(text);
      render();
      persist();
      focus(toFocus?.() || main);
    }
    function place(n, i) {
      const slots = draft.slots.slice(), from = slots.indexOf(n);
      if (i < 0) {
        say('Освободи место в комплекте. Нажми на предмет, чтобы снять его.', true);
        reveal($('.sl-rack'));
        return;
      }
      if (from === i) return;
      if (from !== -1) slots[from] = slots[i];
      slots[i] = n;
      const full = !slots.includes(-1);
      const text = full ? number && !draft.answer.trim() ? 'Теперь введи ответ.' : 'Можно проверить.' :
        pick ? 'В ящике ' + slots.filter(valid).length + ' из ' + count + '.' :
          order ? 'Следующий шаг — ' + (slots.indexOf(-1) + 1) + '.' : 'Выбери следующую пару.';
      change({...draft, slots, checked: false}, text, () => slotNode(i));
      reveal(slotNode(i));
    }
    function remove(i) {
      const slots = draft.slots.slice();
      slots[i] = -1;
      change({...draft, slots, checked: false}, 'Предмет снова на полке.', () => slotNode(i));
    }
    function choose(n) {
      if (target !== -1) return place(n, target);
      if (order || pick) return place(n, draft.slots.indexOf(-1));
      selected = selected === n ? -1 : n;
      say(selected === -1 ? '' : 'Выбери место для «' + labels[n] + '».');
      render();
      focus(itemNode(n));
      if (selected !== -1) reveal($('.sl-rack'));
    }
    function chooseSlot(i) {
      if (selected !== -1) return place(selected, i);
      if (valid(draft.slots[i])) return remove(i);
      target = target === i ? -1 : i;
      say(target === -1 ? '' : order ? 'Выбери шаг на полке.' : 'Выбери предмет на полке.');
      render();
      focus(slotNode(i));
      if (target !== -1) reveal($('.sl-shelf'));
    }
    function feedback() {
      if (solved(draft)) {
        say('');
        reveal(result);
        focus(main);
      } else if (number && !answerOK(draft.answer)) {
        say(Number.isNaN(numeric(draft.answer)) ? 'Введи число в поле ответа.' :
          'Проверь расчёт и единицы измерения.', true);
        reveal($('.sl-number'));
        focus(field);
      } else {
        const first = draft.slots.findIndex((n, i) => !fits(n, i));
        const countOK = draft.slots.filter(fits).length;
        say(draft.slots.includes(-1) ? help : 'Верно ' + countOK + ' из ' + count + '. ' +
          (order ? 'Переставь отмеченные шаги.' : pick ? 'Замени отмеченные предметы.' : 'Исправь отмеченные пары.'), true);
        reveal(slotNode(first));
        focus(slotNode(first));
      }
    }
    function check() {
      selected = target = -1;
      if (!draft.checked && draft.slots.every(fits) && answerOK(draft.answer)) remember();
      draft.checked = true;
      render();
      feedback();
      persist();
    }
    function revert() {
      if (!history.length) return;
      draft = history.pop();
      selected = target = -1;
      say('Действие отменено.');
      render();
      persist();
      if (draft.checked) feedback();
      if (!host.contains(document.activeElement) || undo.disabled) focus(main);
    }
    function fold(hide) {
      stopDrag();
      panel.hidden = hide;
      unfold.hidden = !hide;
      focus(hide ? unfold : $('[data-sl=fold]'));
      if (!hide) primary();
    }
    on('click', e => {
      if (e.target.closest('[data-go^="lesson."]') && exit && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        e.stopPropagation();
        exit();
        return;
      }
      const node = e.target.closest('[data-sl]');
      if (!node) return;
      switch (node.dataset.sl) {
        case 'fold': fold(true); break;
        case 'unfold': fold(false); break;
        case 'undo': revert(); break;
        case 'main':
          if (solved(draft)) {
            shelf = shuffle();
            change(blank(), 'Новая попытка. Прохождение сохранено.');
            reveal(work, true);
          } else if (main.dataset.jump === '1') {
            reveal(work, true);
            primary();
            focus(field || slotNode(0));
          } else check();
          break;
        case 'item': choose(+node.dataset.item); break;
        case 'slot': chooseSlot(+node.dataset.slot); break;
      }
    });
    if (field) on('input', e => {
      if (e.target !== field || solved(draft)) return;
      remember();
      const checked = draft.checked;
      draft.answer = field.value.slice(0, 32);
      draft.checked = false;
      say('');
      if (checked) render();
      else progressBar();
      persist();
    });
    on('keydown', e => {
      if (e.code === 'Space') e.stopPropagation();
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') {
        if (panel.hidden) return;
        e.stopPropagation();
        e.preventDefault();
        stopDrag();
        revert();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        if (drag || selected !== -1 || target !== -1) {
          stopDrag();
          selected = target = -1;
          say('');
          render();
          focus(main);
        } else fold(!panel.hidden);
      } else if (!panel.hidden && !solved(draft) && e.key === 'Enter' && (e.target === field || e.ctrlKey)) {
        e.preventDefault();
        e.stopPropagation();
        check();
      }
    });

    // Захват остаётся у исходной кнопки. Под пальцем ищем точку сброса, включая прокрутку длинного задания.
    function track() {
      const {x, y} = drag;
      const hit = document.elementFromPoint(x, y);
      let next = hit?.closest('[data-slot],.sl-shelf');
      if (pick && hit?.closest('.sl-rack') && draft.slots.includes(-1) && drag.from < 0) {
        next = slotNode(draft.slots.indexOf(-1));
      }
      if (!board.contains(next)) next = null;
      if (next !== over) {
        over?.classList.remove('sl-over');
        over = next;
        over?.classList.add('sl-over');
      }
    }
    function edgeScroll() {
      const {x, y} = drag, r = body.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top - 25 && y <= r.bottom + 25) {
        const dy = y < r.top + 34 ? -7 : y > r.bottom - 34 ? 7 : 0;
        if (dy) {
          body.scrollTop += dy;
          track();
        }
      }
      frame = requestAnimationFrame(edgeScroll);
    }
    function stopDrag() {
      if (!drag) return;
      const {ghost, node, pid} = drag;
      drag = null;
      if (node.hasPointerCapture(pid)) node.releasePointerCapture(pid);
      cancelAnimationFrame(frame);
      node.classList.remove('sl-source');
      board.classList.remove('sl-dragging');
      over?.classList.remove('sl-over');
      over = null;
      ghost?.remove();
    }
    on('pointerdown', e => {
      const node = e.target.closest('[data-item]');
      if (drag || !node || !valid(+node.dataset.item) || solved(draft) || !e.isPrimary || e.button !== 0) return;
      node.setPointerCapture(e.pointerId);
      drag = {node, pid: e.pointerId, n: +node.dataset.item, from: +(node.dataset.slot ?? -1),
        startX: e.clientX, startY: e.clientY};
    });
    on('pointermove', e => {
      if (!drag || drag.pid !== e.pointerId) return;
      const x = drag.x = e.clientX, y = drag.y = e.clientY;
      if (!drag.ghost) {
        if (Math.hypot(x - drag.startX, y - drag.startY) < 6) return;
        const ghost = drag.ghost = document.createElement('div');
        ghost.className = 'sl-ghost';
        ghost.textContent = labels[drag.n];
        ghost.setAttribute('aria-hidden', 'true');
        host.append(ghost);
        drag.node.classList.add('sl-source');
        board.classList.add('sl-dragging');
        frame = requestAnimationFrame(edgeScroll);
      }
      drag.ghost.style.left = x + 'px';
      drag.ghost.style.top = y + 'px';
      track();
    });
    on('pointerup', e => {
      if (!drag || drag.pid !== e.pointerId) return;
      const {n, from, ghost, node} = drag;
      if (!ghost) return stopDrag();
      drag.x = e.clientX;
      drag.y = e.clientY;
      track();
      const destination = over;
      stopDrag();
      // После сброса вне стенда браузер всё равно может послать click по захваченной кнопке.
      const block = event => {
        if (event.detail && event.target.closest('[data-item]') === node) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      };
      host.addEventListener('click', block, {capture: true, once: true, signal: events.signal});
      setTimeout(() => host.removeEventListener('click', block, true), 0);
      if (destination?.hasAttribute('data-slot')) place(n, +destination.dataset.slot);
      else if (destination && from >= 0) remove(from);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) on(type, e => {
      if (drag?.pid === e.pointerId) stopDrag();
    });
    body.addEventListener('scroll', primary, {signal: events.signal, passive: true});
    const observer = new ResizeObserver(primary);
    observer.observe(body);
    observer.observe(work);
    render();
    if (draft.checked) feedback();
    return () => {
      events.abort();
      observer.disconnect();
      stopDrag();
      host.replaceChildren();
    };
  }
  S.simWorld = {mount, restore};
})();
