/* Школа щитовика — программа обучения: направления, модули, порядок тем и шаблон урока */
(function () {
  'use strict';
  const S = window.SHK;
  const esc = S.esc;

  /* id урока: есть в курсе — откроется; помечен в S.reworked — переработан по новому шаблону */
  const L = (id, title, needs) => ({ id, title, needs: needs || [] });
  S.program = [
    {
      id: 'shchit', title: 'Щитовик: от физики до любого щита', color: ['#1f6feb', '#54aeff'],
      about: 'Главное направление. Сначала безопасность, потом физика, на ней — аппараты, расчёты и сборка. Каждая тема опирается только на пройденные.',
      modules: [
        { n: 0, id: 'm0', ach: 'Техника безопасности', r: 'c', ic: 'shield', title: 'Безопасность: минимум до начала работы', why: 'Правила поведения и первая помощь нужны раньше теории — их выполняют с первого дня.', lessons: [
          L('danger', 'Чем опасен электрический ток'), L('five-rules', 'Подготовка рабочего места: технические мероприятия', ['danger']), L('tools-safety', 'Средства защиты и проверка отсутствия напряжения', ['five-rules']),
          L('first-aid', 'Первая помощь при поражении током', ['danger']), L('org-measures', 'Кто разрешает работу: наряд, распоряжение, перечень работ', ['five-rules']), L('groups', 'Группы по электробезопасности и допуск', ['org-measures'])] },
        { n: 1, id: 'm1', ach: 'Закон Ома', r: 'r', ic: 'sigma', title: 'Физика электричества: постоянный ток', why: 'Без понятий заряда, напряжения, сопротивления и мощности дальше нельзя понять ни один аппарат.', lessons: [
          L('charge', 'Заряд, ток и проводимость: что движется в проводе'), L('ohm', 'Напряжение, сопротивление и закон Ома', ['charge']), L('resistivity', 'Удельное сопротивление: медь, алюминий, длина и сечение', ['ohm']),
          L('series-parallel', 'Последовательное и параллельное соединение, законы Кирхгофа', ['ohm']), L('power', 'Мощность и энергия', ['ohm']), L('joule', 'Нагрев током: закон Джоуля — Ленца и плохой контакт', ['power', 'resistivity'])] },
        { n: 2, id: 'm-ac', ach: 'Повелитель фаз', r: 'r', ic: 'bolt', title: 'Электромагнетизм, переменный ток и три фазы', why: 'На магнитном поле работают трансформатор, УЗО, контактор и двигатель; сеть в розетке — переменная и трёхфазная.', lessons: [
          L('magnet', 'Электромагнетизм: катушка, индукция, трансформатор', ['charge']), L('ac', 'Переменный ток: синусоида, частота, действующее значение', ['magnet']), L('cosfi', 'Реактивная мощность и cos φ', ['ac', 'power']),
          L('three', 'Трёхфазная система: фазное и линейное напряжение', ['ac']), L('unbalance', 'Несимметрия нагрузки, ток в нуле и обрыв нуля', ['three']), L('three-troubles', 'Аварийные режимы: перегрузка, короткое замыкание, утечка, перенапряжение', ['joule', 'three'])] },
        { n: 3, id: 'm-body', ach: 'Знаю, как бьёт ток', r: 'r', ic: 'shield', title: 'Человек и электрический ток', why: 'Защита строится от физиологии: зная пороги тока и время, понимаешь, откуда 30 мА и 0,4 с.', lessons: [
          L('body', 'Как ток действует на организм: пути, пороги, время', ['ohm', 'danger']), L('touch', 'Прямое и косвенное прикосновение, напряжение прикосновения и шага', ['body', 'three']),
          L('protect-classes', 'Как защищают людей: изоляция, автоматическое отключение, УЗО, классы защиты', ['touch'])] },
        { n: 4, id: 'm2', ach: 'Знаю сеть', r: 'r', ic: 'feeder', title: 'Электроснабжение и заземление', why: 'Откуда приходит питание и куда уходит ток аварии — основа выбора защиты.', lessons: [
          L('connection', 'От электростанции до щита: подстанция, ВРУ, ввод', ['three']), L('earth', 'Системы заземления TN-C, TN-S, TN-C-S, TT, IT', ['touch', 'connection']), L('pen', 'Проводник PEN и его разделение', ['earth']),
          L('ground', 'Заземлитель: устройство, сопротивление, измерение', ['earth']), L('equip', 'Уравнивание потенциалов: основная и дополнительная системы', ['ground'])] },
        { n: 5, id: 'm3', ach: 'Кабельщик', r: 'r', ic: 'cable', title: 'Проводники и соединения', why: 'Кабель — самое слабое место по нагреву; сечение, материал и контакт решают, будет ли пожар.', lessons: [
          L('cables', 'Кабели и провода: конструкция и маркировка', ['resistivity']), L('cross', 'Сечение и допустимый длительный ток', ['joule', 'cables']), L('aluminium', 'Алюминий: свойства, опасности и правила соединения', ['cross']),
          L('crimp', 'Зачистка, опрессовка, наконечники', ['cables']), L('connections', 'Соединения проводов: допустимые способы и почему', ['joule', 'crimp']), L('laying', 'Прокладка кабеля: способы и требования', ['cross'])] },
        { n: 6, id: 'm4', ach: 'Аппаратчик', r: 'e', ic: 'panel', title: 'Аппараты защиты и управления', why: 'Каждый аппарат — ответ на конкретную аварию из модуля 2.', lessons: [
          L('din', 'DIN-рейка, модули и корпуса'), L('fuse', 'Предохранители: плавкая вставка и её характеристики', ['three-troubles']), L('mcb', 'Автоматический выключатель: устройство и маркировка', ['three-troubles', 'magnet']),
          L('mcb-curves', 'Время-токовые характеристики B, C, D', ['mcb']), L('rcd', 'УЗО: принцип дифференциального трансформатора', ['magnet', 'protect-classes']), L('rcbo', 'Дифавтомат или УЗО с автоматами', ['rcd', 'mcb']),
          L('rcd-select', 'Противопожарное УЗО и селективность УЗО', ['rcd']), L('spd', 'УЗИП: импульсные перенапряжения', ['three-troubles']), L('rn', 'Реле напряжения', ['unbalance']),
          L('input', 'Вводной аппарат: автомат, выключатель нагрузки, предохранитель', ['mcb', 'fuse']), L('meter', 'Счётчики электроэнергии', ['power']), L('contactor', 'Контакторы и реле', ['magnet']),
          L('light-control', 'Импульсное реле, таймер, фотореле', ['contactor']), L('busbars', 'Шины N и PE, гребёнки, распределительные блоки', ['pen']), L('boards', 'Виды щитов: ВРУ, ГРЩ, ЩУ, ЩР, ЩО, ЩК', ['connection']), L('ip', 'Степени защиты IP и классы защиты', ['protect-classes'])] },
        { n: 7, id: 'm5', ach: 'Расчётчик', r: 'e', ic: 'calc', title: 'Расчёты', why: 'Здесь физика превращается в цифры на аппаратах и кабелях.', lessons: [
          L('calc-current', 'Ток по мощности: одна и три фазы', ['power', 'cosfi', 'three']), L('calc-load', 'Расчётная мощность и коэффициент спроса', ['calc-current']), L('choose', 'Выбор автомата и кабеля для линии', ['cross', 'mcb-curves']),
          L('vdrop', 'Потеря напряжения в линии', ['resistivity', 'choose']), L('kz', 'Ток короткого замыкания: от трансформатора до розетки', ['vdrop']), L('loop', 'Петля фаза — ноль: сработает ли защита', ['kz', 'mcb-curves']),
          L('phases', 'Распределение нагрузки по фазам', ['unbalance', 'calc-load']), L('selectivity', 'Селективность защиты', ['loop']), L('leak', 'Фоновые утечки и число линий на УЗО', ['rcd'])] },
        { n: 8, id: 'm7', ach: 'Читаю схемы', r: 'r', ic: 'map', title: 'Схемы', why: 'Схема — язык, на котором проект объясняет, что куда подключить.', lessons: [
          L('schemes', 'Виды схем и зачем их столько'), L('symbols', 'Условные обозначения и буквенные коды (обзор)', ['schemes']), L('read-single', 'Как читать однолинейную схему щита', ['symbols']),
          L('switches', 'Схемы выключателей: одно-, двухклавишный, проходные, перекрёстные', ['symbols']), L('sockets', 'Розеточные группы: подключение и разводка', ['read-single'])] },
        { n: 9, id: 'm6', ach: 'Нормоконтроль', r: 'r', ic: 'doc', title: 'Нормы', why: 'Нормы — это собранный опыт аварий. Зная их логику, не нужно зубрить.', lessons: [
          L('norms-map', 'Карта нормативов: что где искать'), L('flat-rules', 'Жильё и офис: обязательные требования', ['norms-map']), L('bathroom', 'Ванная: зоны и требования', ['equip', 'rcd']),
          L('panel-rules', 'Требования к самому щиту', ['norms-map']), L('docs', 'Документы после монтажа', ['panel-rules'])] },
        { n: 10, id: 'm8', ach: 'Сборщик', r: 'e', ic: 'tool', title: 'Сборка щита', why: 'Весь предыдущий курс сходится в одном щите.', lessons: [
          L('groups-plan', 'Шаг 1. Список потребителей и группы', ['calc-load', 'choose']), L('layout', 'Шаг 2. Компоновка щита', ['groups-plan', 'busbars']), L('tools-panel', 'Инструмент и материалы для сборки'),
          L('assembly', 'Шаг 3. Сборка по шагам', ['layout', 'crimp']), L('wiring-rcd', 'Подключение УЗО и дифавтоматов без ошибок', ['rcd', 'assembly']), L('tighten', 'Затяжка, укладка, маркировка', ['assembly']),
          L('mistakes', 'Типичные ошибки в щитах и их физика', ['wiring-rcd']), L('testing', 'Проверки и испытания', ['tighten']), L('first-on', 'Первое включение', ['testing']), L('old-panel', 'Как разобраться в чужом щите', ['read-single'])] },
        { n: 11, id: 'm9', ach: 'Сложные щиты', r: 'e', ic: 'motor', title: 'Сложные щиты', why: 'Три фазы, резерв, двигатели и учёт через трансформаторы — то, что отличает щитовика от монтажника.', lessons: [
          L('three-panel', 'Трёхфазный щит дома и офиса', ['phases', 'assembly']), L('motors', 'Электродвигатели: пуск и защита', ['magnet', 'three']), L('control', 'Цепи управления: самоподхват, реверс, блокировки', ['contactor', 'motors']),
          L('generator', 'Генератор и переключатель «сеть — генератор»', ['earth']), L('avr', 'Автоматический ввод резерва (АВР)', ['control', 'generator']), L('vfd', 'Частотный преобразователь в щите', ['motors']),
          L('vru', 'ВРУ и учёт через трансформаторы тока', ['meter', 'three-panel'])] },
        { n: 12, id: 'm-diag', ach: 'Диагност', r: 'e', ic: 'target', title: 'Измерения и поиск неисправностей', why: 'Щит не готов, пока его параметры не измерены.', lessons: [
          L('instruments', 'Приборы: мультиметр, клещи, мегаомметр, тестер петли', ['ohm']), L('insulation', 'Сопротивление изоляции: как и зачем мерить', ['instruments']), L('rcd-test', 'Проверка УЗО: ток и время срабатывания', ['rcd', 'instruments']),
          L('faults', 'Поиск неисправностей: выбивает автомат, УЗО, нет фазы', ['insulation'])] },
        { n: 13, id: 'm10', ach: 'Профессионал', r: 'r', ic: 'trophy', title: 'Профессия', why: 'Как превратить знания в работу и рост.', lessons: [L('career', 'Путь от помощника до профи'), L('estimate', 'Материалы и смета на щит', ['groups-plan'])] }
      ]
    },
    {
      id: 'sym', title: 'Обозначения на схемах', color: ['#8250df', '#c297ff'],
      about: 'Отдельный курс: от самых частых значков к редким, с происхождением каждого обозначения и карточками.',
      modules: [{ n: 1, id: 'm-sym', ach: 'Читаю любую схему', r: 'e', ic: 'map', title: 'Язык схем', why: 'Читать схему так же уверенно, как текст.', lessons: [
        L('sym-history', 'Откуда взялись стандарты схем: ЕСКД и МЭК'), L('sym-basic', 'Самые частые: автомат, УЗО, дифавтомат, рубильник, предохранитель', ['sym-history']),
        L('sym-letters', 'Буквенные коды QF, QS, FU, KM, KV и их происхождение', ['sym-basic']), L('sym-single', 'Обозначения на однолинейных схемах (ГОСТ 21.613)', ['sym-letters']),
        L('sym-control', 'Схемы управления: контакты, катушки, кнопки, лампы', ['sym-letters']), L('sym-wires', 'Провода, шины, маркировка проводников', ['sym-basic']),
        L('sym-rare', 'Редкие: трансформаторы тока, приборы, УЗИП, разрядники', ['sym-single']), L('sym-read', 'Как читать чужой проект целиком', ['sym-rare'])] }]
    },
    {
      id: 'gost', title: 'ГОСТы и нормы: что внутри и откуда взялось', color: ['#bc4c00', '#fb8f44'],
      about: 'Каждый стандарт — с историей: что было до него, какая авария или проблема его вызвала и почему цифры именно такие.',
      modules: [{ n: 1, id: 'm-gost', ach: 'Знаток стандартов', r: 'e', ic: 'doc', title: 'Стандарты щитовика', why: 'Понимать причину требования, а не только его текст.', lessons: [
        L('g-system', 'Как устроено техническое регулирование: закон, техрегламент, ГОСТ, СП'), L('g-read', 'Как читать сам стандарт: требования, IDT и MOD, замены', ['g-system']),
        L('g-50571', 'ГОСТ Р 50571 (МЭК 60364): электроустановки зданий', ['g-read']), L('g-mcb', 'ГОСТ IEC 60898-1: автоматические выключатели', ['g-50571']),
        L('g-rcd', 'ГОСТ IEC 61008 и 61009: УЗО и дифавтоматы', ['g-mcb']), L('g-boards', 'ГОСТ IEC 61439 и ГОСТ 32397: сами щиты', ['g-mcb']),
        L('g-cables', 'ГОСТ 31996, 31565 и 22483: кабели и пожарная безопасность', ['g-50571']), L('g-switchgear', 'ГОСТ IEC 60947: силовые автоматы, рубильники, контакторы', ['g-mcb']),
        L('g-ip', 'ГОСТ 14254 (IP) и классы защиты', ['g-read']), L('g-quality', 'ГОСТ 32144 и 29322: качество электроэнергии и стандартные напряжения', ['g-read']),
        L('g-spd', 'ГОСТ IEC 61643: УЗИП', ['g-50571']), L('g-safety', 'Электробезопасность по ГОСТ Р 12.1.038, ГОСТ 12.1.030 и 12.1.019', ['g-50571'])] }]
    },
    {
      id: 'hvac', title: 'Монтаж кондиционеров', color: ['#0e7490', '#22d3ee'],
      about: 'От устройства сплит-системы до пусконаладки: инструмент, стены, трасса, вакуум, электрика, ошибки и выход из нештатных ситуаций.',
      modules: [{ n: 1, id: 'm-hvac', ach: 'Климатчик', r: 'e', ic: 'snow', title: 'Сплит-системы', why: 'Отдельная профессия рядом с электрикой, которая постоянно пересекается со щитом.', lessons: [
        L('ac-cycle', 'Как работает сплит-система: холодильный цикл и хладагент'), L('ac-select', 'Подбор мощности и места установки', ['ac-cycle']), L('ac-tools', 'Инструмент и материалы монтажника', ['ac-cycle']),
        L('ac-walls', 'Стены: бетон, кирпич, газобетон, дерево, фасады — сверление и крепёж', ['ac-tools']), L('ac-route', 'Трасса: медь, теплоизоляция, дренаж, межблочный кабель', ['ac-select']),
        L('ac-indoor', 'Монтаж внутреннего блока', ['ac-route']), L('ac-outdoor', 'Монтаж наружного блока и работа на высоте', ['ac-walls']), L('ac-flare', 'Развальцовка и соединения: момент затяжки', ['ac-tools']),
        L('ac-vacuum', 'Вакуумирование и проверка на герметичность', ['ac-flare']), L('ac-charge', 'Дозаправка хладагента', ['ac-vacuum']), L('ac-electric', 'Электрика кондиционера: линия, автомат, кабель', ['choose']),
        L('ac-start', 'Пусконаладка и проверка параметров', ['ac-charge', 'ac-electric']), L('ac-troubles', 'Нештатные ситуации и как из них выйти', ['ac-start']), L('ac-service', 'Обслуживание и чистка', ['ac-start']),
        L('ac-law', 'Правила: фасад, согласования, работа на высоте, хладагенты и экология', ['ac-outdoor'])] }]
    },
    {
      id: 'soft', title: 'Программы и автоматизация', color: ['#6639ba', '#a371f7'],
      about: 'Проектные программы (AutoCAD, nanoCAD, Revit, QElectroTech), оформление проекта по ГОСТ, KNX, Zigbee, Wiren Board и логика сценариев: что платно, что бесплатно и как начать.',
      modules: [{ n: 1, id: 'm-soft', ach: 'Цифровой электрик', r: 'e', ic: 'layers', title: 'Программы и автоматизация', why: 'Проект, схема и умный дом сегодня делаются в программах; электрик, который их читает и настраивает, ценится выше.', lessons: [
        L('soft-tools', 'Программы электрика: что платно, что бесплатно и с чего начать'), L('soft-docs', 'Проект по ГОСТ: марки ЭМ и ЭО, состав комплекта, кабельный журнал', ['soft-tools']),
        L('soft-cad', 'Чертёж на компьютере: слои, масштаб, блоки и листы', ['soft-docs']), L('soft-bim', 'BIM: Revit и nanoCAD BIM Электро', ['soft-cad']),
        L('soft-knx', 'KNX: шина, адреса и программа ETS', ['soft-tools']), L('soft-radio', 'Zigbee и Aqara: беспроводная автоматика', ['soft-tools']),
        L('soft-wb', 'Контроллер на DIN-рейке: Wiren Board, Modbus, MQTT и правила', ['soft-tools']), L('soft-logic', 'Логика сценариев: условия, таймеры, гистерезис и защита от протечки', ['soft-wb']),
        L('soft-project', 'Учебный проект: квартира с умным светом и защитой от протечки', ['soft-logic', 'soft-docs'])] }]
    },
    {
      id: 'guides', title: 'Гайды по сложным щитам', color: ['#1a7f37', '#4ac26b'],
      about: 'Пошаговые разборы реальных щитов с расчётами — от задания до испытаний.',
      modules: [{ n: 1, id: 'm-guides', ach: 'Любой щит по плечу', r: 'l', ic: 'trophy', title: 'Разборы щитов', why: 'Чтобы собрать любой щит, нужно увидеть, как думают над разными задачами.', lessons: [
        L('gd-flat', 'Квартира: от плана потребителей до испытаний', ['groups-plan']), L('gd-house3', 'Дом 15 кВт, три фазы, котёл и ввод от ВЛ', ['three-panel']), L('gd-generator', 'Дом с генератором и АВР', ['avr']),
        L('gd-pump', 'Насосная с частотным преобразователем', ['vfd']), L('gd-office', 'Офис: ЩУ, ЩР и ЩО со своими задачами', ['vru']), L('gd-light', 'Щит освещения с датчиками и контакторами', ['light-control']),
        L('gd-workshop', 'Мастерская со станками', ['motors']), L('gd-vru', 'ВРУ многоквартирного дома', ['vru'])] }]
    }
  ];
  S.reworked = S.reworked || {};

  /* Курс собирается по программе: уроки лежат в разных файлах, порядок и модули задаёт S.program */
  S.lessonIndex = {};
  S.buildCourse = () => {
    const byId = {};
    (S.course || []).forEach((m) => m.lessons.forEach((l) => { if (!byId[l.id] || (l.v2 && !byId[l.id].v2)) byId[l.id] = l; if (l.v2) S.reworked[l.id] = true; }));
    S.lessonIndex = byId;
    const used = new Set();
    const mods = [];
    S.program.forEach((t) => t.modules.forEach((m) => {
      const lessons = m.lessons.map((x) => byId[x.id]).filter(Boolean);
      lessons.forEach((l) => used.add(l.id));
      mods.push({ id: m.id, n: m.n, title: m.title, sub: m.why, track: t.id, trackTitle: t.title, lessons, plan: m.lessons, ach: m.ach, r: m.r, ic: m.ic });
    }));
    const rest = Object.values(byId).filter((l) => !used.has(l.id));
    if (rest.length) mods.push({ id: 'm-other', n: 99, title: 'Дополнительно', sub: 'Уроки вне программы', track: 'shchit', trackTitle: S.program[0].title, lessons: rest, plan: rest.map((l) => ({ id: l.id, title: l.title, needs: [] })) });
    S.course = mods;
  };

  const lessonExists = (id) => !!S.lessonIndex[id] || (S.course || []).some((m) => m.lessons.some((l) => l.id === id));
  const allProg = () => S.program.reduce((a, t) => a.concat(t.modules.reduce((b, m) => b.concat(m.lessons), [])), []);
  const status = (id) => S.reworked[id] ? 'ready' : lessonExists(id) ? 'old' : 'new';
  S.programStatus = status;
  // Иллюстрации для указателей на маршруте. Одинаковая тема получает
  // одинаковый рисунок и в списке уроков, и в программе.
  const artById={};
  Object.entries({
    rules:'danger body touch protect-classes g-safety g-ip ip g-spd spd insulation',order:'five-rules org-measures docs norms-map panel-rules estimate soft-docs g-system',
    hat:'groups career',aid:'first-aid',measure:'tools-safety ohm meter instruments testing rcd-test first-on faults g-quality tools-panel ac-start',
    symbols:'series-parallel magnet contactor switches sockets control sym-basic sym-control sym-wires sym-rare soft-logic',
    wave:'charge ac cosfi three unbalance mcb-curves phases g-mcb rn vfd',
    bulb:'power joule light-control gd-light',cable:'resistivity pen cables cross aluminium crimp connections laying busbars tighten g-cables ac-route',
    earth:'earth ground equip loop kz',device:'fuse mcb rcd rcbo rcd-select input selectivity leak g-rcd g-switchgear wiring-rcd avr',
    calc:'calc-current calc-load choose vdrop gd-vru',house:'connection bathroom flat-rules gd-house3 soft-project g-50571',
    board:'din boards layout assembly old-panel three-panel vru g-boards gd-office soft-wb',
    plan:'schemes symbols read-single groups-plan sym-read sym-single soft-cad gd-flat',
    machine:'motors generator gd-generator gd-pump gd-workshop',pc:'soft-tools soft-bim soft-knx soft-radio',
    stages:'sym-history sym-letters g-read',air:'ac-cycle ac-select ac-indoor ac-outdoor ac-service'
  }).forEach(([kind,ids])=>ids.split(' ').forEach(id=>artById[id]=kind));
  const illustration = type => S.art(type);
  S.lessonArt=(id,n=0)=>illustration(artById[id]||(id.startsWith('ac-')?'air':'rules'),n);
  const routes={
    shchit:['board','От безопасной работы до сборки и проверки щита.'],
    sym:['symbols','По значку узнай аппарат, по линиям проследи его связи.'],
    gost:['stages','Узнай, откуда взялось требование и когда оно применимо.'],
    hvac:['air','От устройства сплит-системы до проверки готовой установки.'],
    soft:['pc','Построй план, свяжи устройства и проверь сценарий.'],
    guides:['house','Разбери путь от списка нагрузок до готового проекта.']
  };
  S.trackPicture=(track,heading=false)=>{
    const [image,insight]=routes[track.id]||['stages',track.about];
    return `<div class="learn-route">${illustration(image,1)}<div>${heading?`<h2 tabindex="-1">${esc(track.title)}</h2>`:''}<p>${esc(insight)}</p></div></div>`;
  };


  /* Колода Anki: одно имя подколоды для сайта и для генератора (tools/export-cards.cjs).
     Номера в названиях держат порядок курса: модули щитовика 00–13, другие направления — с 20 по порядку,
     отдельные колоды (разборы, сокращения, аппаратура, словарь) 80–91. */
  const pad2 = (n) => String(n).padStart(2, '0');
  S.anki = {
    root: 'Школа щитовика',
    url: S.env==='artifact'?'https://slowmeow.github.io/shkola-shchitovika/anki/shkola-shchitovika.apkg':'anki/shkola-shchitovika.apkg',
    modName(track, ti, m) { return track.id === 'shchit' ? `${pad2(m.n)} ${m.title}` : `${pad2(19 + ti)} ${track.title}`; },
    deckOf(id) {
      for (let ti = 0; ti < S.program.length; ti++) {
        const t = S.program[ti];
        for (const m of t.modules) {
          const li = m.lessons.findIndex((x) => x.id === id);
          if (li >= 0) return `${S.anki.root}::${S.anki.modName(t, ti, m)}::${pad2(li + 1)} ${m.lessons[li].title}`;
        }
      }
      return null;
    },
    box(id, extra) {
      const d = id ? S.anki.deckOf(id) : S.anki.root;
      return `<section class="box anki" style="margin-top:28px"><div class="lbl">${S.icon('layers')}Повторение в Anki</div>
        <p>${id ? 'Карточки этого урока — в подколоде' : 'Все карточки курса — в колоде'} <b>${esc(d.split('::').slice(1).join(' → ') || d)}</b>${extra || ''}. Скачай колоду один раз и импортируй в Anki (на телефоне — AnkiDroid или AnkiMobile). Когда колода обновится, импортируй новый файл поверх: изменённые карточки обновятся, история повторений сохранится.</p>
        <div class="row"><a class="btn sm" href="${S.anki.url}" download target="_blank" rel="noopener">${S.icon('download')}Скачать колоду Anki (.apkg)</a><a class="btn sm ghost" href="#program" data-go="program">Как учиться</a></div></section>`;
    }
  };
  S.programLessons = allProg;

  const TEMPLATE = [
    ['target', 'Зачем', 'что ты сможешь сделать после урока'],
    ['list', 'Что знать заранее', 'ссылки на уроки, на которые опирается тема'],
    ['bolt', 'Физика', 'строго, без аналогий: что происходит, какие величины, какая формула'],
    ['clock', 'История', 'что было до этого, какая проблема или авария привела к решению'],
    ['doc', 'Нормы', 'пункты ПУЭ, СП, ГОСТ и почему они такие'],
    ['tool', 'На объекте', 'порядок действий и проверка результата'],
    ['shield', 'Опасно', 'что может пойти не так и что делать, чтобы выжить'],
    ['x', 'Ошибки', 'частые ошибки и их физическая причина'],
    ['calc', 'Задачи', 'решённые примеры и задачи по уровням'],
    ['book', 'Новые слова', 'каждый термин урока — в словаре'],
    ['star', 'Проверка', 'тест и карточки для повторения']
  ];

  S.view('program', {
    tab: 'course', parent: 'course',
    render() {
      const all = allProg();
      const ready = all.filter((l) => status(l.id) === 'ready').length;
      const old = all.filter((l) => status(l.id) === 'old').length;
      const dot = (st) => st === 'ready' ? '<span class="badge fill-ok">готов</span>' : st === 'old' ? '<span class="badge warn">старая версия</span>' : '<span class="badge">в плане</span>';
      const help=`<details class="acc"><summary>Как устроен каждый урок</summary>
          <div class="list">${TEMPLATE.map(([ic, t, d]) => `<div class="setting">${S.icon(ic)}<span class="t"><b>${t}</b><span>${d}</span></span></div>`).join('')}</div></details>
        <details class="acc"><summary>Как учиться, чтобы запомнить</summary><div class="in prose">
          <p>Знание закрепляется не чтением, а попытками вспомнить. Поэтому после каждого урока — тест и карточки, а через несколько дней карточки возвращаются. Интервалы между повторами растут: так забывание останавливается с наименьшими затратами времени.</p>
          <ul>
            <li><b>Кривая забывания.</b> Герман Эббингауз в 1885 году заучивал бессмысленные слоги и измерял, сколько осталось в памяти. Без повторения большая часть забывалась за первые сутки.</li>
            <li><b>Интервальные повторения.</b> Себастьян Лейтнер в 1972 году предложил коробку с карточками, где выученное повторяется всё реже. Пётр Возняк в 1987 году описал алгоритм SM-2, на нём построена программа Anki (Дэмиен Элмс, 2006).</li>
            <li><b>Эффект тестирования.</b> В опытах Рёдигера и Карпика (2006) студенты, которые проверяли себя, через неделю помнили текст лучше тех, кто его перечитывал.</li>
            <li><b>Спиральная программа.</b> Джером Брунер (1960): к важной теме возвращаются несколько раз, каждый раз глубже. Так здесь устроены УЗО, заземление и короткое замыкание.</li>
            <li><b>Решённые примеры.</b> Джон Свеллер (теория когнитивной нагрузки, 1988): новичок быстрее учится на разобранных решениях, чем на самостоятельном поиске. Поэтому задачи идут от разобранных к самостоятельным.</li>
          </ul>
          <p>Ритм: один урок в день, затем карточки этого урока и задачи. Раз в неделю — итоговый тест по пройденному вперемешку.</p></div></details>`;
      return `<div class="wrap learn-plan">
        <div class="bench-title"><h1 class="h1">Программа <span class="learn-total" title="Готово тем">${ready}/${all.length}</span></h1>
          <div class="row"><a class="btn" href="#course" data-go="course">Курс</a>${S.tts.btn('Слушать')}</div></div>
        ${old?`<p class="muted">Старая версия — ${old}. В плане — ${all.length - ready - old}.</p>`:''}
        <label class="learn-index"><select class="inp" data-program-jump aria-label="Перейти к направлению"><option value="">Перейти к направлению</option>${S.program.map((t,i)=>`<option value="${i}">${esc(t.title)}</option>`).join('')}</select><button class="btn" type="button" data-study-help>Как учиться</button></label>
        ${S.program.map((t) => `<section class="learn-section">${S.trackPicture(t,true)}
          ${t.modules.map((m) => `<details class="mod" style="margin-top:10px"${t.id === 'shchit' && m.n <= 1 ? ' open' : ''}><summary><span class="node"><b>${m.n}</b></span><span class="mt"><b>${esc(m.title)}</b><span>${esc(m.why)}</span></span><span class="side"><span>${m.lessons.filter((l) => status(l.id) === 'ready').length}/${m.lessons.length}</span></span></summary>
            ${m.lessons.map((l,i) => { const st = status(l.id); const inner = `<span class="learn-mark">${S.lessonArt(l.id,i)}</span><span class="t"><b>${esc(l.title)}</b>${l.needs.length ? `<span>Сначала — ${l.needs.map((x) => { const p = allProg().find((y) => y.id === x); return esc(p ? p.title : x); }).join('; ')}</span>` : ''}</span>${st==='ready'?'':dot(st)}`; return st === 'new' ? `<div class="lrow">${inner}</div>` : `<a class="lrow" href="#lesson.${l.id}" data-go="lesson.${l.id}">${inner}</a>`; }).join('')}</details>`).join('')}</section>`).join('')}
        <div class="learn-help">${help}</div>
      </div>`;
    },
    mount(root) {
      const chooser=root.querySelector('[data-program-jump]');
      root.querySelector('[data-study-help]').onclick=()=>{
        const info=root.querySelector('.learn-help .acc:last-child');
        info.open=true;
        info.querySelector('summary').focus({preventScroll:true});
        root.querySelector('.learn-help').scrollIntoView({block:'start'});
      };
      chooser.onchange=()=>{
        if(!chooser.value)return;
        const heading=root.querySelectorAll('.learn-section h2')[Number(chooser.value)];
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'start'});
        chooser.value='';
      };
    }
  });
})();
