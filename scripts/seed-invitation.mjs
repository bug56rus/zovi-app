/**
 * Создаёт событие из docs/invitations/<name>.json через API и печатает ссылки.
 * Запуск: node scripts/seed-invitation.mjs victoria-vladimir
 * Обложка берётся с диска, чтобы не выдумывать имя файла.
 */
import fs from 'node:fs';
import path from 'node:path';

const name = process.argv[2] || 'victoria-vladimir';
const file = path.join('docs', 'invitations', `${name}.json`);
if (!fs.existsSync(file)) { console.error('нет файла:', file); process.exit(1); }
const seed = JSON.parse(fs.readFileSync(file, 'utf8'));

const API = process.env.API_URL || 'http://localhost:3000';
const WEB = process.env.WEB_URL || 'http://localhost:3001';

function pickCover() {
  const dirs = ['Wedding', 'romantic', 'party'];
  for (const dir of dirs) {
    const full = path.join('apps', 'web', 'public', 'covers', dir);
    if (!fs.existsSync(full)) continue;
    const image = fs.readdirSync(full).find((f) => /\.(jpe?g|png|webp)$/i.test(f));
    if (image) return `/covers/${dir}/${image}`;
  }
  return '/covers/party/Party-001.jpg';
}

async function call(method, route, token, body) {
  const res = await fetch(`${API}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-admin-token': token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`${method} ${route} → ${res.status}`);
    console.error(text.slice(0, 400));
    process.exit(1);
  }
  return text ? JSON.parse(text) : {};
}

const coverImage = pickCover();
const created = await call('POST', '/events', null, { ...seed.event, coverImage });
const eventId = created?.event?.id;
const adminToken = created?.adminToken;
if (!eventId || !adminToken) {
  console.error('API не вернул id или adminToken:', JSON.stringify(created).slice(0, 300));
  process.exit(1);
}

await call('PATCH', `/events/${eventId}`, adminToken, { content: seed.content });
await call('POST', `/events/${eventId}/invites`, adminToken, { count: seed.invites || 5 });
const full = await call('GET', `/events/${eventId}`, adminToken);

console.log('');
console.log('Событие:  ', full.event.title);
console.log('Обложка:  ', coverImage);
console.log('Палитра:  ', full.event.templateId);
console.log('');
console.log('Панель:   ', `${WEB}/admin/${eventId}`);
console.log('Наполнение с ключом (открыть один раз):');
console.log(`${WEB}/admin/${eventId}/content?token=${adminToken}`);
console.log('');
console.log('Ссылки гостям:');
for (const invite of full.invites || []) {
  console.log('  ' + `${WEB}/i/${invite.inviteToken}`);
}
console.log('');
console.log('Блоков включено:', (full.event.content?.blocks || []).filter((b) => b.enabled).length);
console.log('Пунктов программы:', (full.event.content?.timing || []).length);
