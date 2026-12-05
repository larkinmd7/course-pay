import { isTelegramSalesPath } from './telegram-sales.mjs';

export const DISCOUNT_KEY = 'course-pay-discount-deadline-20261010';
export const DISCOUNT_DURATION = 24 * 60 * 60 * 1000;
export const TARIFF_PRICES = {
  base: { name: 'Старт', full: '49 900 ₽', discounted: '39 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_1', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_4' },
  middle: { name: 'Средний', full: '69 900 ₽', discounted: '59 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_2', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_5' },
  pro: { name: 'Продвинутый', full: '139 900 ₽', discounted: '109 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_3', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_6' },

  /* У бота заняты buy_1..buy_6, команды под «Командный» там нет, а ссылка
     на несуществующую — мёртвая кнопка на самом дорогом тарифе. Пока обе
     ссылки ведут в переписку: тариф и так продаётся по запросу. Появятся
     ссылки на оплату (ЮKassa или buy_7/buy_8) — поменять эти две строки. */
  team: { name: 'Командный', full: '249 000 ₽', discounted: '198 990 ₽', fullUrl: 'https://t.me/starsevast?text=%D0%A5%D0%BE%D1%87%D1%83%20%D0%BD%D0%B0%20%D1%82%D0%B0%D1%80%D0%B8%D1%84%20%C2%AB%D0%9A%D0%BE%D0%BC%D0%B0%D0%BD%D0%B4%D0%BD%D1%8B%D0%B9%C2%BB%20%D0%BF%D1%80%D0%BE%D0%B3%D1%80%D0%B0%D0%BC%D0%BC%D1%8B%20AI%20Prime.%20%D0%9F%D0%BE%D0%B4%D1%81%D0%BA%D0%B0%D0%B6%D0%B8%D1%82%D0%B5%20%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B8%D1%8F%20%D0%B8%20%D1%81%D0%BE%D1%81%D1%82%D0%B0%D0%B2%20%D0%B4%D0%BB%D1%8F%20%D0%BA%D0%BE%D0%BC%D0%B0%D0%BD%D0%B4%D1%8B.', discountedUrl: 'https://t.me/starsevast?text=%D0%A5%D0%BE%D1%87%D1%83%20%D0%BD%D0%B0%20%D1%82%D0%B0%D1%80%D0%B8%D1%84%20%C2%AB%D0%9A%D0%BE%D0%BC%D0%B0%D0%BD%D0%B4%D0%BD%D1%8B%D0%B9%C2%BB%20%D0%BF%D1%80%D0%BE%D0%B3%D1%80%D0%B0%D0%BC%D0%BC%D1%8B%20AI%20Prime.%20%D0%9F%D0%BE%D0%B4%D1%81%D0%BA%D0%B0%D0%B6%D0%B8%D1%82%D0%B5%20%D1%83%D1%81%D0%BB%D0%BE%D0%B2%D0%B8%D1%8F%20%D0%B8%20%D1%81%D0%BE%D1%81%D1%82%D0%B0%D0%B2%20%D0%B4%D0%BB%D1%8F%20%D0%BA%D0%BE%D0%BC%D0%B0%D0%BD%D0%B4%D1%8B.' },
}

export const INSTALLMENT_MONTHS = 12;

/* Ежемесячный платёж при оплате частями: цена тарифа / 12, округление вверх
   до рубля — показанная сумма не может оказаться меньше реального платежа. */
export function getMonthlyPayment(price, months = INSTALLMENT_MONTHS) {
  const rub = Number(String(price).replace(/\D/g, ''));
  if (!rub) return '';
  return `${Math.ceil(rub / months).toLocaleString('ru-RU').replace(/\s/g, ' ')} ₽`;
}

export function getDiscountDeadline(storage, now = Date.now()) {
  try {
    const stored = storage.getItem(DISCOUNT_KEY);
    if (stored !== null) {
      const deadline = Number(stored);
      return Number.isFinite(deadline) && deadline > 0 && deadline <= now + DISCOUNT_DURATION ? deadline : 0;
    }
    const deadline = now + DISCOUNT_DURATION;
    storage.setItem(DISCOUNT_KEY, String(deadline));
    return deadline;
  } catch {
    return 0;
  }
}

export function getRemainingSeconds(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function initDiscountTimer(root = document, pathname = globalThis.location?.pathname ?? '') {
  if (isTelegramSalesPath(pathname)) return;
  const banner = root.querySelector('[data-discount-banner]');
  if (!banner) return;
  let storage;
  try { storage = globalThis.localStorage; } catch { /* Full prices without persistent storage. */ }
  let deadline = getDiscountDeadline(storage);
  let previousActive;
  const render = () => {
    const remaining = getRemainingSeconds(deadline);
    const active = remaining > 0;
    banner.hidden = !active;
    if (active !== previousActive) {
      root.querySelectorAll('[data-pay-link]').forEach((button) => {
        const tariff = TARIFF_PRICES[button.dataset.payLink];
        if (!tariff) return;
        const card = button.closest('.price-card');
        const price = active ? tariff.discounted : tariff.full;
        card.querySelector('.price-before').hidden = !active;
        card.querySelector('.price-current').textContent = price;
        card.querySelector('.price-condition').textContent = active ? 'цена по вашему предложению' : 'полная стоимость';
        const installment = card.querySelector('[data-installment-amount]');
        if (installment) installment.textContent = `по ${getMonthlyPayment(price)}`;
        button.href = active ? tariff.discountedUrl : tariff.fullUrl;
      });
      previousActive = active;
    }
    const values = [Math.floor(remaining / 3600), Math.floor(remaining % 3600 / 60), remaining % 60];
    root.querySelectorAll('[data-discount-digit]').forEach((digit, index) => {
      digit.textContent = String(values[index]).padStart(2, '0');
    });
  };
  render();
  const interval = globalThis.setInterval(render, 1000);
  root.addEventListener('visibilitychange', render);
  globalThis.addEventListener('storage', (event) => {
    if (event.key !== DISCOUNT_KEY) return;
    deadline = Number(event.newValue) || 0;
    render();
  });
  return () => globalThis.clearInterval(interval);
}
