const $ = (selector) => document.querySelector(selector);
const modal = $('#authModal');
let authMode = 'login';
let toastTimer;

function showToast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 3000);
}
function setMode(mode) {
  authMode = mode;
  const registering = mode === 'register';
  $('#modalTitle').textContent = registering ? 'СОЗДАЙ АККАУНТ.' : 'С ВОЗВРАЩЕНИЕМ.';
  $('#modalSub').textContent = registering ? 'Зарегистрируйтесь, чтобы пользоваться платформой.' : 'Войдите в свой аккаунт, чтобы продолжить.';
  $('#authSubmit').innerHTML = registering ? 'Создать аккаунт <span>↗</span>' : 'Войти <span>↗</span>';
  $('#authPassword').autocomplete = registering ? 'new-password' : 'current-password';
  $('#authName').hidden = !registering;
  $('.name-label').hidden = !registering;
  $('#authName').required = registering;
  $('#authSwitch').innerHTML = registering
    ? 'Уже есть аккаунт? <button type="button" id="switchMode">Войти</button>'
    : 'Нет аккаунта? <button type="button" id="switchMode">Зарегистрироваться</button>';
  $('#switchMode').addEventListener('click', () => setMode(registering ? 'login' : 'register'));
  $('#formMessage').textContent = '';
}
function openAuth(mode) {
  setMode(mode);
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#authLogin').focus(), 30);
}
function closeAuth() {
  modal.hidden = true;
  document.body.style.overflow = '';
}
$('#loginOpen').addEventListener('click', () => openAuth('login'));
$('#registerOpen').addEventListener('click', () => openAuth('register'));
$('#heroRegister').addEventListener('click', () => openAuth('register'));
$('#ctaRegister').addEventListener('click', () => openAuth('register'));
$('#modalClose').addEventListener('click', closeAuth);
modal.addEventListener('click', (event) => { if (event.target === modal) closeAuth(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !modal.hidden) closeAuth(); });
$('#menuToggle').addEventListener('click', () => $('#nav').classList.toggle('open'));
$('#nav').querySelectorAll('a').forEach((a) => a.addEventListener('click', () => $('#nav').classList.remove('open')));
$('#year').textContent = new Date().getFullYear();

$('#authForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = $('#formMessage');
  const submit = $('#authSubmit');
  message.textContent = '';
  submit.disabled = true;
  submit.textContent = 'Подождите…';
  const payload = {
    login: $('#authLogin').value.trim(),
    password: $('#authPassword').value,
    name: $('#authName').value.trim()
  };
  try {
    const response = await fetch(authMode === 'register' ? '/api/register' : '/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Не удалось выполнить запрос');
    closeAuth();
    $('#authForm').reset();
    showToast(authMode === 'register' ? 'Аккаунт успешно создан!' : 'Вы вошли в аккаунт!');
    updateAccount(data);
  } catch (error) {
    message.textContent = error.message || 'Ошибка соединения. Попробуйте ещё раз.';
  } finally {
    submit.disabled = false;
    submit.innerHTML = authMode === 'register' ? 'Создать аккаунт <span>↗</span>' : 'Войти <span>↗</span>';
  }
});

function updateAccount(user) {
  if (!user) return;
  const loginButton = $('#loginOpen');
  loginButton.textContent = user.name || user.login || 'Аккаунт';
  loginButton.onclick = () => showToast('Вы вошли как ' + (user.name || user.login));
  $('#registerOpen').textContent = user.vip ? '♛ VIP' : 'Профиль';
  $('#registerOpen').onclick = () => showToast(user.vip ? 'Ваш VIP-статус активен.' : 'Профиль: ' + (user.name || user.login));
}
async function loadAccount() {
  try {
    const response = await fetch('/api/me');
    if (response.ok) updateAccount(await response.json());
  } catch (_) {}
}
async function loadNews() {
  const list = $('#newsList');
  try {
    const response = await fetch('/api/news');
    if (!response.ok) {
      if (response.status === 503) return;
      throw new Error('news');
    }
    const items = await response.json();
    if (!items.length) return;
    list.replaceChildren();
    for (const item of items) {
      const article = document.createElement('article');
      article.className = 'news-item';
      const icon = document.createElement('span');
      icon.className = 'news-icon';
      icon.textContent = '✦';
      const body = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = item.title;
      const paragraph = document.createElement('p');
      paragraph.textContent = item.body;
      body.append(title, paragraph);
      const date = document.createElement('span');
      date.className = 'news-date';
      const parsed = new Date(item.created);
      date.textContent = Number.isNaN(parsed.getTime()) ? 'GTI ULTRA' : parsed.toLocaleDateString('ru-RU');
      article.append(icon, body, date);
      list.append(article);
    }
  } catch (_) {
    // Keep the designed empty state if news is temporarily unavailable.
  }
}
loadAccount();
loadNews();