const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const dist = path.resolve(__dirname, '../../dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

class Element {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.style = {};
    this.hidden = false;
    this.textContent = '';
    this.offsetWidth = 160;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name] ?? null; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  dispatch(name, event = {}) { this.listeners[name]?.(event); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  insertRow() { const row = new Element('tr'); this.append(row); return row; }
  insertCell() { const cell = new Element('td'); this.append(cell); return cell; }
  closest(selector) { return selector === '[data-calendar-date]' && this.dataset.calendarDate ? this : null; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 400, height: 30, bottom: 30 }; }
  querySelectorAll(selector) {
    if (selector !== '[data-calendar-date]') return [];
    return this.children.flatMap(row => row.children.flatMap(cell => cell.children))
      .filter(child => child.dataset.calendarDate);
  }
}

function fixtureEvents() {
  return [...html.matchAll(/<li class="event"([^>]*)>([\s\S]*?)<\/li>/g)].map(([, attrs, body]) => {
    const item = new Element('li');
    const start = body.match(/<time\b[^>]*datetime="([^"]+)"/)?.[1];
    assert.ok(start, 'every calendar item needs a start date');
    const time = new Element('time');
    time.dateTime = start;
    time.setAttribute('aria-label', body.match(/<time\b[^>]*aria-label="([^"]+)"/)?.[1] || start);
    const title = body.match(/<h3>([\s\S]*?)<\/h3>/)?.[1].replace(/<[^>]+>/g, '') || '';
    const summary = body.match(/<p>([\s\S]*?)<\/p>/)?.[1].replace(/<[^>]+>/g, '') || '';
    const kind = body.match(/<span class="event-kind">([^<]+)<\/span>/)?.[1] || '';
    const main = new Element();
    main.querySelector = selector => ({ 'h3': { textContent: title }, 'p': { textContent: summary } })[selector] || null;
    item.dataset.eventEnd = attrs.match(/data-event-end="([^"]+)"/)?.[1] || '';
    item.dataset.datePrecision = attrs.match(/data-date-precision="([^"]+)"/)?.[1] || '';
    item.querySelector = selector => ({ time, '.event-main': main, '.event-kind': { textContent: kind } })[selector] || null;
    return { item, title, start };
  });
}

function calendarFixture() {
  const entries = fixtureEvents();
  const days = new Element('tbody');
  const title = new Element('h3');
  const monthPanel = new Element();
  const eventList = new Element('details');
  eventList.querySelectorAll = () => entries.map(entry => entry.item);
  const empty = new Element('p');
  empty.textContent = 'В этом месяце в календаре пока нет событий.';
  const status = new Element('p');
  const count = new Element('span');
  const plan = new Element('details');
  plan.dataset.calendarPlan = '2027';
  const seasons = ['2026', '2027'].map(year => {
    const button = new Element('button'); button.dataset.season = year; return button;
  });
  const steps = ['-1', '1'].map(step => {
    const button = new Element('button'); button.dataset.monthStep = step; return button;
  });
  const controls = new Element();
  const calendar = new Element();
  const single = { '#calendar-month': monthPanel, '#calendar-month-title': title,
    '[data-calendar-days]': days, '#calendar-events': eventList, '[data-calendar-empty]': empty,
    '[data-calendar-status]': status, '[data-calendar-count]': count, '[data-calendar-plan]': plan,
    '[data-season-controls]': controls };
  calendar.querySelector = selector => single[selector] || null;
  calendar.querySelectorAll = selector => ({ '[data-season]': seasons, '[data-month-step]': steps })[selector] || [];
  const document = {
    querySelector: selector => selector === '#calendar' ? calendar : null,
    createElement: tag => new Element(tag),
    addEventListener() {}
  };
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : ['2026-12-01T12:00:00Z'])); }
  }
  const context = { document, Date: FixedDate, Intl,
    markSelected: (buttons, selected) => buttons.forEach(button => button.setAttribute('aria-pressed', button === selected)) };
  const source = fs.readFileSync(path.join(dist, 'site.js'), 'utf8');
  const start = source.indexOf('function initCalendar() {');
  const end = source.indexOf('\ninitCalendar();', start);
  assert.ok(start >= 0 && end > start, 'calendar entry point exists');
  vm.runInNewContext(source.slice(start, end) + '\ninitCalendar();', context);
  const day = number => days.children.flatMap(row => row.children.flatMap(cell => cell.children))
    .find(child => child.textContent === String(number));
  return { entries, days, day, title, steps, seasons, eventList, monthPanel };
}

test('calendar separates dated events from season plans', () => {
  const c = calendarFixture();
  assert.equal(c.title.textContent, 'Март 2027');
  c.steps[1].dispatch('click');
  c.steps[1].dispatch('click');
  assert.equal(c.title.textContent, 'Май 2027');
  assert.equal(c.day(1).tagName, 'SPAN');
  assert.equal(c.day(20).tagName, 'BUTTON');
  assert.equal(c.day(21).tagName, 'BUTTON');
  assert.equal(c.day(22).tagName, 'SPAN');
  assert.equal(c.day(29).tagName, 'SPAN');
  const insurance = c.entries.find(entry => entry.title === 'Страхование спортсменов');
  const camp = c.entries.find(entry => entry.title === 'Учебно-тренировочные сборы сборной Москвы');
  assert.equal(insurance.item.hidden, false);
  assert.equal(camp.item.hidden, false);
  c.days.dispatch('click', { target: c.day(20) });
  assert.equal(insurance.item.hidden, true);
  assert.equal(camp.item.hidden, true);
  assert.equal(c.entries.find(entry => entry.title.includes('Моя Волна')).item.hidden, false);
  assert.equal(c.eventList.open, true);
  c.days.dispatch('click', { target: c.day(20) });
  assert.equal(insurance.item.hidden, false);
  c.steps[1].dispatch('click');
  assert.equal(c.title.textContent, 'Июнь 2027');
  assert.equal(c.day(26).tagName, 'BUTTON');
  assert.equal(c.day(27).tagName, 'BUTTON');
  c.seasons[0].dispatch('click');
  assert.match(c.title.textContent, /2026$/);
});

async function renderTeam(member) {
  const grid = new Element();
  grid.innerHTML = '';
  const filters = new Element();
  const count = new Element();
  const document = { querySelector: selector => ({ '[data-team-grid]': grid, '[data-team-filters]': filters,
    '[data-team-count]': count })[selector] || null };
  const data = { members: [member], filters: [{ id: 'all', label: 'Все' }] };
  const fetch = async () => ({ ok: true, json: async () => data });
  vm.runInNewContext(fs.readFileSync(path.join(dist, 'team.js'), 'utf8'), { document, fetch });
  await new Promise(resolve => setImmediate(resolve));
  return grid.innerHTML;
}

test('minor photo is displayed only with explicit consent', async () => {
  const minor = { id: 'example', name: 'Пример Спортсмен', initials: 'ПС', kind: 'athlete',
    composition: 'youth', photo: 'assets/team/example.webp', minor: true };
  assert.doesNotMatch(await renderTeam(minor), /example\.webp/);
  assert.match(await renderTeam({ ...minor, photo_consent: true }), /example\.webp/);
  assert.match(await renderTeam({ ...minor, minor: false }), /example\.webp/);
});


test('footer exposes the official MAX channel but no private Telegram invitations', () => {
  const footer = html.match(/<footer\b[^>]*id="contacts"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer, 'contacts footer exists');
  assert.equal((footer.match(/href="https:\/\/max\.ru\/channel_moscow_fvls"/g) || []).length, 1);
  assert.ok(footer.includes('Официальный канал ФВЛС Москвы в MAX'));
  assert.doesNotMatch(footer, /(?:https?:\/\/)?t\.me\/(?:\+|joinchat\/)/i);
});
