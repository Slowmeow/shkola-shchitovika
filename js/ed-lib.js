/* Школа щитовика — библиотека аппаратов для редактора щита.
   Ширина серий в модулях (17,5 мм по DIN 43880) — по каталогам производителей; сверена с каталогом panel-workshop.ru/catalog
   (EKF, IEK, ABB) и документацией Schneider Electric Easy9 (EZ9R 2P — 36 мм, 4P — 72 мм; EZ9S 2P — 36 мм).
   EKF дополнительно сверена с «Каталогом для проектировщиков» EKF: номиналы, отключающая способность, ширина и высота по чертежам,
   клеммы JXB с артикулами (страница каталога — в поле src серии, подробности и найденные в каталоге противоречия — в norms/SOURCES.md).
   Высота корпуса — 85 мм, если у серии не задана своя (h). Перед заказом сверяй габариты с паспортом изготовителя.
   Свои аппараты пользователя хранятся в localStorage («shk:edlib»). */
(function () {
  'use strict';
  const S = window.SHK;

  const STD_IN = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
  const range = (a, b) => STD_IN.filter((x) => x >= a && x <= b);

  const BRANDS = {
    ekf: { name: 'EKF', note: 'на объекте пользователя' },
    iek: { name: 'IEK' },
    abb: { name: 'ABB' },
    se: { name: 'Schneider Electric' },
    sys: { name: 'Systeme Electric' },
    gen: { name: 'Общие' },
    my: { name: 'Мои' }
  };

  const KIND = {
    mcb: 'Автоматы', rcbo: 'Дифавтоматы', rcd: 'УЗО', sw: 'Выключатели нагрузки', spd: 'УЗИП', rn: 'Реле напряжения',
    km: 'Контакторы', fuse: 'Держатели предохранителей', ind: 'Сигнальные лампы', bell: 'Звонки', sock: 'Розетки на DIN-рейку', meter: 'Счётчики', dbus: 'Шины N и PE на DIN-рейку', xt: 'Кросс-модули', blank: 'Заглушки', stop: 'Ограничители на DIN-рейку', tb: 'Клеммы на DIN-рейку'
  };

  /* артикулы по шаблонам каталогов производителей (проверены на примерах: MVA20-1-016-C, mcb6-2-16B-av, mcb4763-1-16C-pro,
     2CDS251001R0164, EZ9F34116, C9F34116 и C9F14116); только целые номиналы от 10 А (у IEK — от 1 А), сверять перед заказом */
  const pad = (n, k) => String(n).padStart(k, '0');
  const okIn = (d, min) => Number.isInteger(d.In) && d.In >= (min || 10) && d.In <= 63;
  const ART = {
    'ekf-av6': (d) => (okIn(d) && d.curve ? `mcb6-${d.poles}-${d.In}${d.curve}-av` : ''),
    'ekf-va4763': (d) => (okIn(d) && d.curve ? `mcb4763-${d.poles}-${d.In}${d.curve}-pro` : ''),
    'iek-va4729': (d) => (okIn(d, 1) && d.curve ? `MVA20-${d.poles}-${pad(d.In, 3)}-${d.curve}` : ''),
    'abb-s200': (d) => (okIn(d) && d.curve === 'C' ? `2CDS25${d.poles}001R${pad(d.In, 3)}4` : ''),
    'se-ez9f': (d) => (okIn(d) && (d.curve === 'B' || d.curve === 'C') ? `EZ9F${d.curve === 'B' ? 1 : 3}4${d.poles}${pad(d.In, 2)}` : ''),
    'sys-c9f': (d) => (okIn(d) && (d.curve === 'B' || d.curve === 'C') ? `C9F${d.curve === 'B' ? 1 : 3}4${d.poles}${pad(d.In, 2)}` : '')
  };
  /* клеммы JXB EKF: plc-jxb-<сечение>/35<цвет>, цвет gy серый, b синий (каталог EKF, стр. 92–93); жёлто-зелёной PE в серии нет */
  const JXB = { 2.5: { amp: 25, cable: '1–2,5 мм²', strip: '10 мм', torque: '0,4 Н·м' }, 4: { amp: 35, cable: '2,5–4 мм²', strip: '10 мм', torque: '0,5 Н·м' },
    6: { amp: 50, cable: '4–6 мм²', strip: '12 мм', torque: '0,8 Н·м' }, 10: { amp: 70, cable: '6–10 мм²', strip: '12 мм', torque: '1,2 Н·м' },
    16: { amp: 90, cable: '10–16 мм²', strip: '14 мм', torque: '1,2 Н·м' }, 35: { amp: 125, cable: '16–35 мм²', strip: '18 мм', torque: '2,5 Н·м' } };
  Object.keys(JXB).forEach((sec) => { ART['ekf-jxb' + sec] = (d) => (d.cond === 'PE' ? '' : `plc-jxb-${sec}/35${d.cond === 'N' ? 'b' : 'gy'}`); });
  /* надпись серии на лицевой панели */
  const FACE = {
    'ekf-av6': 'AV-6', 'ekf-av10': 'AV-10', 'ekf-va4763': 'ВА 47-63', 'ekf-va4763-6': 'ВА 47-63', 'ekf-va4729b': 'ВА 47-29', 'ekf-va47100': 'ВА 47-100', 'ekf-va47125': 'ВА 47-125',
    'ekf-avdt63n': 'АВДТ-63', 'ekf-avdt63m': 'АВДТ-63М', 'ekf-dva6': 'DVA-6', 'ekf-ad32': 'АД-32', 'ekf-ad2': 'АД-2', 'ekf-ad4': 'АД-4', 'ekf-vd100n': 'ВД-100', 'ekf-dv': 'DV',
    'ekf-vn63n': 'ВН-63', 'ekf-opvc': 'ОПВ-C', 'ekf-rvb': 'RVb', 'ekf-km': 'КМ',
    'iek-va4729': 'ВА47-29', 'iek-m06n': 'M06N', 'iek-avdt32': 'АВДТ32', 'iek-avdt34': 'АВДТ34', 'iek-vd163': 'ВД1-63', 'iek-vn32': 'ВН-32', 'iek-ops1': 'ОПС1', 'iek-rnd': 'РН-Д', 'iek-km': 'КМ',
    'abb-s200': (d) => 'S20' + d.poles, 'abb-sh200': (d) => 'SH20' + d.poles, 'abb-basicm': 'Basic M', 'abb-ds200': 'DS200', 'abb-f200': (d) => 'F20' + d.poles, 'abb-sd200': (d) => 'SD20' + d.poles, 'abb-ovr': 'OVR',
    'se-ez9f': 'Easy9', 'se-ez9r': 'Easy9', 'se-ez9s': 'Easy9', 'sys-c9f': 'City9 Set'
  };

  /* w — ширина в модулях: число (на весь аппарат) или функция от числа полюсов */
  const perPole = (p) => p;
  const L = [
    // EKF — по «Каталогу для проектировщиков» EKF; ширина и высота — по чертежам каталога
    { id: 'ekf-av6', brand: 'ekf', series: 'AV-6 AVERES', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(1, 63), curves: ['B', 'C', 'D'], icu: 6, elc: 3, h: 81, cable: '1–25 мм² (жёсткий), 1–16 мм² (гибкий)', src: 'каталог EKF для проектировщиков, стр. 8–9' },
    { id: 'ekf-av10', brand: 'ekf', series: 'AV-10 AVERES', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(1, 63), curves: ['B', 'C', 'D'], icu: 10, elc: 3, h: 81, src: 'каталог EKF для проектировщиков, стр. 8–9' },
    { id: 'ekf-va4763', brand: 'ekf', series: 'ВА 47-63 4,5 кА PROxima', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(0.5, 63), curves: ['B', 'C', 'D'], icu: 4.5, h: 80, cable: '1–25 мм²', strip: '12 мм', comb: 'PIN (штырь)', torque: 'не более 2,5 Н·м', src: 'каталог EKF для проектировщиков, стр. 6–7' },
    { id: 'ekf-va4763-6', brand: 'ekf', series: 'ВА 47-63 6 кА PROxima', kind: 'mcb', poles: [1, 2, 3], w: perPole, In: range(6, 63), curves: ['B', 'C', 'D'], icu: 6, h: 80, strip: '12 мм', comb: 'PIN (штырь) или FORK (вилка)', src: 'каталог EKF для проектировщиков, стр. 6–7' },
    { id: 'ekf-va4729b', brand: 'ekf', series: 'ВА 47-29 Basic', kind: 'mcb', poles: [1, 2, 3], w: perPole, In: range(6, 63), curves: ['B', 'C'], icu: 4.5, h: 80, cable: '1–25 мм²', strip: '12 мм', comb: 'PIN (штырь)', src: 'каталог EKF для проектировщиков, стр. 6–7' },
    { id: 'ekf-va47100', brand: 'ekf', series: 'ВА 47-100 PROxima', kind: 'mcb', poles: [1, 2, 3, 4], w: (p) => p * 1.5, In: range(10, 125), curves: ['C', 'D'], icu: 10, elc: 3, h: 83, cable: 'до 35 мм²', note: 'полюс шириной 27 мм — полтора модуля', src: 'каталог EKF для проектировщиков, стр. 10–11' },
    { id: 'ekf-va47125', brand: 'ekf', series: 'ВА 47-125 PROxima', kind: 'mcb', poles: [1, 2, 3, 4], w: (p) => p * 1.5, In: range(80, 125), curves: ['C', 'D'], icu: 15, elc: 3, h: 83, cable: 'до 50 мм²', note: 'полюс шириной 27 мм — полтора модуля', src: 'каталог EKF для проектировщиков, стр. 10–11' },
    { id: 'ekf-avdt63n', brand: 'ekf', series: 'АВДТ-63 PROxima', kind: 'rcbo', poles: [2], w: 2, In: range(6, 63), curves: ['C'], ma: [30, 100], rt: ['A'], icu: 6, h: 81, cable: '1–16 мм²', comb: 'FORK (вилка)', note: 'только 1P+N', src: 'каталог EKF для проектировщиков, стр. 16–17' },
    { id: 'ekf-avdt63m', brand: 'ekf', series: 'АВДТ-63М PROxima', kind: 'rcbo', poles: [2], w: 1, In: range(6, 32), curves: ['C'], ma: [10, 30], rt: ['AC'], icu: 6, h: 83, cable: '1–10 мм²', note: '1P+N в корпусе шириной один модуль', src: 'каталог EKF для проектировщиков, стр. 16–17' },
    { id: 'ekf-dva6', brand: 'ekf', series: 'DVA-6 AVERES', kind: 'rcbo', poles: [2], w: 2, In: range(6, 40), curves: ['B', 'C', 'D'], ma: [10, 30, 100, 300], rt: ['AC', 'A'], icu: 6, h: 81, comb: 'PIN (штырь) или FORK (вилка)', note: 'номиналы — по panel-workshop.ru: таблица на стр. 14 каталога EKF противоречит фото аппарата', src: 'каталог EKF для проектировщиков, стр. 14–15 (размеры)' },
    { id: 'ekf-ad32', brand: 'ekf', series: 'АД-32 PROxima', kind: 'rcbo', poles: [2, 4], w: (p) => (p > 2 ? 4.5 : 2), In: range(16, 63), curves: ['C'], ma: [10, 30, 100], rt: ['AC', 'A'], icu: 4.5, h: 80, cable: '1–25 мм²', note: '3P+N по чертежу 80 мм — 4,5 модуля; номиналы выше 63 А из таблицы каталога не взяты — она совпадает с таблицей УЗО', src: 'каталог EKF для проектировщиков, стр. 14–15' },
    { id: 'ekf-ad2', brand: 'ekf', series: 'АД-2 PROxima', kind: 'rcbo', poles: [2], w: 4, In: range(16, 63), curves: ['C'], ma: [30, 100], rt: ['AC'], icu: 4.5, h: 92, cable: '1–25 мм²', note: 'по чертежу 71 мм — 4 модуля', src: 'каталог EKF для проектировщиков, стр. 14–15' },
    { id: 'ekf-ad4', brand: 'ekf', series: 'АД-4 PROxima', kind: 'rcbo', poles: [4], w: 7.5, In: range(16, 63), curves: ['C'], ma: [30, 100], rt: ['AC'], icu: 4.5, h: 92, cable: '1–25 мм²', note: 'по чертежу 134 мм — 7,5 модуля', src: 'каталог EKF для проектировщиков, стр. 14–15' },
    { id: 'ekf-vd100n', brand: 'ekf', series: 'ВД-100 PROxima', kind: 'rcd', poles: [2, 4], w: perPole, In: range(16, 100), ma: [10, 30, 100], rt: ['AC', 'A', 'S'], h: 82, cable: '1–25 мм²', src: 'каталог EKF для проектировщиков, стр. 12–13' },
    { id: 'ekf-dv', brand: 'ekf', series: 'DV AVERES', kind: 'rcd', poles: [2, 4], w: perPole, In: range(25, 100), ma: [30, 100, 300, 500], rt: ['AC', 'A', 'S', 'G'], h: 81, cable: '1–25 мм²', src: 'каталог EKF для проектировщиков, стр. 12–13' },
    { id: 'ekf-vn63n', brand: 'ekf', series: 'ВН-63 PROxima', kind: 'sw', poles: [1, 2, 3, 4], w: perPole, In: range(16, 63), h: 80, src: 'каталог EKF для проектировщиков, стр. 20–21' },
    { id: 'ekf-opvc', brand: 'ekf', series: 'ОПВ-C', kind: 'spd', poles: [1, 2, 3, 4], w: perPole, cls: 'T2', h: 90, cable: '6–16 мм²', src: 'каталог EKF для проектировщиков, стр. 24–25' },
    { id: 'ekf-rvb', brand: 'ekf', series: 'RVb', kind: 'rn', poles: [1], w: 2, In: [40, 50, 63] },
    { id: 'ekf-km', brand: 'ekf', series: 'КМ AVERES', kind: 'km', poles: [2, 4], w: (p) => (p > 2 ? 2 : 1), In: [20, 25, 40, 63], h: 90 },
    { id: 'ekf-cm', brand: 'ekf', series: 'Кросс-модуль', kind: 'xt', poles: [2, 4], w: (p) => (p > 2 ? 8 : 4.5), In: [100, 125] },
    { id: 'ekf-jxb2.5', brand: 'ekf', series: 'Клемма JXB-2,5/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, cable: JXB[2.5].cable + ', зачистка ' + JXB[2.5].strip + ', до ' + JXB[2.5].amp + ' А', torque: JXB[2.5].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    { id: 'ekf-jxb4', brand: 'ekf', series: 'Клемма JXB-4/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, cable: JXB[4].cable + ', зачистка ' + JXB[4].strip + ', до ' + JXB[4].amp + ' А', torque: JXB[4].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    { id: 'ekf-jxb6', brand: 'ekf', series: 'Клемма JXB-6/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, cable: JXB[6].cable + ', зачистка ' + JXB[6].strip + ', до ' + JXB[6].amp + ' А', torque: JXB[6].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    { id: 'ekf-jxb10', brand: 'ekf', series: 'Клемма JXB-10/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, cable: JXB[10].cable + ', зачистка ' + JXB[10].strip + ', до ' + JXB[10].amp + ' А', torque: JXB[10].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    { id: 'ekf-jxb16', brand: 'ekf', series: 'Клемма JXB-16/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, cable: JXB[16].cable + ', зачистка ' + JXB[16].strip + ', до ' + JXB[16].amp + ' А', torque: JXB[16].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    { id: 'ekf-jxb35', brand: 'ekf', series: 'Клемма JXB-35/35 PROxima', kind: 'tb', conds: ['', 'N'], poles: [1], w: 1, wOpts: [0.5, 1], h: 60, cable: JXB[35].cable + ', зачистка ' + JXB[35].strip + ', до ' + JXB[35].amp + ' А', torque: JXB[35].torque, note: 'цвета серый, синий, жёлтый, зелёный, красный; ширины в каталоге нет — в редакторе условная', src: 'каталог EKF для проектировщиков, стр. 92–93' },
    // Дополнительные аппараты. Ширина, наименование и артикул по карточкам изготовителей.
    // Расположение зажимов условное, не является распиновкой конкретной серии.
    { id: 'iek-ls47m', brand: 'iek', series: 'Лампа ЛС-47М, зелёная, 230 В', face: 'ЛС-47М', kind: 'ind', poles: [1], w: 1, voltage: '230 В', art: 'MLS20-230-K06',
      note: 'Расположение клемм условное. Цвет линзы на рисунке не показывает наличие напряжения.',
      src: 'IEK · MLS20-230-K06', sourceUrl: 'https://www.iek.ru/products/catalog/modulnoe_oborudovanie/modulnoe_oborudovanie_karat/dopolnitelnye_ustroystva_karat/signalnye_lampy/lampa_signalnaya_ls_47m_matritsa_zelenaya_iek' },
    { id: 'iek-zd47', brand: 'iek', series: 'Звонок ЗД-47, 230 В', face: 'ЗД-47', kind: 'bell', poles: [1], w: 1, voltage: '230 В', art: 'MZD10-230',
      note: 'Расположение клемм условное. Режим работы и схему управления сверь с паспортом.',
      src: 'IEK · MZD10-230', sourceUrl: 'https://www.iek.ru/products/catalog/modulnoe_oborudovanie/modulnoe_oborudovanie_karat/dopolnitelnye_ustroystva_karat/prochie_dopolnitelnye_ustroystva/zvonok_zd_47_na_din_reyku_iek' },
    { id: 'iek-rar10', brand: 'iek', series: 'Розетка РАр10-3-ОП с заземлением', face: 'РАр10-3-ОП', kind: 'sock', poles: [2], w: 2.5, In: [16], art: 'MRD10-16',
      note: 'Условные точки L, N и PE. Фактическое положение зажимов сверь с паспортом.',
      src: 'IEK · MRD10-16', sourceUrl: 'https://shop.iek.ru/catalog/modulnoe_oborudovanie/modulnoe_oborudovanie_karat/dopolnitelnye_ustroystva_karat/prochie_dopolnitelnye_ustroystva/rozetka_rar10_3_ops_zazemleniem_na_din_reyku_iek' },
    // IEK
    { id: 'iek-va4729', brand: 'iek', series: 'ВА47-29 KARAT', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(1, 63), curves: ['B', 'C', 'D'], icu: 4.5, cable: 'до 25 мм²' },
    { id: 'iek-m06n', brand: 'iek', series: 'ARMAT M06N', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(0.5, 63), curves: ['B', 'C', 'D'], icu: 6 },
    { id: 'iek-avdt32', brand: 'iek', series: 'АВДТ32', kind: 'rcbo', poles: [2], w: 2, In: range(6, 63), curves: ['B', 'C'], ma: [10, 30, 100, 300], rt: ['AC', 'A'], cable: 'до 25 мм²' },
    { id: 'iek-avdt34', brand: 'iek', series: 'АВДТ34', kind: 'rcbo', poles: [4], w: 4, In: range(6, 63), curves: ['C'], ma: [10, 30, 100, 300], rt: ['AC', 'A'] },
    { id: 'iek-vd163', brand: 'iek', series: 'ВД1-63', kind: 'rcd', poles: [2, 4], w: perPole, In: range(16, 100), ma: [10, 30, 100, 300], rt: ['AC', 'A'] },
    { id: 'iek-vn32', brand: 'iek', series: 'ВН-32', kind: 'sw', poles: [1, 2, 3, 4], w: perPole, In: range(20, 125) },
    { id: 'iek-ops1', brand: 'iek', series: 'ОПС1', kind: 'spd', poles: [1, 2, 3, 4], w: perPole, cls: 'T2' },
    { id: 'iek-rnd', brand: 'iek', series: 'РН-Д', kind: 'rn', poles: [1], w: 2, In: [25, 32, 40, 50, 63] },
    { id: 'iek-km', brand: 'iek', series: 'КМ', kind: 'km', poles: [2, 4], w: (p) => (p > 2 ? 2 : 1), In: [20, 25, 40, 63], h: 90 },
    // ABB
    { id: 'abb-s200', brand: 'abb', series: 'S200', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(0.5, 63), curves: ['B', 'C', 'D'], icu: 6, note: 'клемма с двумя окнами: провод и гребёнка' },
    { id: 'abb-sh200', brand: 'abb', series: 'SH200', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(6, 63), curves: ['B', 'C'] },
    { id: 'abb-basicm', brand: 'abb', series: 'Basic M', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(6, 63), curves: ['C'], icu: 4.5 },
    { id: 'abb-ds200', brand: 'abb', series: 'DS200', kind: 'rcbo', poles: [2], w: 2, In: range(6, 40), curves: ['C'], ma: [30], rt: ['AC', 'A'] },
    { id: 'abb-f200', brand: 'abb', series: 'F200', kind: 'rcd', poles: [2, 4], w: perPole, In: range(25, 63), ma: [30, 100, 300], rt: ['AC', 'A'] },
    { id: 'abb-sd200', brand: 'abb', series: 'SD200', kind: 'sw', poles: [1, 2, 3, 4], w: perPole, In: range(32, 63) },
    { id: 'abb-ovr', brand: 'abb', series: 'OVR', kind: 'spd', poles: [2, 4], w: perPole, cls: 'T2' },
    // Schneider Electric
    { id: 'se-sti', brand: 'se', series: 'Acti9 STI под вставку 10,3 × 38 мм', face: 'Acti9 STI', kind: 'fuse', poles: [1], w: 1, art: 'A9N15636',
      note: 'Ширина по паспорту 18 мм. Номинал держателя 25 А. Вставку выбирают и заказывают отдельно. На схеме условно показана проводящая цепь.',
      src: 'Schneider Electric · A9N15636', sourceUrl: 'https://eshop.se.com/sa/acti9-sti-1p-25a-fuse-10-3-x-38-mm-fuse-a9n15636.html' },
    { id: 'se-ez9f', brand: 'se', series: 'Easy9 EZ9F', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: range(6, 63), curves: ['B', 'C'], icu: 4.5 },
    { id: 'se-ez9r', brand: 'se', series: 'Easy9 EZ9R', kind: 'rcd', poles: [2, 4], w: perPole, In: range(25, 63), ma: [30, 100, 300], rt: ['AC', 'A'], cable: '1–25 мм² (гибкий), 1–35 мм² (жёсткий)' },
    { id: 'se-ez9s', brand: 'se', series: 'Easy9 EZ9S', kind: 'sw', poles: [1, 2, 3, 4], w: perPole, In: range(40, 100) },
    // Systeme Electric (бывший Schneider Electric в России)
    { id: 'sys-c9f', brand: 'sys', series: 'City9 Set', kind: 'mcb', poles: [1, 2, 3, 4], w: perPole, In: [6, 10, 16, 20, 25, 32, 40, 50, 63], curves: ['B', 'C'], icu: 4.5, elc: 3 },
    // общие
    { id: 'gen-compact', brand: 'gen', series: 'Компактный АВДТ 1P+N', kind: 'rcbo', poles: [2], w: 1, compact: true, In: range(6, 63), curves: ['B', 'C', 'D'], ma: [10, 30, 100, 300], rt: ['AC', 'A'], note: 'Учебная модель. Номинал, тип и положение нейтрали сверь с паспортом конкретного аппарата.' },
    { id: 'gen-spd', brand: 'gen', series: 'УЗИП T1+T2', kind: 'spd', poles: [1, 2, 3, 4], w: perPole, cls: 'T1+T2', note: 'Модель для компоновки. Ширину, схему включения и защиту уточни по паспорту.' },
    { id: 'gen-xt', brand: 'gen', series: 'Распределительный блок', kind: 'xt', poles: [2, 4], w: p => p === 4 ? 6 : 4, note: 'Условная ширина и расположение зажимов из конструктора.' },
    { id: 'gen-meter1', brand: 'gen', series: 'Счётчик 1ф на DIN', kind: 'meter', poles: [1], w: 4, wOpts: [4, 5, 6, 7], note: 'ширину и клеммы — по паспорту счётчика' },
    { id: 'gen-meter3', brand: 'gen', series: 'Счётчик 3ф на DIN', kind: 'meter', poles: [3], w: 7, wOpts: [6, 7, 8, 9] },
    { id: 'gen-meterpl1', brand: 'gen', series: 'Счётчик 1ф на панель (на винтах)', kind: 'meter', mount: 'panel', poles: [1], w: 7, wOpts: [6, 7, 8], h: 200, note: 'ставится на монтажную панель; габариты — по паспорту счётчика' },
    { id: 'gen-meterpl3', brand: 'gen', series: 'Счётчик 3ф на панель (на винтах)', kind: 'meter', mount: 'panel', poles: [3], w: 10, wOpts: [9, 10, 11, 12], h: 280, note: 'ставится на монтажную панель; габариты — по паспорту счётчика' },
    { id: 'gen-dbusN', brand: 'gen', series: 'Шина N на DIN-рейку', kind: 'dbus', cond: 'N', poles: [1], w: 4, wOpts: [2, 3, 4, 5, 6, 8], note: 'изолированная шина в корпусе; число зажимов — по паспорту' },
    { id: 'gen-dbusPE', brand: 'gen', series: 'Шина PE на DIN-рейку', kind: 'dbus', cond: 'PE', poles: [1], w: 4, wOpts: [2, 3, 4, 5, 6, 8], note: 'число зажимов — по паспорту' },
    { id: 'gen-blank', brand: 'gen', series: 'Заглушка', kind: 'blank', poles: [1], w: 1, wOpts: [0.5, 1, 2, 3, 4] },
    { id: 'gen-tb', brand: 'gen', series: 'Клемма проходная (серая)', kind: 'tb', poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, note: 'ширина в редакторе условная — полмодуля; настоящая — по каталогу клемм' },
    { id: 'gen-tbn', brand: 'gen', series: 'Клемма проходная N (синяя)', kind: 'tb', cond: 'N', poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, note: 'ширина в редакторе условная' },
    { id: 'gen-tbpe', brand: 'gen', series: 'Клемма PE (жёлто-зелёная)', kind: 'tb', cond: 'PE', poles: [1], w: 0.5, wOpts: [0.5, 1], h: 60, note: 'ширина в редакторе условная' },
    { id: 'gen-stop', brand: 'gen', series: 'Ограничитель на DIN-рейку', kind: 'stop', poles: [1], w: 0.5, wOpts: [0.5, 1], note: 'стопор: держит аппараты, чтобы не сползали по рейке; ширину сверь с паспортом' }
  ];

  const lsKey = 'shk:edlib';
  const loadMine = () => { try { return JSON.parse(localStorage.getItem(lsKey) || '[]'); } catch (e) { return []; } };
  const saveMine = (arr) => { try { localStorage.setItem(lsKey, JSON.stringify(arr)); } catch (e) { S.toast && S.toast('Не удалось сохранить: память браузера заполнена'); } };

  L.forEach((s) => { if (ART[s.id]) s.art = ART[s.id]; if (FACE[s.id]) s.face = FACE[s.id]; });
  const all = () => L.concat(loadMine().map((m) => Object.assign({ brand: 'my', poles: [m.poles || 1] }, m)));
  const byId = (id) => all().find((s) => s.id === id);
  const widthOf = (s, poles) => (typeof s.w === 'function' ? s.w(poles) : s.w);

  /* Аппарат редактора из серии: тип и клеммы совместимы с движком конструктора (S.engine.TERMS). */
  const make = (sid, opt = {}) => {
    const s = byId(sid);
    if (!s) return null;
    const poles = opt.poles || s.poles[0];
    const d = { sid, type: s.kind === 'km' ? 'km' : s.kind, poles, w: opt.w || widthOf(s, poles), brand: s.brand };
    if (s.In) d.In = opt.In || (s.In.includes(16) ? 16 : s.In.includes(40) ? 40 : s.In[0]);
    if (s.curves) d.curve = opt.curve || (s.curves.includes('C') ? 'C' : s.curves[0]);
    if (s.ma) { d.ma = opt.ma || (s.ma.includes(30) ? 30 : s.ma[0]); d.rt = opt.rt || (s.rt ? s.rt[0] : 'AC'); }
    if (s.cls) { d.cls = s.cls; d.scheme = poles === 4 ? '3+1' : poles === 2 ? '1+1' : String(poles); }
    if (s.kind === 'rcbo') d.compact = !!s.compact;
    if (s.kind === 'meter') d.mount = s.mount || 'din';
    if (s.kind === 'dbus' || s.kind === 'tb') d.cond = s.cond || (s.kind === 'dbus' ? 'N' : '');
    if (s.kind === 'xt') d.outs = (poles === 4 ? ['L1', 'L2', 'L3', 'N', 'L1', 'L2', 'L3', 'N'] : ['L', 'N', 'L', 'N', 'L', 'N', 'L', 'N']).map((c, i) => c + 'out' + i);
    return d;
  };

  S.edLib = { BRANDS, KIND, STD_IN, list: all, byId, widthOf, make, loadMine, saveMine };
})();
