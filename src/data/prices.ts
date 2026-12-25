// Цены приходят из Excel-файла (5 столбцов: Категория, Позиция, Цена, Единица, На главной).
// Пока файл не подключён, те же строки лежат в prices.json.
import raw from './prices.json';
import calc from './calculator.json';

export type Price = { category: string; name: string; price: number | string; unit: string; featured: boolean };

export const prices: Price[] = (raw.rows as (string | number)[][]).map(([category, name, price, unit, featured]) => ({
  category: String(category), name: String(name), price, unit: String(unit),
  featured: String(featured).trim().toLowerCase() === 'да',
}));

// Табло на первом экране: список из calculator.json → board (по порядку). Позиция без цены-числа пропускается.
// Если список пуст — как раньше, по столбцу «На главной» в Excel.
const boardNames = (calc as { board?: string[] }).board ?? [];
export const featured = boardNames.length
  ? boardNames.map((n) => prices.find((p) => p.name === n)).filter((p): p is Price => !!p && typeof p.price === 'number')
  : prices.filter((p) => p.featured && typeof p.price === 'number');
export const calculable = prices.filter((p) => typeof p.price === 'number');
export const categories = [...new Set(calculable.map((p) => p.category))];

export const shortName = (name: string) => (calc.shortNames as Record<string, string>)[name] ?? name;
export const categoryName = (c: string) => (calc.categoryNames as Record<string, string>)[c] ?? c;

export const rub = (n: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(n);
// Цена в пересчёте на килограмм (в Excel чёрный лом и макулатура — за тонну)
export const perKg = (p: Price) => (p.unit === '₽/т' ? (p.price as number) / 1000 : (p.price as number));
// Мелкая подпись «₽/кг» под ценой за тонну — только у макулатуры. Чёрный лом показываем в тоннах (решение VV, 25.12.2026).
export const FERROUS = 'Чёрный металлолом';
export const kgHint = (p: Price) => (p.unit === '₽/т' && p.category !== FERROUS ? `${rub(perKg(p))} ₽/кг` : '');
export const updatedText = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  .format(new Date(raw.updated + 'T12:00:00')).replace(' г.', '');
export const updatedISO = raw.updated;
