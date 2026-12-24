import { isTelegramSalesPath } from './telegram-sales.mjs';

export const DISCOUNT_KEY = 'course-pay-discount-deadline-20261010';
export const DISCOUNT_DURATION = 24 * 60 * 60 * 1000;
export const TARIFF_PRICES = {
  base: { name: 'Старт', full: '49 900 ₽', discounted: '39 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_1', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_4' },
  middle: { name: 'Средний', full: '69 900 ₽', discounted: '59 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_2', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_5' },
  pro: { name: 'Продвинутый', full: '139 900 ₽', discounted: '109 900 ₽', fullUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_3', discountedUrl: 'https://t.me/LMS_Larkinmd7_bot?start=buy_6' },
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
  let previousActive;
  const render = () => {
    const remaining = getRemainingSeconds(deadline);
    const active = remaining > 0;
    banner.hidden = !active;
    if (active !== previousActive) {
      root.querySelectorAll('[data-pay-link]').forEach((button) => {
        // «Командный» в TARIFF_PRICES не входит: у него одна цена без
        // спецусловий и без таймера, поэтому его карточку здесь не трогаем.
        const tariff = TARIFF_PRICES[button.dataset.payLink];
        if (!tariff) return;
        const on = active;
        const card = button.closest('.price-card');
        const price = on ? tariff.discounted : tariff.full;
        card.querySelector('.price-before').hidden = !on;
        card.querySelector('.price-current').textContent = price;
        card.querySelector('.price-condition').textContent = on ? 'цена по вашему предложению' : 'полная стоимость';
        const installment = card.querySelector('[data-installment-amount]');
        if (installment) installment.textContent = `по ${getMonthlyPayment(price)}`;
        button.href = on ? tariff.discountedUrl : tariff.fullUrl;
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
