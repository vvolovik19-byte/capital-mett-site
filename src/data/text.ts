// Подстановки в текстах с ценами. Общие для страниц сырья ([material].astro) и страницы «Цены» (tseny.astro).
// В текстах можно писать: {phone}, {yards}, {hours}, {date}, {price:Позиция}, {kg:Позиция} (цена за тонну → за кг),
// {mul:Позиция:15} (цена за кг × 15), ссылки вида [текст](/адрес).
import site from './site.json';
import yards from './yards.json';
import { prices, perKg, rub, updatedText } from './prices';

export const priceOf = (name: string) => prices.find((p) => p.name === name && typeof p.price === 'number');

// Если позиции нет в прайсе (или цена не числом) — «по звонку», чтобы фраза не ломалась.
const tokens = (s: string) => s
  .replaceAll('{yards}', String(yards.length))
  .replaceAll('{hours}', site.hours)
  .replaceAll('{date}', updatedText)
  .replace(/\{price:([^}]+)\}/g, (_, n) => { const p = priceOf(n); return p ? `${rub(p.price as number)} ${p.unit}` : 'по звонку'; })
  .replace(/\{kg:([^}]+)\}/g, (_, n) => { const p = priceOf(n); return p ? `${rub(perKg(p))} ₽/кг` : 'по звонку'; })
  .replace(/\{mul:([^}:]+):([\d.]+)\}/g, (_, n, k) => { const p = priceOf(n); return p ? `${rub(Math.round(perKg(p) * Number(k)))} ₽` : 'сумму назовём по звонку'; });

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
// HTML со ссылками — для страницы
export const rich = (s: string) => esc(tokens(s))
  .replaceAll('{phone}', `<a class="nowrap" href="${site.phone.href}" data-goal="phone">${site.phone.text}</a>`)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
// Простой текст — для разметки schema.org и подписей
export const plain = (s: string) => tokens(s).replaceAll('{phone}', site.phone.text).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
