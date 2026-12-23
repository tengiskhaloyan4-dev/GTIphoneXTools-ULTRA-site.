const $ = (selector) => document.querySelector(selector);

const menuToggle = $('#menuToggle');
const nav = $('#nav');
if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => nav.classList.toggle('open'));
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => nav.classList.remove('open'));
  });
}

const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

async function loadNews() {
  const list = $('#newsList');
  if (!list) return;
  try {
    const response = await fetch('/api/news');
    if (!response.ok) return;
    const items = await response.json();
    if (!Array.isArray(items) || !items.length) return;
    list.replaceChildren();
    for (const item of items) {
      const article = document.createElement('article');
      article.className = 'news-item';
      const icon = document.createElement('span');
      icon.className = 'news-icon';
      icon.textContent = '✦';
      const body = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = item.title || 'Обновление';
      const paragraph = document.createElement('p');
      paragraph.textContent = item.body || '';
      body.append(title, paragraph);
      const date = document.createElement('span');
      date.className = 'news-date';
      const parsed = new Date(item.created);
      date.textContent = Number.isNaN(parsed.getTime()) ? 'GTI ULTRA' : parsed.toLocaleDateString('ru-RU');
      article.append(icon, body, date);
      list.append(article);
    }
  } catch (_) {
    // Keep the static news placeholder when the API is unavailable.
  }
}

loadNews();
