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
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const response = await fetch('/api/news', { signal: controller.signal });
    clearTimeout(timeout);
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

// Load optional news after the first screen has rendered; it must never delay the page.
const startNewsLoad = () => { void loadNews(); };
if ('requestIdleCallback' in window) requestIdleCallback(startNewsLoad, { timeout: 2500 });
else window.setTimeout(startNewsLoad, 900);


// Seasonal New Year decorations expire automatically at 10:00 Europe/Berlin on 1 January 2027.
(() => {
  const holidayEndsAt = new Date('2027-01-01T10:00:00+01:00').getTime();
  if (Date.now() >= holidayEndsAt) return;
  document.body.classList.add('holiday-mode');
  const lights = document.querySelector('.holiday-lights');
  const snow = document.getElementById('holidaySnow');
  if (lights) {
    for (let i = 0; i < 22; i += 1) {
      const bulb = document.createElement('i');
      bulb.style.animationDelay = (i % 7) * -0.23 + 's';
      lights.append(bulb);
    }
  }
  if (snow) {
    const symbols = ['❄', '❅', '❆', '·'];
    for (let i = 0; i < 20; i += 1) {
      const flake = document.createElement('span');
      flake.className = 'holiday-flake';
      flake.textContent = symbols[i % symbols.length];
      flake.style.setProperty('--x', (i * 37 % 100) + '%');
      flake.style.setProperty('--s', (8 + (i * 7 % 13)) + 'px');
      flake.style.setProperty('--o', (0.35 + (i % 6) * 0.1).toFixed(2));
      flake.style.setProperty('--d', (10 + (i * 5 % 15)) + 's');
      flake.style.setProperty('--delay', (-1 * (i * 0.73 % 24)) + 's');
      flake.style.setProperty('--drift', ((i % 2 ? 1 : -1) * (12 + i % 45)) + 'px');
      snow.append(flake);
    }
  }
})();
