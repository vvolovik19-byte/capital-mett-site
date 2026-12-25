// Страницы сырья: «Приём меди», «Приём чёрного металла», «Приём кабеля» и другие.
// Тексты — в materials.json, шаблон — src/pages/[material].astro. В меню они стоят в пункте «Что принимаем».
// Поля для меню, подвала и плиток: group — раздел (см. groupTitles), short — короткая подпись («Медь»).
// Страница с полем draft собирается только в превью и не попадает в меню, подвал и карту сайта.
import raw from './materials.json';
import { FERROUS, perKg, prices, rub, type Price } from './prices';

export type Material = (typeof raw)[number] & { draft?: string; match: { re?: string; category?: string } };

const isPreview = Boolean(import.meta.env.PUBLIC_PREVIEW);
export const allMaterials = raw as Material[];
export const materials = allMaterials.filter((m) => isPreview || !m.draft);
export const publishedMaterials = allMaterials.filter((m) => !m.draft);

export const matches = (m: Material, p: Price) =>
  (m.match.category ? p.category === m.match.category : true) && (m.match.re ? new RegExp(m.match.re, 'i').test(p.name) : true);

// Позиция прайса → страница сырья (для ссылок из прайса на главной и на /tseny). Побеждает первая подходящая страница.
// Свинец проверяется раньше кабеля (из-за позиции «Свинец кабель чистый»), кабель — раньше меди и алюминия,
// медь — раньше латуни («Медь и латунь партиями…»), чугун — раньше чермета.
// Новую страницу обязательно вписать сюда: без этого сборка остановится с ошибкой.
const order = ['lom-svintsa', 'priem-kabelya', 'priem-medi', 'priem-latuni', 'priem-alyuminiya', 'priem-nerzhaveyki', 'priem-chuguna', 'priem-chermeta', 'priem-makulatury'];
const unordered = allMaterials.filter((m) => !order.includes(m.slug)).map((m) => m.slug);
if (unordered.length) throw new Error(`Добавьте в список order (src/data/materials.ts): ${unordered.join(', ')}`);
const linkable = publishedMaterials.slice().sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
const pageOf = (p: Price) => linkable.find((x) => matches(x, p));
export const materialHref = (p: Price) => {
  const m = pageOf(p);
  return m ? `/${m.slug}` : null;
};

// ===== Пункт «Что принимаем»: меню, подвал, плитки на главной и внизу страниц сырья =====
export const ACCEPT_TITLE = 'Что принимаем';
export const ACCEPT_HREF = '/#chto-prinimaem';

// Цена на плитке: разброс цен позиций этой страницы, например «80–175 ₽/кг». Чёрный лом — в ₽/т. Цен числом нет — «договорная».
const range = (rows: Price[]) => {
  const nums = rows.filter((p) => typeof p.price === 'number');
  if (!nums.length) return 'договорная';
  const tonnes = nums.every((p) => p.category === FERROUS);
  const n = nums.map((p) => perKg(p) * (tonnes ? 1000 : 1));
  const [min, max] = [rub(Math.min(...n)), rub(Math.max(...n))];
  return `${min === max ? min : `${min}–${max}`} ${tonnes ? '₽/т' : '₽/кг'}`;
};

export type Tile = { slug: string; group: string; href: string; text: string; price: string };
const groupTitles = [['chernyj', 'Чёрный лом'], ['tsvetnoj', 'Цветной лом'], ['vtorsyryo', 'Вторсырьё']];
export const tiles: Tile[] = [
  ...publishedMaterials.map((m) => ({ slug: m.slug, group: m.group, href: `/${m.slug}`, text: m.short, price: range(prices.filter((p) => pageOf(p) === m)) })),
  // У пластика своей страницы нет — ведёт в раздел прайса
  { slug: 'plastik', group: 'vtorsyryo', href: '/tseny#plastik', text: 'Пластик', price: range(prices.filter((p) => p.category === 'Пластик')) },
];
export const acceptGroups = groupTitles.map(([id, title]) => ({ id, title, items: tiles.filter((t) => t.group === id) })).filter((g) => g.items.length);

// «Сдаёте что-то ещё?»: три соседа по группе — следующие по кругу, чтобы ссылки делились между страницами поровну.
// Если в группе соседей меньше трёх, добираем самыми частыми металлами.
const popular = ['priem-medi', 'priem-alyuminiya', 'priem-chermeta'];
export const neighbours = (m: Material): Tile[] => {
  const group = tiles.filter((t) => t.group === m.group);
  const i = group.findIndex((t) => t.slug === m.slug);
  const near = [...group.slice(i + 1), ...group.slice(0, Math.max(i, 0))].filter((t) => t.slug !== m.slug);
  const rest = popular.map((s) => tiles.find((t) => t.slug === s)).filter((t): t is Tile => !!t && t.slug !== m.slug && !near.includes(t));
  return [...near, ...rest].slice(0, 3);
};
