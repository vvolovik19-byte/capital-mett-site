// Страницы сырья: «Приём меди», «Приём кабеля», «Лом и отходы свинца (аккумуляторы)», «Приём макулатуры».
// Тексты — в materials.json, шаблон — src/pages/[material].astro. В меню они висят под «Ценами».
// Страница с полем draft собирается только в превью и не попадает в меню, подвал и карту сайта.
import raw from './materials.json';
import type { Price } from './prices';

export type Material = (typeof raw)[number] & { draft?: string; match: { re?: string; category?: string } };

const isPreview = Boolean(import.meta.env.PUBLIC_PREVIEW);
export const allMaterials = raw as Material[];
export const materials = allMaterials.filter((m) => isPreview || !m.draft);
export const publishedMaterials = allMaterials.filter((m) => !m.draft);

export const matches = (m: Material, p: Price) =>
  (m.match.category ? p.category === m.match.category : true) && (m.match.re ? new RegExp(m.match.re, 'i').test(p.name) : true);

// Позиция прайса → страница сырья (для ссылок из прайса на главной и на /tseny).
// Свинец проверяется раньше кабеля (из-за позиции «Свинец кабель чистый»), кабель — раньше меди.
const order = ['lom-svintsa', 'priem-kabelya', 'priem-medi', 'priem-makulatury'];
const linkable = publishedMaterials.slice().sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
export const materialHref = (p: Price) => {
  const m = linkable.find((x) => matches(x, p));
  return m ? `/${m.slug}` : null;
};
