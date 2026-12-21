(() => {
  const resultsNode = document.querySelector('#spectator-results');
  const apiBase = location.hostname === '127.0.0.1' || location.hostname === 'localhost'
    ? 'http://127.0.0.1:8001'
    : 'https://event.mywavewake.ru';

  const looksLikeM02 = (event) => {
    const slug = String(event.slug || '').toLowerCase();
    const title = String(event.title || '').toLowerCase();
    const blob = `${slug} ${title}`;
    if (blob.includes('электротяг')) return false;
    return slug.includes('m02') || title.includes('m02');
  };

  const renderPublished = (entries) => {
    if (!resultsNode) return;
    const published = entries.filter((entry) => entry.official || entry.status === 'published');
    if (!published.length) {
      resultsNode.textContent = 'появятся после публикации';
      return;
    }
    const lines = published.slice(0, 12).map((entry) => {
      const place = entry.place ? `${entry.place}. ` : '';
      const name = entry.display_name || 'участник';
      const score = entry.score == null ? '' : ` · ${entry.score}`;
      return `${place}${name}${score}`;
    });
    resultsNode.textContent = lines.join('; ');
  };

  const loadPublishedResults = async () => {
    if (!resultsNode) return;
    try {
      const listRes = await fetch(`${apiBase}/api/v1/events`, { credentials: 'omit' });
      if (!listRes.ok) return;
      const payload = await listRes.json();
      const match = (payload.items || []).find(looksLikeM02);
      if (!match) return;
      const boardRes = await fetch(`${apiBase}/api/v1/events/${match.id}/scoreboard`, { credentials: 'omit' });
      if (!boardRes.ok) return;
      const board = await boardRes.json();
      renderPublished(board.entries || []);
    } catch {
      // CORS, сеть или пустой стенд: оставляем честный текст «появятся после публикации».
    }
  };

  loadPublishedResults();

  const STORAGE_KEY = 'fvls-spectator-subs-m02-v1';
  const form = document.querySelector('#spectator-sub-form');
  const list = document.querySelector('#spectator-sub-list');
  const message = document.querySelector('#spectator-sub-msg');
  if (!form || !list || !message) return;

  const readSubs = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  };

  const writeSubs = (items) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  };

  const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

  const render = () => {
    const items = readSubs();
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('li');
      empty.textContent = 'На этом устройстве тестовых подписок пока нет.';
      list.append(empty);
      return;
    }
    for (const item of items) {
      const row = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = `${item.email} · ${item.disciplineLabel}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button';
      button.textContent = 'Отписаться';
      button.addEventListener('click', () => {
        writeSubs(readSubs().filter((entry) => !(entry.email === item.email && entry.discipline === item.discipline)));
        message.textContent = 'Подписка снята на этом устройстве. Письма не отправлялись.';
        render();
      });
      row.append(text, button);
      list.append(row);
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = normalizeEmail(form.email.value);
    const discipline = form.discipline.value;
    const disciplineLabel = form.discipline.selectedOptions[0]?.textContent || discipline;
    if (!email || !email.includes('@')) {
      message.textContent = 'Укажите адрес почты для закрытой репетиции.';
      return;
    }
    const items = readSubs();
    const exists = items.some((item) => item.email === email && item.discipline === discipline);
    if (exists) {
      message.textContent = 'Такая подписка уже есть. Повтор не создал вторую запись.';
      render();
      return;
    }
    items.push({
      email,
      discipline,
      disciplineLabel,
      eventId: 'M02',
      createdAt: new Date().toISOString()
    });
    writeSubs(items);
    message.textContent = 'Тестовая подписка сохранена только в этом браузере. Рассылка не выполнялась.';
    form.reset();
    render();
  });

  render();
})();
