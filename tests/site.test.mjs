import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pagePath = fileURLToPath(new URL('../index.html', import.meta.url));
const cssPath = fileURLToPath(new URL('../assets/styles.css', import.meta.url));
const jsPath = fileURLToPath(new URL('../assets/main.js', import.meta.url));
const dockerfilePath = fileURLToPath(new URL('../Dockerfile', import.meta.url));
const nginxPath = fileURLToPath(new URL('../nginx.conf', import.meta.url));
const offerPagePath = fileURLToPath(new URL('../offer/index.html', import.meta.url));
const offerPdfPath = fileURLToPath(new URL('../offer/public-offer.pdf', import.meta.url));
const authorPhotoPath = fileURLToPath(new URL('../assets/mikhail-larkin.jpg', import.meta.url));
const aiAdoptionImagePath = fileURLToPath(new URL('../assets/ai-adoption-visual.jpg', import.meta.url));
const typographyUrl = new URL('../assets/typography.mjs', import.meta.url);
const typographyPath = fileURLToPath(typographyUrl);
const orbitUrl = new URL('../assets/hero-orbit.mjs', import.meta.url);
const orbitPath = fileURLToPath(orbitUrl);
const testimonialCarouselUrl = new URL('../assets/testimonial-carousel.mjs', import.meta.url);
const testimonialCarouselPath = fileURLToPath(testimonialCarouselUrl);
const telegramSalesUrl = new URL('../assets/telegram-sales.mjs', import.meta.url);
const telegramSalesPath = fileURLToPath(telegramSalesUrl);
const metrikaUrl = new URL('../assets/metrika.mjs', import.meta.url);
const metrikaPath = fileURLToPath(metrikaUrl);

test('главная страница существует', () => {
  assert.equal(existsSync(pagePath), true, 'site/index.html должен существовать');
});

test('Telegram-версия включается только на маршруте /tg', async () => {
  assert.equal(existsSync(telegramSalesPath), true, 'должен существовать модуль Telegram-версии');
  const { isTelegramSalesPath } = await import(telegramSalesUrl.href);

  assert.equal(isTelegramSalesPath('/tg'), true);
  assert.equal(isTelegramSalesPath('/tg/'), true);
  assert.equal(isTelegramSalesPath('/tg/program'), true);
  assert.equal(isTelegramSalesPath('/'), false);
  assert.equal(isTelegramSalesPath('/tg-offer'), false);
});

test('Telegram-ссылка открывает @starsevast с готовым сообщением', async () => {
  assert.equal(existsSync(telegramSalesPath), true, 'должен существовать модуль Telegram-версии');
  const { buildTelegramContactUrl, getTariffMessage } = await import(telegramSalesUrl.href);
  const messages = {
    base: 'Хочу на тариф «Старт» программы AI Prime. Подскажите стоимость и условия.',
    middle: 'Хочу на тариф «Средний» программы AI Prime. Подскажите стоимость и условия.',
    pro: 'Хочу на тариф «Продвинутый» программы AI Prime. Подскажите стоимость и условия.',
  };

  for (const [tariff, expectedMessage] of Object.entries(messages)) {
    const contactUrl = buildTelegramContactUrl(getTariffMessage(tariff));
    const url = new URL(contactUrl);
    assert.equal(url.origin, 'https://t.me');
    assert.equal(url.pathname, '/starsevast');
    assert.equal(url.searchParams.get('text'), expectedMessage);
    assert.equal(contactUrl.includes('+'), false, 'пробелы в сырой Telegram-ссылке не должны превращаться в плюсы');
    // Сообщение должно начинаться с заявленного намерения, а не с вопроса:
    // человеку остаётся нажать отправку, ничего не дописывая.
    assert.match(contactUrl, /\?text=%D0%A5%D0%BE%D1%87%D1%83%20/);
  }

  const generalUrl = new URL(buildTelegramContactUrl(getTariffMessage()));
  assert.equal(generalUrl.searchParams.get('text'), 'Хочу на программу AI Prime. Подскажите тарифы и условия.');
});

test('существующий счётчик Метрики включается на всех страницах сайта', async () => {
  assert.equal(existsSync(metrikaPath), true, 'должен существовать модуль Метрики');
  const { METRIKA_COUNTER_ID, shouldInitMetrika } = await import(metrikaUrl.href);

  assert.equal(METRIKA_COUNTER_ID, 101476340);
  for (const pathname of [
    '/',
    '/tg',
    '/tg/',
    '/success/start/',
    '/success/middle/',
    '/success/advanced/',
    '/offer/',
    '/privacy/',
    '/personal-data-consent/',
  ]) {
    assert.equal(shouldInitMetrika(pathname), true, `Метрика должна работать на ${pathname}`);
  }
});

test('каждая публичная страница подключает модуль Метрики', () => {
  const pages = [
    'index.html',
    'offer/index.html',
    'privacy/index.html',
    'personal-data-consent/index.html',
    'error/index.html',
    'success/index.html',
    'success/start/index.html',
    'success/middle/index.html',
    'success/advanced/index.html',
  ];

  for (const page of pages) {
    const html = readFileSync(fileURLToPath(new URL(`../${page}`, import.meta.url)), 'utf8');
    const hasDirectImport = /\/assets\/metrika\.mjs\?v=[a-z0-9.-]+/i.test(html);
    const hasBundle = /assets\/main\.js\?v=[a-z0-9.-]+/i.test(html);
    assert.ok(hasDirectImport || hasBundle, `страница ${page} должна подключать Метрику`);
  }
});

test('клики по трём тарифам отправляют отдельные цели Метрики', async () => {
  const { METRIKA_GOALS, getMetrikaGoalForTariff } = await import(metrikaUrl.href);

  assert.deepEqual(METRIKA_GOALS, {
    base: 'tg_tariff_start_click',
    middle: 'tg_tariff_middle_click',
    pro: 'tg_tariff_advanced_click',
  });
  assert.equal(getMetrikaGoalForTariff('base'), 'tg_tariff_start_click');
  assert.equal(getMetrikaGoalForTariff('middle'), 'tg_tariff_middle_click');
  assert.equal(getMetrikaGoalForTariff('pro'), 'tg_tariff_advanced_click');
  assert.equal(getMetrikaGoalForTariff('unknown'), null);
});

test('кнопки «Оплатить» на главной отправляют отдельные цели Метрики', async () => {
  const { METRIKA_PAY_GOALS, getMetrikaGoalForPayLink } = await import(metrikaUrl.href);

  assert.deepEqual(METRIKA_PAY_GOALS, {
    base: 'pay_tariff_start_click',
    middle: 'pay_tariff_middle_click',
    pro: 'pay_tariff_advanced_click',
  });
  assert.equal(getMetrikaGoalForPayLink('base'), 'pay_tariff_start_click');
  assert.equal(getMetrikaGoalForPayLink('middle'), 'pay_tariff_middle_click');
  assert.equal(getMetrikaGoalForPayLink('pro'), 'pay_tariff_advanced_click');
  assert.equal(getMetrikaGoalForPayLink('unknown'), null);
});

function createFakeMetrikaPage(links) {
  const elements = links.map(([attribute, tariff]) => {
    const handlers = [];
    const dataset = attribute === 'data-pay-link' ? { payLink: tariff } : { telegramTariff: tariff };
    return {
      attribute,
      dataset,
      addEventListener: (type, handler) => { if (type === 'click') handlers.push(handler); },
      click: () => handlers.forEach((handler) => handler()),
      handlers,
    };
  });
  const root = {
    readyState: 'loading',
    querySelectorAll: (selector) => elements.filter((element) => selector === `[${element.attribute}]`),
    querySelector: () => null,
  };
  const calls = [];
  const runtime = {
    ym: (...args) => calls.push(args),
    addEventListener: () => {},
  };
  return { elements, root, runtime, calls };
}

test('клик «Оплатить» на главной вызывает reachGoal, а на /tg цели остаются прежними', async () => {
  const { initMetrikaForPage, METRIKA_COUNTER_ID } = await import(metrikaUrl.href);

  const home = createFakeMetrikaPage([['data-pay-link', 'base'], ['data-pay-link', 'middle'], ['data-pay-link', 'pro']]);
  initMetrikaForPage(home.root, '/', home.runtime);
  initMetrikaForPage(home.root, '/', home.runtime);
  home.elements.forEach((element) => element.click());
  assert.deepEqual(home.calls, [
    [METRIKA_COUNTER_ID, 'reachGoal', 'pay_tariff_start_click'],
    [METRIKA_COUNTER_ID, 'reachGoal', 'pay_tariff_middle_click'],
    [METRIKA_COUNTER_ID, 'reachGoal', 'pay_tariff_advanced_click'],
  ], 'каждый клик даёт ровно одну цель, повторная инициализация не дублирует обработчики');

  const tg = createFakeMetrikaPage([['data-telegram-tariff', 'base'], ['data-pay-link', 'base']]);
  initMetrikaForPage(tg.root, '/tg/', tg.runtime);
  tg.elements.forEach((element) => element.click());
  assert.deepEqual(tg.calls, [[METRIKA_COUNTER_ID, 'reachGoal', 'tg_tariff_start_click']]);
});

test('главный скрипт подключает Метрику, а success-страницы загружают тот же модуль', () => {
  const main = readFileSync(jsPath, 'utf8');
  const metrika = readFileSync(metrikaPath, 'utf8');

  assert.match(main, /from ['"]\.\/metrika\.mjs['"]/);
  assert.match(main, /initMetrikaForPage\(/);
  assert.match(metrika, /webvisor:\s*true/);
  for (const path of Object.keys(successPages)) {
    const resultPath = fileURLToPath(new URL(`../${path}`, import.meta.url));
    const page = readFileSync(resultPath, 'utf8');
    assert.match(page, /\/assets\/metrika\.mjs\?v=[a-z0-9.-]+/i);
    assert.match(page, /initMetrikaForPage\(/);
  }
});

test('политика раскрывает использование существующего счётчика Метрики', () => {
  const privacyPath = fileURLToPath(new URL('../privacy/index.html', import.meta.url));
  const privacy = readFileSync(privacyPath, 'utf8');

  assert.match(privacy, /Яндекс Метрика/);
  assert.match(privacy, /101476340/);
  assert.match(privacy, /cookie/i);
  assert.match(privacy, /Вебвизор[^<]*включён/);
  assert.doesNotMatch(privacy, /Сайт не использует системы веб-аналитики/);
  assert.match(privacy, /На всех страницах сайта используется Яндекс Метрика/);
});

test('Nginx отдаёт дубль на /tg и /tg/ с теми же ассетами', () => {
  const nginx = readFileSync(nginxPath, 'utf8');
  assert.match(nginx, /location = \/tg\s*{\s*try_files \/index\.html =404;/);
  assert.match(nginx, /location = \/tg\/\s*{\s*try_files \/index\.html =404;/);
  assert.match(nginx, /location \^~ \/tg\/assets\/\s*{/);
  assert.match(nginx, /application\/javascript js mjs;/);
});

test('локальный file-preview загружает собственные стили, скрипт и фото', () => {
  const html = readFileSync(pagePath, 'utf8');
  const pageUrl = pathToFileURL(pagePath);
  const assetReferences = [
    ['стили', html.match(/<link rel="stylesheet" href="([^"]*assets\/styles\.css(?:\?[^\"]+)?)"/)?.[1]],
    ['скрипт', html.match(/<script src="([^"]*assets\/main\.js(?:\?[^\"]+)?)"/)?.[1]],
    ['фото', html.match(/<img src="([^"]*assets\/mikhail-larkin\.jpg)"/)?.[1]],
  ];

  for (const [label, reference] of assetReferences) {
    assert.ok(reference, `в HTML должна быть ссылка на локальный ассет: ${label}`);
    const resolvedPath = fileURLToPath(new URL(reference, pageUrl));
    assert.equal(existsSync(resolvedPath), true, `file-preview должен находить ассет: ${label}`);
  }
});

test('mutable CSS и JavaScript получают новую версию без недельного immutable-кэша', () => {
  const html = readFileSync(pagePath, 'utf8');
  const nginx = readFileSync(nginxPath, 'utf8');

  assert.match(html, /assets\/styles\.css\?v=[a-z0-9.-]+/i);
  assert.match(html, /assets\/main\.js\?v=[a-z0-9.-]+/i);
  assert.doesNotMatch(nginx, /\.(?:css\|js)[^}]*immutable/s);
  assert.match(nginx, /max-age=300, must-revalidate/);
});

test('главная показывает утверждённый продукт и тарифы', () => {
  const html = readFileSync(pagePath, 'utf8');
  const required = [
    // Надзаголовок и строка формата убраны с первого экрана 06.10.2026: то же самое
    // сказано ниже в блоке «Как устроена программа», дублировать в шапке не нужно.
    'Шесть модулей на платформе',
    'Старт',
    '49 900 ₽',
    'Средний',
    '69 900 ₽',
    'Продвинутый',
    '139 900 ₽',
  ];

  for (const value of required) assert.match(html, new RegExp(value));
  assert.doesNotMatch(html, /1 октября 2026/);
  assert.doesNotMatch(html, /домашн/i);
  assert.doesNotMatch(html, /Личный канал на время программы/);
  assert.doesNotMatch(html, /Персональный технический аудит итогового проекта/);
});

test('оплата от компании или ИП ведёт в Telegram @starsevast', () => {
  const html = readFileSync(pagePath, 'utf8');
  const questionStart = html.indexOf('<summary>Можно оплатить от компании или ИП?</summary>');
  const questionEnd = html.indexOf('</details>', questionStart);
  const answer = html.slice(questionStart, questionEnd);

  assert.match(answer, /<a href="https:\/\/t\.me\/starsevast"[^>]*>@starsevast<\/a>/);
  assert.doesNotMatch(answer, /mailto:/);
});

test('на странице есть контакт для обращений в Telegram, без почты в вопросах', () => {
  const html = readFileSync(pagePath, 'utf8');
  assert.match(html, /<a href="https:\/\/t\.me\/starsevast"[^>]*>@starsevast<\/a>/);
  const faqStart = html.indexOf('<div class="faq-list">');
  const faqEnd = html.indexOf('</section>', faqStart);
  assert.doesNotMatch(html.slice(faqStart, faqEnd), /mailto:/);
});

test('интерактивная орбита ограничивает смещение относительно указателя', async () => {
  assert.equal(existsSync(orbitPath), true, 'должен существовать модуль интерактивной орбиты');
  const { calculatePointerParallax } = await import(orbitUrl.href);
  const rect = { left: 100, top: 50, width: 400, height: 200 };

  assert.deepEqual(calculatePointerParallax({ clientX: 300, clientY: 150 }, rect, 28), { x: 0, y: 0 });
  assert.deepEqual(calculatePointerParallax({ clientX: 100, clientY: 50 }, rect, 28), { x: -28, y: -28 });
  assert.deepEqual(calculatePointerParallax({ clientX: 900, clientY: 500 }, rect, 28), { x: 28, y: 28 });
});

test('первый экран выделяет ключевой результат цветом', () => {
  const html = readFileSync(pagePath, 'utf8');
  const heroStart = html.indexOf('<section class="hero" id="top">');
  const heroEnd = html.indexOf('</section>', heroStart);
  const hero = html.slice(heroStart, heroEnd);

  assert.match(hero, /<span class="hero-accent">AI-систему<\/span>/);
  assert.match(hero, /<span class="hero-accent-underline">автоматизации задач<\/span>/);
});

// Секция «Что изменится» убрана 30.10.2026: голая перебивка на три строки
// между первым экраном и кейсами только удлиняла страницу.
test('секция-перебивка «Что изменится» не вернулась', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.doesNotMatch(html, /<section class="section intro/);
  assert.doesNotMatch(html, /От отдельных чатов — к рабочей системе/);
});

test('программа подробно раскрывает каждый из шести модулей', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.equal((html.match(/class="module(?:\s|"[^>]*>)/g) ?? []).length, 6);
  assert.equal((html.match(/class="module-goal"/g) ?? []).length, 6);
  assert.equal((html.match(/class="module-topics"/g) ?? []).length, 6);
  assert.equal((html.match(/class="module-practice"/g) ?? []).length, 6);
  assert.equal((html.match(/class="module-result"/g) ?? []).length, 6);
  assert.match(html, /собственный AI-инструмент/i);
  assert.match(html, /сайты, презентации, креативы и интерфейсы/i);
  assert.match(html, /публичный продукт для пользователей/i);
  assert.match(html, /постоянно работающий агент/i);
  assert.doesNotMatch(html, /домашн/i);
});

test('программа ведёт от контекста до собственного продукта и сохраняет воздух между практикой и результатом', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  assert.match(html, /Из чего состоит программа/);
  assert.match(css, /\.module-topics\s*\{[^}]*flex:\s*1/s);
  assert.match(css, /\.module-result\s*\{[^}]*margin:\s*2[0-9]px\s+0\s+0/s);
});

test('отдельный блок объясняет формат занятий и сопровождения', () => {
  const html = readFileSync(pagePath, 'utf8');
  const formatStart = html.indexOf('<section class="section format"');
  const formatEnd = html.indexOf('</section>', formatStart);
  const format = html.slice(formatStart, formatEnd);

  assert.match(html, /id="format"/);
  assert.match(html, /Шесть модулей на платформе/);
  assert.match(html, /вопросы заранее/);
  assert.match(html, /вопросы по ходу/);
  assert.match(html, /Четыре групповые консультации/);
  assert.equal((format.match(/class="format-card/g) ?? []).length, 5);
  assert.match(format, /Две личные консультации/);
  assert.match(format, /сложност[а-яё]+ других участников/i);
  assert.match(format, /до того, как столкнётесь с ними сами/i);
});

test('практикум предлагает модули и еженедельные вебинары без старого календаря', () => {
  const html = readFileSync(pagePath, 'utf8');
  assert.doesNotMatch(html, /<time datetime=|class="schedule-calendar"|30 августа|17 сентября|Трёхнедельная|За три недели/);
  assert.match(html, /Четыре групповые консультации/);
  assert.doesNotMatch(html, /id="platform"|href="#platform"/);
  assert.match(html, /Шесть модулей на платформе/);
  for (const [before, current] of [['49 900', '39 900'], ['69 900', '59 900'], ['139 900', '99 900']]) {
    assert.ok(html.includes(`${before} ₽</s><span class="price-current">${before} ₽`));
  }
});

test('результаты объясняют переход от чат-ботов к созданию продуктов', () => {
  const html = readFileSync(pagePath, 'utf8');

  // Схема уровней использования AI со ссылкой на LinkedIn убрана по решению от 06.10.2026:
  // блок должен держаться на обещании результата, а не на чужой инфографике.
  // Файл assets/ai-adoption-visual.jpg остаётся в репозитории на случай возврата.
  // Блок «Что будет на выходе» убран 30.10.2026 вместе со схемой уровней AI.
  assert.doesNotMatch(html, /class="program-outcomes"/);
  assert.doesNotMatch(html, /ai-adoption-visual\.jpg/);
});

test('у каждой секции есть метка и заголовок, оба адаптивные', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  // Участники теперь с разных потоков, подпись блока больше не про первый.
  for (const label of ['Кейсы участников', 'Шесть модулей', 'Куда приводит этот маршрут', 'Как устроена программа', 'Тарифы']) {
    assert.match(html, new RegExp(`<p class="eyebrow section-label">${label}</p>`));
  }
  // иерархия изменена осознанно: метка стала мелкой метой, главным стал заголовок
  assert.match(css, /\.section-label\s*\{[^}]*font-size:\s*clamp\(/s);
  assert.match(css, /\.section-subtitle\s*\{[^}]*font-size:\s*clamp\(/s);
});

test('блок «Программа» открывается сразу модулями', () => {
  const html = readFileSync(pagePath, 'utf8');
  const programStart = html.indexOf('<section class="section program" id="program">');
  const modulesStart = html.indexOf('<div class="modules-head">', programStart);
  const programIntro = html.slice(programStart, modulesStart);

  // Шапка секции и карточка «До старта» убраны 30.10.2026.
  assert.doesNotMatch(programIntro, /<div class="section-head">/);
  assert.doesNotMatch(html, /<aside class="prep-card">/);
  assert.match(html, /<h2 class="modules-title">Из чего состоит программа<\/h2>/);
});

// Секция «Примеры результатов» убрана 30.10.2026: шесть карточек профессий
// дублировали кейсы первого потока и растягивали страницу.
test('секция примеров по профессиям не вернулась', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.doesNotMatch(html, /id="examples"/);
  assert.doesNotMatch(html, /class="example-card/);
});

test('блок автора содержит фото и подтверждённые факты', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.equal(existsSync(authorPhotoPath), true, 'должно быть локальное фото Михаила');
  assert.match(html, /src="assets\/mikhail-larkin\.jpg"/);
  assert.match(html, /alt="Михаил Ларькин"/);
  // Цифры и три продукта свёрнуты в одну строку 30.10.2026.
  assert.match(html, /class="author-numbers-line"/);
  assert.match(html, /35\+ проектов/);
  assert.doesNotMatch(html, /120 компаний/);
  assert.match(html, /2 000 участников/);
  assert.match(html, /ВШЭ/);
  assert.match(html, /РАНХиГС/);
  assert.match(html, /5 000\+ звонков в день/);
  assert.match(html, /200 млн ₽ дополнительной выручки в год/);

  for (const company of ['Сбер', 'СберУниверситет', 'Газпром нефть', 'ВТБ', 'S7', 'Авито', 'Магнит', 'Ростелеком', 'Ozon', 'СИБУР', 'GOOD WOOD', 'Деловая среда']) {
    assert.match(html, new RegExp(company));
  }

  assert.match(html, /Благодарственное письмо Сбера Михаилу Ларькину/);
  assert.match(html, /Подтверждение проведения занятий для S7 Group/);
  assert.match(html, /Благодарственное письмо СКБ Контур Михаилу Ларькину/);
  assert.doesNotMatch(html, /Альфа-Банк/);
  assert.ok((html.match(/class="company-logo/g) ?? []).length >= 10, 'компании должны показываться визуальными логотипами');
  assert.equal((html.match(/class="testimonial-logo/g) ?? []).length, 8, 'каждая благодарность должна начинаться с логотипа компании');
  const numbersPosition = html.indexOf('class="author-numbers-line"');
  const educationPosition = html.indexOf('class="author-education"');
  assert.ok(numbersPosition > -1 && educationPosition > numbersPosition, 'строка с опытом должна идти раньше преподавательского блока');
});

// Карточки продуктов убраны 30.10.2026: три блока с метриками свёрнуты
// в одну строку, ключевые цифры сохранены в ней.
test('роль в корпорации осталась в строке опыта', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.doesNotMatch(html, /class="product-proof"/);
  assert.match(html, /Как руководитель AI-проектов в корпорации/);
});

test('блок компаний показывает двенадцать локальных логотипов без сломанных ассетов', () => {
  const html = readFileSync(pagePath, 'utf8');
  const blockStart = html.indexOf('<section class="company-proof"');
  const blockEnd = html.indexOf('</section>', blockStart);
  const block = html.slice(blockStart, blockEnd);
  const logos = [...block.matchAll(/<img src="([^"]+)" alt="([^"]+)"/g)];

  assert.equal(logos.length, 12);
  assert.deepEqual(logos.map(([, , alt]) => alt), [
    'Сбер',
    'СберУниверситет',
    'Газпром нефть',
    'ВТБ',
    'S7 Airlines',
    'Авито',
    'Магнит',
    'Ростелеком',
    'Ozon',
    'СИБУР',
    'GOOD WOOD',
    'Деловая среда',
  ]);
  for (const [, source] of logos) {
    assert.equal(existsSync(fileURLToPath(new URL(`../${source}`, import.meta.url))), true, `логотип ${source} должен храниться вместе с сайтом`);
  }
});

test('все логотипы компаний стоят на едином тёмном фоне и используют чёткие векторные версии', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  assert.match(html, /assets\/company-logos\/avito-white\.svg/);
  assert.match(html, /assets\/company-logos\/magnit-white\.svg/);
  assert.doesNotMatch(css, /company-logo-(?:avito|magnit)[^{]*\{[^}]*background\s*:\s*white/s);
  assert.match(css, /\.company-proof \.company-logo\s*\{[^}]*background:\s*(?:#[0-9a-f]{6}|var\(--[a-z-]+\))/is);
});

test('Сбер и ВТБ в витрине, а первые благодарности используют чёткие локальные логотипы', () => {
  const html = readFileSync(pagePath, 'utf8');
  const requiredLogos = [
    'assets/company-logos/sber-white.svg',
    'assets/company-logos/vtb-white.svg',
    'assets/company-logos/s7-white.svg',
    'assets/company-logos/kontur-white.png',
  ];

  for (const source of requiredLogos) {
    assert.match(html, new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(existsSync(fileURLToPath(new URL(`../${source}`, import.meta.url))), true, `логотип ${source} должен храниться вместе с сайтом`);
  }

  assert.doesNotMatch(html, /company-logo-sber"><img src="assets\/company-logos-ai\/sber\.png/);
  assert.doesNotMatch(html, /company-logo-vtb"><img src="assets\/company-logos-ai\/vtb\.png/);
});

test('три благодарности помещаются в ряд, а документы видны целиком без обрезки', () => {
  const css = readFileSync(cssPath, 'utf8');

  assert.match(css, /\.testimonial-track\s*\{[^}]*grid-auto-columns:\s*calc\(\(100% - 28px\) \/ 3\)/s);
  assert.match(css, /\.testimonial-card\s*\{[^}]*grid-template-rows:\s*72px\s+auto/s);
  assert.match(css, /\.testimonial-document\s*\{[^}]*aspect-ratio:\s*210\s*\/\s*297/s);
  assert.match(css, /\.testimonial-document img\s*\{[^}]*object-fit:\s*contain/s);
});

test('благодарности показывают горизонтальную ленту настоящих документов без рекламных описаний', () => {
  const html = readFileSync(pagePath, 'utf8');
  const blockStart = html.indexOf('<section class="author-testimonials"');
  const blockEnd = html.indexOf('</section>', blockStart);
  const block = html.slice(blockStart, blockEnd);
  const documents = [...block.matchAll(/<a class="testimonial-document" href="([^"]+)"[\s\S]*?<img src="([^"]+)" alt="([^"]+)"/g)];

  assert.equal(documents.length, 8);
  assert.deepEqual(documents.map(([, , , alt]) => alt), [
    'Благодарственное письмо Сбера Михаилу Ларькину',
    'Подтверждение проведения занятий для S7 Group',
    'Благодарственное письмо СКБ Контур Михаилу Ларькину',
    'Благодарственное письмо Государственной комиссии по запасам полезных ископаемых',
    'Благодарственное письмо Colvir Михаилу Ларькину',
    'Благодарственное письмо компании Елва Михаилу Ларькину',
    'Благодарственное письмо ВОИ Михаилу Ларькину',
    'Благодарственное письмо S7 Airlines Михаилу Ларькину',
  ]);
  assert.match(block, /data-testimonial-track/);
  assert.match(block, /data-testimonial-prev/);
  assert.match(block, /data-testimonial-next/);
  assert.doesNotMatch(block, /<h4|<p>В письме|<p>В документе|Материал выступления/);
  for (const [, href, source] of documents) {
    assert.equal(href, source, 'превью должно открывать полный локальный документ');
    assert.equal(existsSync(fileURLToPath(new URL(`../${source}`, import.meta.url))), true, `документ ${source} должен храниться вместе с сайтом`);
  }
});

test('карусель благодарностей листает на одну карточку в выбранную сторону', async () => {
  assert.equal(existsSync(testimonialCarouselPath), true, 'должен существовать модуль карусели благодарностей');
  const { calculateCarouselDelta } = await import(testimonialCarouselUrl.href);

  assert.equal(calculateCarouselDelta(320, 14, 1), 334);
  assert.equal(calculateCarouselDelta(320, 14, -1), -334);
});

test('преподавательский опыт показывает логотипы РАНХиГС и ВШЭ', () => {
  const html = readFileSync(pagePath, 'utf8');
  const blockStart = html.indexOf('<div class="author-education">');
  const blockEnd = html.indexOf('<div class="license">', blockStart);
  const block = html.slice(blockStart, blockEnd);
  const logos = [...block.matchAll(/<img src="([^"]+)" alt="([^"]+)"/g)];

  assert.deepEqual(logos.map(([, , alt]) => alt), ['РАНХиГС', 'ВШЭ — Высшая школа экономики']);
  assert.doesNotMatch(block, /С проектом «Офис на районе» занял первое место в треке MVP на HSE Startup Cup\./);
  for (const [, source] of logos) {
    assert.equal(existsSync(fileURLToPath(new URL(`../${source}`, import.meta.url))), true, `логотип ${source} должен храниться вместе с сайтом`);
  }
});

test('номер образовательной лицензии открывает локальную выписку из реестра', () => {
  const html = readFileSync(pagePath, 'utf8');
  const match = html.match(/<a[^>]+href="([^"]+\.pdf)"[^>]*>№ Л035-01297-33\/03832611<\/a>/);

  assert.ok(match, 'номер лицензии должен быть ссылкой на PDF-выписку');
  assert.equal(
    existsSync(fileURLToPath(new URL(`../${match[1]}`, import.meta.url))),
    true,
    'PDF-выписка должна храниться вместе с сайтом',
  );
});

test('бонус указан только в первом тарифе и наследуется остальными', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');
  const pricingStart = html.indexOf('<section class="section pricing"');
  const pricingEnd = html.indexOf('</section>', pricingStart);
  const pricing = html.slice(pricingStart, pricingEnd);
  // «Командный» намеренно живёт ВНЕ сетки: 249 000 ₽ четвёртой колонкой сжимают
  // восприятие остальных цен, да и четыре карточки в ряд не живут на ноутбуке.
  // Поэтому считаем карточки внутри .pricing-grid, а не по всей секции.
  const gridStart = pricing.indexOf('<div class="pricing-grid">');
  const teamStart = pricing.indexOf('<article class="price-card price-team"');
  const grid = pricing.slice(gridStart, teamStart === -1 ? pricing.length : teamStart);
  const cards = grid.match(/<article class="price-card\b[\s\S]*?<\/article>/g) ?? [];

  assert.match(css, /\.pricing-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s);
  assert.equal(cards.length, 3, 'в сетке тарифов должно остаться три карточки');
  assert.match(pricing, /class="price-card price-team"/, 'пропала широкая карточка тарифа «Командный»');
  assert.match(cards[0], /Как дать AI-агенту управлять личными WhatsApp и Telegram/);
  assert.doesNotMatch(cards[1], /class="bonus-item"/);
  assert.doesNotMatch(cards[2], /class="bonus-item"/);
  assert.match(pricing, /До старта: разбор проекта, ТЗ и целей/);
  assert.match(pricing, /В середине или конце: консультация и докрутка решения/);
  assert.match(cards[2], /2 персональные встречи с Михаилом в Zoom/);
  assert.match(cards[2], /Поддержка в личном чате с Михаилом/);
});

/* «Командный» продаётся по запросу и стоит дороже всех. Три вещи, которые
   обязаны держаться вместе: цена не должна протечь на /tg (там цен нет вовсе),
   обе суммы обязаны жить в discount-timer.mjs — тот же источник, по которому
   цены сверяются с офертой, — а кнопка вести в переписку, пока у бота нет
   своей команды под этот тариф. */
test('тариф «Командный» — два варианта, обе цены внутри .price-bottom', () => {
  const html = readFileSync(pagePath, 'utf8');
  const js = readFileSync(fileURLToPath(new URL('../assets/telegram-sales.mjs', import.meta.url)), 'utf8');
  const timer = readFileSync(fileURLToPath(new URL('../assets/discount-timer.mjs', import.meta.url)), 'utf8');

  const card = html.match(/<article class="price-card price-team"[\s\S]*?<\/article>/);
  assert.ok(card, 'пропала карточка тарифа «Командный»');
  assert.match(card[0], /<h3[^>]*>Командный<\/h3>/);
  assert.match(card[0], /<p class="team-option-name">Средний<\/p>/);
  assert.match(card[0], /<p class="team-option-name">Персональный<\/p>/);
  assert.match(js, /'team-middle':\s*'Командный · Средний'/,
    'без записи в tariffNames кнопка на /tg не станет контактной');
  assert.match(js, /'team-personal':\s*'Командный · Персональный'/);

  // У вариантов одна цена без спецусловий, поэтому их нет в TARIFF_PRICES:
  // попадут туда — таймер начнёт зачёркивать цену и подставлять вторую ссылку.
  assert.doesNotMatch(timer, /\bteam[-:]/,
    '«Командный» снова в discount-timer.mjs — таймер начнёт менять его цену');
  assert.match(card[0], /225 000 ₽/, 'пропала цена варианта «Средний»');
  assert.match(card[0], /400 000 ₽/, 'пропала цена варианта «Персональный»');
  assert.doesNotMatch(card[0], /price-before/,
    'зачёркнутой цены у «Командного» быть не должно: спецусловий у тарифа нет');

  // telegram-sales.mjs вырезает .price-bottom целиком. Любая сумма снаружи
  // этого контейнера уедет на версию сайта, где цен нет вовсе.
  const bottoms = card[0].match(/<div class="price-bottom">[\s\S]*?<\/div>/g) || [];
  assert.equal(bottoms.length, 2, 'у каждого варианта должен быть свой .price-bottom');
  const outside = bottoms.reduce((rest, block) => rest.replace(block, ''), card[0]);
  assert.doesNotMatch(outside, /₽/, 'цена вне .price-bottom — протечёт на /tg');

  // Кнопки ведут в бота на предложения «Командный», а ссылка под карточкой
  // остаётся в переписку: по ней приходят за нетиповым составом.
  assert.match(card[0], /LMS_Larkinmd7_bot\?start=buy_9/, 'кнопка «Среднего» должна вести в бота');
  // «Персональный» продаёт десять часов личного времени Михаила на каждую
  // сделку, и до его подтверждения предложение buy_11 лежит черновиком.
  // Кнопка поэтому временно ведёт в переписку: ссылка на черновик — мёртвая.
  // Миша подтвердит — ставим href на buy_11 и возвращаем «Оплатить».
  assert.doesNotMatch(card[0], /LMS_Larkinmd7_bot\?start=buy_11/,
    'buy_11 ещё черновик — кнопка на него станет мёртвой');
  assert.match(card[0], /data-pay-link="team-personal">Оставить заявку</,
    'кнопка «Персонального» должна звать оставить заявку, а не оплатить');
  assert.equal((card[0].match(/t\.me\/starsevast\?text=/g) || []).length, 2,
    'в карточке должны быть две ссылки в переписку: «Персональный» и состав сверх типового');
});

test('типограф связывает короткие слова и не разрывает составные слова', async () => {
  assert.equal(existsSync(typographyPath), true, 'должен существовать модуль русской типографики');
  const { protectRussianTypography } = await import(typographyUrl.href);

  assert.equal(
    protectRussianTypography('И это в работе: AI-инструмент для эксперта и команды.'),
    'И\u00a0это в\u00a0работе: AI\u2011инструмент для\u00a0эксперта и\u00a0команды.',
  );
  assert.equal(
    protectRussianTypography('не в пустом чате, а с актуальной информацией; ни в один тариф'),
    'не\u00a0в\u00a0пустом чате, а\u00a0с\u00a0актуальной информацией; ни\u00a0в\u00a0один тариф',
  );
});

test('сайт и режим /tg используют единые названия тарифов', () => {
  const html = readFileSync(pagePath, 'utf8');
  const js = readFileSync(fileURLToPath(new URL('../assets/telegram-sales.mjs', import.meta.url)), 'utf8');

  for (const tariff of ['Старт', 'Средний', 'Продвинутый']) {
    assert.match(html, new RegExp(`<h3>${tariff}</h3>`));
    assert.match(js, new RegExp(`['"]${tariff}['"]`));
  }

  assert.doesNotMatch(html, /тариф «(?:Самостоятельный|С внедрением|Персональный)»/);
  assert.doesNotMatch(js, /['"](?:Самостоятельный|С внедрением|Персональный)['"]/);
});

test('главная содержит юридические ссылки и только боевые тарифы', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.match(html, /href="\/offer\/"/);
  assert.match(html, /href="\/privacy\/"/);
  assert.match(html, /href="\/personal-data-consent\/"/);

  // Сверяем не количество, а сам набор: лишняя кнопка оплаты на лендинге —
  // это либо забытый тестовый тариф, либо тариф, которого нет в оферте.
  const tariffs = [...html.matchAll(/data-pay-link="([^"]+)"/g)].map(([, name]) => name);
  assert.deepEqual(tariffs, ['base', 'middle', 'pro', 'team-middle', 'team-personal']);
  assert.doesNotMatch(html, /data-pay-link="test"|Тестовая оплата · 10 ₽/);
});

test('тарифы открывают оплату по полной цене без JavaScript', () => {
  const html = readFileSync(pagePath, 'utf8');
  const links = [...html.matchAll(/<a class="button[^"]*" href="([^"]+)"[^>]*data-pay-link="([^"]+)">([^<]*)<\/a>/g)];
  assert.equal(links.length, 5);

  // Три основных тарифа: без JavaScript в разметке обязана стоять ПОЛНАЯ цена
  // бота. Если сюда попадёт ссылка на цену Дня диагностики, человек с
  // выключенным JS заплатит меньше, чем показывает страница.
  const expected = { base: 'buy_1', middle: 'buy_2', pro: 'buy_3', 'team-middle': 'buy_9' };
  const byTariff = Object.fromEntries(links.map(([, href, tariff, label]) => [tariff, { href, label }]));
  // «Командный · Персональный» ждёт подтверждения Михаила и в бота пока не ведёт.
  const personal = new URL(byTariff['team-personal'].href);
  assert.equal(personal.pathname, '/starsevast');
  assert.ok(personal.searchParams.get('text'), 'в переписку по «Персональному» не подставляется сообщение');
  assert.equal(byTariff['team-personal'].label, 'Оставить заявку');
  for (const [tariff, start] of Object.entries(expected)) {
    const url = new URL(byTariff[tariff].href);
    assert.equal(url.origin, 'https://t.me');
    assert.equal(url.pathname, '/LMS_Larkinmd7_bot');
    assert.equal(url.searchParams.get('start'), start);
    assert.equal(byTariff[tariff].label, 'Оплатить');
  }


  assert.doesNotMatch(html, /href="https:\/\/yookassa.ru\/my\/i\//);
});

test('опубликована новая оферта от 3 октября 2026', () => {
  const page = readFileSync(offerPagePath, 'utf8');
  const pdfText = execFileSync('pdftotext', [offerPdfPath, '-'], { encoding: 'utf8' });
  assert.match(page, /3&nbsp;октября 2026/);
  assert.match(page, /public-offer\.pdf\?v=20261225-2/);
  assert.match(pdfText, /Редакция от 3 октября 2026 года/);
  assert.match(pdfText, /Севастьянов Матвей Алексеевич/);
  assert.match(pdfText, /661305367793/);
});

test('реквизиты в подвале совпадают со стороной договора из оферты', () => {
  const html = readFileSync(pagePath, 'utf8');
  const pdfText = execFileSync('pdftotext', [offerPdfPath, '-'], { encoding: 'utf8' });
  // Подвал обязан называть того, кто принимает оплату и отвечает по договору.
  // Расхождение с офертой вводит потребителя в заблуждение относительно стороны сделки.
  assert.match(html, /ИП Севастьянов Матвей Алексеевич/);
  assert.match(html, /661305367793/);
  assert.match(html, /325730000048020/);
  assert.match(pdfText, /Исполнитель: Индивидуальный предприниматель Севастьянов Матвей Алексеевич/);
  assert.doesNotMatch(html, /ИП Ларькин Михаил Дмитриевич/);
});

const successPages = {
  'success/start/index.html': 'Старт',
  'success/middle/index.html': 'Средний',
  'success/advanced/index.html': 'Продвинутый',
};

test('временная тестовая success-страница удалена после проверки оплаты', () => {
  const testResultPath = fileURLToPath(new URL('../success/test/index.html', import.meta.url));
  assert.equal(existsSync(testResultPath), false);
});

for (const [path, tariff] of Object.entries(successPages)) {
  test(`${path} не раздаёт приглашение в чат: доступ выдаёт менеджер после подтверждения оплаты`, () => {
    const resultPath = fileURLToPath(new URL(`../${path}`, import.meta.url));
    assert.equal(existsSync(resultPath), true, `${path} должен существовать`);
    const page = readFileSync(resultPath, 'utf8');
    assert.match(page, new RegExp(tariff));
    assert.doesNotMatch(page, /t\.me\/\+|t\.me\/joinchat|joinchat/i, 'success-страница открыта без оплаты и не должна содержать инвайт');
    assert.match(page, /Доступ в чат курса выдаёт менеджер после подтверждения оплаты/);
    assert.match(page, /href="https:\/\/t\.me\/starsevast"/);
    assert.match(page, /href="\/"/);
    assert.doesNotMatch(page, /место в программе подтверждено/i);
  });
}

for (const path of ['success/index.html', 'error/index.html']) {
  test(`${path} содержит возврат на страницу программы`, () => {
    const resultPath = fileURLToPath(new URL(`../${path}`, import.meta.url));
    assert.equal(existsSync(resultPath), true, `${path} должен существовать`);
    const page = readFileSync(resultPath, 'utf8');
    assert.match(page, /href="\/"/);
  });
}

test('мобильная сетка ограничивает ширину дочерних блоков', () => {
  const css = readFileSync(cssPath, 'utf8');
  assert.match(css, /\.limits\s*>\s*\*\s*\{[^}]*min-width:\s*0/s);
  assert.match(css, /h1,\s*h2,\s*h3\s*\{[^}]*overflow-wrap:\s*normal[^}]*word-break:\s*normal[^}]*text-wrap:\s*balance/s);
  assert.match(css, /p,\s*li\s*\{[^}]*text-wrap:\s*pretty/s);
  // на узких экранах заголовок обязан быть ограничен сверху, конкретные числа — вопрос дизайна
  const narrowH1 = css.match(/@media \(max-width:\s*580px\)[\s\S]*?h1\s*\{[^}]*font-size:\s*clamp\(\s*\d+px,\s*[\d.]+vw,\s*(\d+)px\s*\)/s);
  assert.ok(narrowH1, 'в медиазапросе 580px должен быть clamp для h1');
  assert.ok(Number(narrowH1[1]) <= 48, `верхняя граница заголовка на мобильном не должна превышать 48px, сейчас ${narrowH1[1]}px`);
});

test('статический контейнер имеет healthcheck и не публикует внутренний порт сам', () => {
  assert.equal(existsSync(dockerfilePath), true, 'Dockerfile должен существовать');
  assert.equal(existsSync(nginxPath), true, 'nginx.conf должен существовать');

  const dockerfile = readFileSync(dockerfilePath, 'utf8');
  const nginx = readFileSync(nginxPath, 'utf8');
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(nginx, /location = \/health/);
  assert.match(nginx, /try_files \$uri \$uri\/ =404/);
});

test('nginx отдаёт ES-модули .mjs с JavaScript MIME при включённом nosniff', () => {
  const nginx = readFileSync(nginxPath, 'utf8');

  assert.match(nginx, /types\s*\{[^}]*application\/javascript\s+mjs;[^}]*\}/s);
  assert.match(nginx, /X-Content-Type-Options\s+nosniff/);
});

test('обещание возврата на сайте подкреплено пунктом в оферте', () => {
  const html = readFileSync(pagePath, 'utf8');
  const pdfText = execFileSync('pdftotext', [offerPdfPath, '-'], { encoding: 'utf8' });

  const promisesWindow = /Первые 3 дня после оплаты — возврат полной суммы/.test(html);
  if (!promisesWindow) return;

  // Сайт заявляет безусловный возврат в трёхдневное окно. Если такого пункта нет
  // в оферте, страница обещает то, чего договор не даёт, — это прямой риск спора.
  assert.match(
    pdfText,
    /3\s*\(трёх\)\s*календарных\s+дней\s+после\s+оплаты/i,
    'в оферте нет пункта про трёхдневное окно возврата — обещание на сайте ничем не обеспечено',
  );
  // pdftotext переносит строки внутри абзаца, поэтому пробелы в шаблонах гибкие
  assert.match(pdfText, /возврат\s+уплаченной\s+суммы\s+в\s+полном\s+объёме/i);
  assert.match(pdfText, /независимо\s+от\s+объёма\s+фактически\s+оказанных\s+услуг/i);
});

test('старая редакция оферты не доступна по прямому адресу', () => {
  // /offer/public-offer.html отдавал редакцию от 3 сентября 2026, где стороной
  // договора указан другой ИП. На него ничего не ссылалось, но адрес был живой:
  // любой, кто придёт по старой ссылке или из поиска, прочитает недействующий договор.
  assert.equal(existsSync(fileURLToPath(new URL('../offer/public-offer.html', import.meta.url))), false);
});

test('ссылки на проекты участников открываются в новой вкладке и не передают реферер', () => {
  const html = readFileSync(pagePath, 'utf8');

  // Блок кейсов ссылается на чужие сайты — живые проекты участников. Это самое
  // сильное доказательство на странице, и одновременно единственное место, где
  // мы уводим человека с лендинга. Поэтому ссылка обязана открываться отдельно,
  // иначе посетитель уходит из воронки и не возвращается.
  const links = [...html.matchAll(/<p class="case-links">(.*?)<\/p>/gs)]
    .flatMap((block) => [...block[1].matchAll(/<a\s+([^>]*)>/g)].map((m) => m[1]));

  assert.ok(links.length >= 5, `ожидали минимум пять ссылок на проекты, нашли ${links.length}`);

  for (const attrs of links) {
    assert.match(attrs, /href="https:\/\//, `ссылка без https: ${attrs}`);
    assert.match(attrs, /target="_blank"/, `ссылка открывается в той же вкладке: ${attrs}`);
    assert.match(attrs, /rel="[^"]*noopener/, `ссылка без noopener: ${attrs}`);
  }
});

test('каждая цитата участника подписана именем', () => {
  const html = readFileSync(pagePath, 'utf8');
  // Подпись вынесена из blockquote наружу: в сжатой карточке на телефоне
  // цитата скрыта, а лицо и имя остаются — безликий кейс не продаёт.
  // Проверяем не вложенность, а то, что за каждой цитатой сразу идёт подпись.
  const quotes = [...html.matchAll(/<blockquote class="case-quote">.*?<\/blockquote>\s*(.{0,400}?)(?=<\/article>)/gs)];

  assert.ok(quotes.length >= 4, `ожидали минимум четыре цитаты, нашли ${quotes.length}`);
  for (const [, after] of quotes) {
    assert.match(after, /<div class="case-author">/, `после цитаты нет подписи: ${after.slice(0, 60)}`);
    assert.match(after, /<cite>[^<]{3,}<\/cite>/, `цитата без имени: ${after.slice(0, 60)}`);
  }
});

test('фотографии участников лежат в репозитории и подписаны именем', () => {
  const html = readFileSync(pagePath, 'utf8');
  const avatars = [...html.matchAll(/<span class="case-avatar">\s*<img ([^>]*)>/g)].map((m) => m[1]);

  assert.ok(avatars.length >= 4, `ожидали минимум четыре фото, нашли ${avatars.length}`);

  for (const attrs of avatars) {
    const src = attrs.match(/src="([^"]+)"/)?.[1];
    assert.ok(src, `у аватарки нет src: ${attrs}`);
    // Битое фото в кружке — пустая дырка рядом с настоящей цитатой.
    const file = fileURLToPath(new URL('../' + src, import.meta.url));
    assert.equal(existsSync(file), true, `файл фото не найден: ${src}`);
    // Без alt человек со скринридером слышит только «изображение».
    assert.match(attrs, /alt="[^"]{5,}"/, `у фото нет осмысленного alt: ${attrs}`);
  }
});

test('полоса перед тарифами ведёт в кейсы и показывает тех же участников', () => {
  const html = readFileSync(pagePath, 'utf8');
  const strip = html.match(/<a class="proof-strip"[^>]*>(.*?)<\/a>/s);

  assert.ok(strip, 'полоса-доказательство перед тарифами пропала');
  // Якорь — единственный смысл полосы: кейсы уехали в начало страницы,
  // и человеку у цены нужен короткий путь обратно к доказательству.
  assert.match(strip[0], /href="#cases"/);
  assert.match(html, /id="cases"/, 'якорь #cases ведёт в никуда');

  // Лица в полосе — те же файлы, что в подписях под цитатами. Любое другое
  // фото здесь означало бы участника, которого на странице нет.
  const faces = [...strip[1].matchAll(/src="(assets\/cases\/[^"]+)"/g)].map((m) => m[1]);
  assert.equal(faces.length, 4, `ожидали четыре лица, нашли ${faces.length}`);
  for (const src of faces) {
    assert.equal(existsSync(fileURLToPath(new URL('../' + src, import.meta.url))), true, `нет файла ${src}`);
    assert.ok(html.includes(`<img src="${src}"`), `фото ${src} не используется в кейсах`);
  }
});

test('каждый модуль подписан как занятие, а длительность названа один раз', () => {
  const html = readFileSync(pagePath, 'utf8');

  // Голая цифра «01» в плашке не читалась как номер занятия: человек видел
  // шесть карточек и не понимал, что модуль — это одно занятие.
  const labels = [...html.matchAll(/<span class="module-number">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['Занятие 1', 'Занятие 2', 'Занятие 3', 'Занятие 4', 'Занятие 5', 'Занятие 6']);

  // Длительность — средняя, поэтому стоит одной подписью над сеткой, а не
  // шесть раз в карточках, где повтор читался бы как точный хронометраж.
  const note = html.match(/<p class="modules-note">([^<]+)<\/p>/);
  assert.ok(note, 'пропала подпись над сеткой модулей');
  assert.match(note[1], /2,5 часа/);
  assert.match(note[1], /в среднем/);
});

test('суточное предложение обещает бессрочный доступ ровно так, как его даёт оферта', () => {
  const html = readFileSync(pagePath, 'utf8');
  const pdfText = execFileSync('pdftotext', ['-layout', offerPdfPath, '-'], { encoding: 'utf8' });

  const banner = html.match(/<aside class="discount-banner".*?<\/aside>/s);
  assert.ok(banner, 'пропал баннер суточного предложения');
  if (!/бессрочно/.test(banner[0])) return;

  // Пункт 8.9 оферты даёт бессрочный доступ только при оплате в День диагностики
  // или на следующий календарный день, иначе — 1,5 месяца после программы.
  // Баннер обещает то же самое; если пункт из договора уйдёт, обещание повиснет.
  assert.match(pdfText, /доступ\s+предоставляется\s+бессрочно/i,
    'в оферте нет пункта про бессрочный доступ — обещание в баннере ничем не обеспечено');
  assert.match(pdfText, /1,5\s*месяца\s+после\s+её\s+завершения/i);
  // Оговорку про более позднюю оплату с сайта убирать нельзя: без неё
  // «бессрочно» читается как безусловное обещание всем подряд.
  assert.match(banner[0], /1,5\s*месяца/);
});

// ── Правки 30.10.2026: бургер, карусели, шестое занятие, шрифт ─────────────

test('до 900px навигация уходит в бургер-меню', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  assert.match(html, /<button class="nav-burger"[^>]*data-nav-toggle/);
  assert.match(html, /aria-controls="nav-panel"/);
  assert.match(html, /<nav class="nav-panel" id="nav-panel" data-nav-panel/);
  for (const anchor of ['#program', '#cases', '#format', '#author', '#pricing', '#faq']) {
    assert.ok(html.includes(`<a href="${anchor}">`), `в меню должен быть якорь ${anchor}`);
  }
  assert.match(css, /\.nav-burger\s*\{\s*display:\s*none/);
  // Панель — тоже <nav>, а правило по элементу сильнее атрибута hidden:
  // без явного гашения она разворачивалась под шапкой на десктопе.
  assert.match(css, /\.nav-panel,\s*\.nav-panel\[hidden\]\s*\{\s*display:\s*none/);
});

test('кейсы и форматы собраны в карусели', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  assert.equal((html.match(/data-carousel(?=[\s>])/g) ?? []).length, 2);
  // Карусель включается только на узком экране в портретной ориентации:
  // на десктопе и в альбомной обе секции остаются сеткой.
  assert.match(css, /@media \(max-width: 900px\) and \(orientation: portrait\)/);
  assert.match(html, /<div class="cases-grid" data-carousel-track data-carousel-fit/);
  assert.match(html, /<div class="format-grid" data-carousel-track/);
  // Подгонка высоты — только у кейсов: отзывы разной длины. Плашки форматов
  // держат общую высоту, иначе кромка трека прыгает на каждом свайпе.
  assert.doesNotMatch(html, /<div class="format-grid"[^>]*data-carousel-fit/);
});

test('шестое занятие обещает опубликованный и работающий продукт', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.match(html, /опубликован на GitHub и работает на сервере/);
  // Демо с утренней сводкой из CRM убрано: модуль про публикацию, а не про сценарий.
  assert.doesNotMatch(html, /crm-digest/);
  assert.doesNotMatch(html, /class="module-demo"/);
});

test('обычный текст набран Montserrat', () => {
  const html = readFileSync(pagePath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');

  assert.match(css, /font-family:\s*"Montserrat",\s*"Geologica"/);
  // Шрифты раздаются только локально: внешних подключений на странице нет.
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  for (const weight of [400, 500, 600, 700]) {
    for (const subset of ['cyrillic', 'latin', 'latin-ext']) {
      const file = `montserrat-${subset}-${weight}-normal.woff2`;
      assert.equal(existsSync(`assets/fonts/${file}`), true, `нужен файл ${file}`);
      assert.ok(css.includes(`url("fonts/${file}")`), `${file} должен быть подключён`);
    }
  }
  // Знак рубля U+20BD лежит в latin-ext: без этого подмножества цены
  // отрисовываются запасным шрифтом и выпадают из набора.
  assert.match(css, /U\+20AD-20C0/);
});

test('первый экран обещает обгон конкурентов, а не базовый чатгпт', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.match(html, /обгонять конкурентов/);
  assert.doesNotMatch(html, /юзать как гугл или игрушку/);
});

test('подписчиков в контент-фабрике — 28 000', () => {
  const html = readFileSync(pagePath, 'utf8');

  assert.match(html, /с 900 до 28 000/);
  assert.doesNotMatch(html, /с 900 до 17 000/);
});
