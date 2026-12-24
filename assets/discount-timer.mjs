import { isTelegramSalesPath } from './telegram-sales.mjs';

export const DISCOUNT_KEY = 'course-pay-discount-deadline-20261010';
export const DISCOUNT_DURATION = 24 * 60 * 60 * 1000;

/* «Командный» держит специальную цену трое суток, а не сутки: решение
   принимает компания, а внутреннее согласование за день не проходит.
   Срок закреплён в Дополнении № 6 к оферте (п. 2.2) и считается от Дня
   диагностики. Поэтому у тарифа свой ключ в localStorage и свой отсчёт —
   общий баннер над сеткой по-прежнему про 24 часа трёх основных тарифов. */
export const TEAM_DISCOUNT_KEY = 'course-pay-team-deadline-20261224';
export const TEAM_DISCOUNT_DURATION = 3 * 24 * 60 * 60 * 1000;
export const TARIFF_PRICES = {
  base: { name: 'Старт', full: '49 900 ₽', discounted: '39 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_1', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_4' },
  middle: { name: 'Средний', full: '69 900 ₽', discounted: '59 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_2', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_5' },
  pro: { name: 'Продвинутый', full: '139 900 ₽', discounted: '109 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_3', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_6' },

  /* buy_9 и buy_10 — предложения «Командный» в админке LMS (/admin/offers).
     Тариф продаётся до 5 сотрудников; состав и число личных встреч с Михаилом
     фиксируются письменно до оплаты (п. 2.4 Дополнения № 5 к оферте).
     Кто хочет больше пяти — пишет в переписку по ссылке под кнопкой. */
  team: { name: 'Командный', full: '249 000 ₽', discounted: '224 990 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_9', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_10' },
}

export const INSTALLMENT_MONTHS = 12;

/* Ежемесячный платёж при оплате частями: цена тарифа / 12, округление вверх
   до рубля — показанная сумма не может оказаться меньше реального платежа. */
export function getMonthlyPayment(price, months = INSTALLMENT_MONTHS) {
  const rub = Number(String(price).replace(/\D/g, ''));
  if (!rub) return '';
  return `${Math.ceil(rub / months).toLocaleString('ru-RU').replace(/\s/g, ' ')} ₽`;
}

export function getDiscountDeadline(storage, now = Date.now(), key = DISCOUNT_KEY, duration = DISCOUNT_DURATION) {
  try {
    const stored = storage.getItem(key);
    if (stored !== null) {
      const deadline = Number(stored);
      return Number.isFinite(deadline) && deadline > 0 && deadline <= now + duration ? deadline : 0;
    }
    const deadline = now + duration;
    storage.setItem(key, String(deadline));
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
  let teamDeadline = getDiscountDeadline(storage, Date.now(), TEAM_DISCOUNT_KEY, TEAM_DISCOUNT_DURATION);
  let previousActive;
  let previousTeamActive;
  const teamNote = root.querySelector('[data-team-deadline]');
  const digitsOf = (remaining) => [Math.floor(remaining / 3600), Math.floor(remaining % 3600 / 60), remaining % 60];
  const render = () => {
    const remaining = getRemainingSeconds(deadline);
    const teamRemaining = getRemainingSeconds(teamDeadline);
    const active = remaining > 0;
    const teamActive = teamRemaining > 0;
    banner.hidden = !active;
    if (teamNote) teamNote.hidden = !teamActive;
    if (active !== previousActive || teamActive !== previousTeamActive) {
      root.querySelectorAll('[data-pay-link]').forEach((button) => {
        const name = button.dataset.payLink;
        const tariff = TARIFF_PRICES[name];
        if (!tariff) return;
        // «Командный» живёт по своему сроку: его цена не должна гаснуть
        // вместе с суточным баннером остальных тарифов.
        const on = name === 'team' ? teamActive : active;
        const card = button.closest('.price-card');
        const price = on ? tariff.discounted : tariff.full;
        card.querySelector('.price-before').hidden = !on;
        card.querySelector('.price-current').textContent = price;
        card.querySelector('.price-condition').textContent = on
          ? (name === 'team' ? 'цена при оплате в первые 3 суток' : 'цена по вашему предложению')
          : 'полная стоимость';
        const installment = card.querySelector('[data-installment-amount]');
        if (installment) installment.textContent = `по ${getMonthlyPayment(price)}`;
        button.href = on ? tariff.discountedUrl : tariff.fullUrl;
      });
      previousActive = active;
      previousTeamActive = teamActive;
    }
    const values = digitsOf(remaining);
    root.querySelectorAll('[data-discount-digit]').forEach((digit, index) => {
      digit.textContent = String(values[index]).padStart(2, '0');
    });
    const teamValues = digitsOf(teamRemaining);
    root.querySelectorAll('[data-team-digit]').forEach((digit, index) => {
      digit.textContent = String(teamValues[index]).padStart(2, '0');
    });
  };
  render();
  const interval = globalThis.setInterval(render, 1000);
  root.addEventListener('visibilitychange', render);
  globalThis.addEventListener('storage', (event) => {
    if (event.key === DISCOUNT_KEY) deadline = Number(event.newValue) || 0;
    else if (event.key === TEAM_DISCOUNT_KEY) teamDeadline = Number(event.newValue) || 0;
    else return;
    render();
  });
  return () => globalThis.clearInterval(interval);
}
