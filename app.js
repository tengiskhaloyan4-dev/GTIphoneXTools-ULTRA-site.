const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const api = async (url, body) => {
  const r = await fetch('/api/' + url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw Object.assign(new Error(d.error), { status: r.status });
  return d;
};
const card = (t, p, c = '') => `<div class="card ${c}"><h3>${t}</h3><p>${p}</p></div>`;
const features = `<div class="grid">${[
  ['Клавиатура GTKeyboard', 'Команды из приложения под рукой прямо на клавиатуре.'],
  ['Уровни администрации', 'Пять уровней, от первого до пятого.'],
  ['Наказания', 'Отдельная вкладка для команд наказаний.'],
  ['Конструктор кнопок', 'Свои названия, значки, цвета и порядок кнопок.'],
  ['Трекер репортов', 'В разработке.'],
  ['Помощник GTI Assistant', 'Обучение по разделам. Озвучка в разработке.'],
].map((f) => card(...f)).join('')}</div>`;
const field = (name, label, type = 'text') => `<input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" required>`;
const form = (id, title, inner, button) => `<form class="card" data-api="${id}"><h3>${title}</h3>${inner}<button class="btn">${button}</button></form>`;

const pages = {
  home: () => `<h1>GTIphoneXTools ULTRA</h1><p>Инструменты администратора на iPhone: команды, наказания и своя клавиатура.</p><a class="btn" href="#download">Скачать приложение</a>${features}`,
  features: () => `<h2>Возможности</h2>${features}`,
  download: async () => {
    const { ipa } = await api('config');
    return `<h2>Скачать IPA</h2>` + (ipa
      ? `<p>Перед установкой на iPhone файл нужно подписать.</p><a class="btn" href="${esc(ipa)}">Скачать IPA</a>`
      : `<p>Файл пока не опубликован. Следите за новостями.</p>`);
  },
  news: async () => {
    const n = await api('news');
    return `<h2>Новости и обновления</h2>` + (n.length
      ? `<div class="grid">${n.map((x) => card(esc(x.title), esc(x.body) + `<br><small>${new Date(x.created).toLocaleDateString('ru')}</small>`)).join('')}</div>`
      : '<p>Новостей пока нет.</p>');
  },
  vip: async () => {
    const u = await api('me').catch(() => null);
    return `<h2>VIP</h2>` + card(u?.vip ? 'VIP активен' : 'VIP не активен',
      u?.vip ? 'Ваш аккаунт имеет VIP-статус.' : 'Статус выдаёт владелец проекта.', 'gold');
  },
  account: async () => {
    let u;
    try { u = await api('me'); } catch (e) {
      if (e.status !== 401) throw e;
      const inner = field('login', 'Логин') + field('password', 'Пароль (от 8 символов)', 'password');
      return `<h2>Вход и регистрация</h2><div class="grid">${form('login', 'Войти', inner, 'Войти')}${form('register', 'Создать аккаунт', inner, 'Зарегистрироваться')}</div>`;
    }
    return `<h2>Личный кабинет</h2><div class="grid">${card('Профиль', `${esc(u.name)}<br>Логин: ${esc(u.login)}<br>С нами с ${new Date(u.created).toLocaleDateString('ru')}`, u.vip ? 'gold' : '')}
      ${form('profile', 'Настройки профиля', field('name', 'Новое имя'), 'Сохранить имя')}
      ${form('password', 'Смена пароля', field('old', 'Старый пароль', 'password') + field('password', 'Новый пароль', 'password'), 'Сменить пароль')}</div>
      <button class="btn" id="out">Выйти</button>`;
  },
};

let turn = 0;
async function render(note = '') {
  const id = ++turn, page = pages[location.hash.slice(1)] || pages.home;
  const html = await Promise.resolve(page()).catch((e) => `<p>${esc(e.message)}</p>`);
  if (id === turn) $('#app').innerHTML = html + `<p id="msg" role="status">${note}</p>`;
}
addEventListener('hashchange', () => render());
addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api(e.target.dataset.api, Object.fromEntries(new FormData(e.target)));
    render('Готово');
  } catch (err) { $('#msg').textContent = err.message; }
});
addEventListener('click', async (e) => { if (e.target.id === 'out') { await api('logout', {}); render(); } });

const c = $('#fx'), x = c.getContext('2d');
const dots = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random() + 0.3]);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
(function draw() {
  c.width = innerWidth; c.height = innerHeight;
  x.fillStyle = '#1e90ff';
  for (const d of dots) {
    if (!still) d[1] = (d[1] - d[2] / 4000 + 1) % 1;
    x.globalAlpha = d[2] / 2; x.fillRect(d[0] * c.width, d[1] * c.height, 2, 2);
  }
  if (!still) requestAnimationFrame(draw);
})();
render();
