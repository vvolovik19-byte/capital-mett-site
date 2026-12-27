// Закрытая служебная страница: шифрует готовый HTML паролем и кладёт его в svodka/index.html.
// Запуск: SVODKA_PASSWORD=… node scripts/svodka/zashifrovat.mjs страница.html
// Сам пароль и открытый текст в репозиторий не попадают.
import { readFileSync, writeFileSync } from 'node:fs';
import { createCipheriv, createHash, pbkdf2Sync, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
const pass = (process.env.SVODKA_PASSWORD || '').toLowerCase().replace(/[^a-z0-9]/g, '');
if (pass.length < 16) throw new Error('Нет пароля или он короче 16 знаков');
const salt = createHash('sha256').update('capital-mett svodka').digest().subarray(0, 16); // постоянная: запомненный вход живёт после обновления
const key = pbkdf2Sync(pass, salt, 60000, 32, 'sha256'), iv = randomBytes(12);
const c = createCipheriv('aes-256-gcm', key, iv);
const box = Buffer.concat([salt, iv, c.update(gzipSync(readFileSync(process.argv[2]), { level: 9 })), c.final(), c.getAuthTag()]);
const t = readFileSync(new URL('vhod.html', import.meta.url), 'utf8');
if (t.split('__DATA__').length !== 2) throw new Error('Шаблон входа испорчен');
writeFileSync(new URL('../../svodka/index.html', import.meta.url), t.replace('__DATA__', () => box.toString('base64')));
console.log('svodka/index.html готов,', box.length, 'байт');
