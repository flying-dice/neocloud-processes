import './uikit.js';

const get = (id) => document.getElementById(id);
const compact = matchMedia('(max-width: 699px)');
const wide = matchMedia('(min-width: 900px)');
const state = {
  session: null, reading: null, failure: '', selected: null, result: '',
  section: 'processes', screen: 'list', sidebar: false, busy: false,
};
let timer, activeRead, pendingRead, confirmation, ending;
const states = {
  R: 'Running', S: 'Sleeping', D: 'Waiting for I/O', Z: 'Zombie',
  T: 'Stopped', t: 'Tracing stop', X: 'Exited', I: 'Idle', W: 'Paging', P: 'Parked',
};
const unavailable = 'This machine did not report any';
const displayName = (row) => row.label || row.name;
const integer = new Intl.NumberFormat();
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const loadNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const nameOrder = new Intl.Collator(undefined, { sensitivity: 'base' });

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function setText(id, text) {
  if (get(id).textContent !== text) get(id).textContent = text;
}

function memory(kb) {
  if (!Number.isFinite(kb)) return unavailable;
  if (kb === 0) return '0 B';
  if (kb < 1024) return decimal.format(kb) + ' KB';
  if (kb < 1024 ** 2) return decimal.format(kb / 1024) + ' MB';
  return decimal.format(kb / 1024 ** 2) + ' GB';
}

function duration(seconds) {
  if (!Number.isFinite(seconds)) return unavailable;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days && days + 'd', hours && hours + 'h', minutes && minutes + 'm'].filter(Boolean).join(' ') || 'Under 1 minute';
}

class RequestFailure extends Error {
  constructor(response, data) {
    super(data.detail || data.error || ('The request returned HTTP ' + response.status + '.'));
    this.code = data.code || data.error;
    this.status = response.status;
  }
}

async function request(session, path, end = false) {
  const headers = { Authorization: 'Bearer ' + session.code };
  const options = { headers, signal: session.abort.signal, cache: 'no-store', redirect: 'error' };
  if (end) {
    options.method = 'POST';
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify({ confirm: true });
  }
  const response = await fetch('./api/' + path, options);
  const data = await response.json();
  if (!response.ok) throw new RequestFailure(response, data || {});
  return data;
}

function readingError(error) {
  return error instanceof RequestFailure ? error.message : 'Check the connection to this NeoCloud node and retry.';
}

function sessionFailure(error) {
  return error.status === 401 || error.code === 'access-not-configured';
}

function schedule() {
  clearTimeout(timer);
  const delay = Number(get('refresh-interval').value);
  if (state.session && !document.hidden && !ending && delay) timer = setTimeout(refresh, delay);
}

function refresh() {
  clearTimeout(timer);
  if (!state.session || document.hidden) return;
  if (activeRead || ending) {
    pendingRead = true;
    return;
  }
  activeRead = runReading(state.session);
}

async function runReading(session) {
  state.busy = true;
  render();
  try {
    const snapshot = await request(session, 'processes');
    if (session !== state.session || document.hidden) return;
    const machine = await request(session, 'machine');
    if (session !== state.session) return;
    if (!Array.isArray(snapshot?.processes) || !Number.isInteger(snapshot?.scope?.uid) ||
      typeof snapshot.scope.tree !== 'boolean' || typeof machine?.boot_id !== 'string' ||
      snapshot.boot_id !== machine.boot_id.slice(0, 8)) {
      throw new Error('Invalid reading');
    }
    state.reading = { snapshot, machine };
    state.failure = '';
    if (state.selected) {
      const current = currentProcess();
      if (current) state.selected = current;
    }
  } catch (error) {
    if (session !== state.session) return;
    if (sessionFailure(error)) {
      lock(readingError(error));
      return;
    }
    state.failure = readingError(error);
  } finally {
    activeRead = null;
    if (state.session) {
      state.busy = false;
      render();
      if (pendingRead) {
        pendingRead = false;
        refresh();
      } else {
        schedule();
      }
    }
  }
}

function lock(message = '') {
  clearTimeout(timer);
  state.session?.abort.abort();
  pendingRead = false;
  confirmation = null;
  if (get('confirmation').open) get('confirmation').close('cancel');
  Object.assign(state, { session: null, reading: null, failure: '', selected: null, result: '', busy: false, screen: 'list' });
  get('access-code').value = '';
  setText('unlock-error', message);
  render();
  get('access-code').focus();
}

function currentProcess() {
  return state.reading?.snapshot.processes.find(({ id }) => id === state.selected?.id);
}

function showSection(section) {
  state.section = section;
  state.screen = 'list';
  setSidebar(false, false);
  render();
  get('inventory-title').focus();
}

function setSidebar(open, moveFocus = true) {
  state.sidebar = open && !wide.matches;
  get('workspace').dataset.sidebar = state.sidebar ? 'open' : 'closed';
  get('sidebar-toggle').setAttribute('aria-expanded', String(state.sidebar));
  get('sidebar').inert = !wide.matches && !state.sidebar;
  document.querySelector('.columns').inert = state.sidebar;
  if (moveFocus) get(state.sidebar ? 'sidebar-close' : 'sidebar-toggle').focus();
}

function selectProcess(row) {
  if (state.selected?.id !== row.id) state.result = '';
  state.selected = row;
  state.screen = 'detail';
  render();
  get('inspector-title').focus();
}

function backToList() {
  state.screen = 'list';
  render();
  const row = rowElements.get(state.selected?.id);
  (row?.button.isConnected ? row.button : get('inventory-title')).focus();
}

function ordered(rows) {
  const order = {
    cpu: (a, b) => b.cpu_ticks - a.cpu_ticks,
    memory: (a, b) => b.rss_kb - a.rss_kb,
    pid: () => 0,
    name: (a, b) => nameOrder.compare(displayName(a), displayName(b)),
  }[get('sort').value];
  return rows.slice().sort((a, b) => order(a, b) || a.pid - b.pid);
}

function glyph(icon) {
  const frame = node('span', undefined, 'glyph');
  const image = node('ui-image-view');
  image.setAttribute('image', icon);
  image.setAttribute('aria-hidden', 'true');
  frame.append(image);
  return frame;
}

const rowElements = new Map();
function processRow(row) {
  let parts = rowElements.get(row.id);
  if (!parts) {
    const item = node('li');
    const button = node('button');
    const copy = node('span', undefined, 'row-copy');
    const name = node('strong');
    const meta = node('small');
    const cpu = node('span', undefined, 'row-cpu');
    const ram = node('span', undefined, 'row-memory');
    button.type = 'button';
    button.tabIndex = 0;
    button.dataset.testid = 'process-row';
    button.dataset.processId = row.id;
    copy.append(name, meta);
    button.append(glyph('stack'), copy, cpu, ram);
    item.append(button);
    parts = { item, button, name, meta, cpu, ram, row };
    button.addEventListener('click', () => selectProcess(parts.row));
  }
  parts.row = row;
  const uid = state.reading.snapshot.scope.uid;
  parts.name.textContent = displayName(row);
  parts.meta.textContent = 'PID ' + row.pid + ' · UID ' + uid;
  parts.cpu.textContent = integer.format(row.cpu_ticks);
  parts.ram.textContent = memory(row.rss_kb);
  parts.button.setAttribute('aria-label', displayName(row) + ', PID ' + row.pid + ', UID ' + uid +
    ', ' + parts.cpu.textContent + ' CPU ticks, ' + parts.ram.textContent + ' memory' + (row.managed ? ', Managed' : ''));
  parts.button.setAttribute('aria-current', String(state.selected?.id === row.id));
  return parts;
}

function renderProcesses() {
  const { processes } = state.reading.snapshot;
  const rows = ordered(processes);
  const query = get('search').value.trim().toLowerCase();
  const matches = rows.filter((row) => /^\d+$/.test(query) ? String(row.pid).startsWith(query) :
    (row.name.toLowerCase().includes(query) || displayName(row).toLowerCase().includes(query)));
  const selected = currentProcess();
  const visible = selected && !matches.includes(selected) ? [selected, ...matches] : matches;
  const list = get('process-list');
  const focused = document.activeElement.closest('[data-process-id]')?.dataset.processId;
  const next = new Map();
  visible.forEach((row, index) => {
    const parts = processRow(row);
    next.set(row.id, parts);
    const sibling = list.children[index];
    if (sibling !== parts.item) list.insertBefore(parts.item, sibling || null);
  });
  for (const [id, parts] of rowElements) {
    if (!next.has(id)) parts.item.remove();
  }
  rowElements.clear();
  for (const [id, parts] of next) rowElements.set(id, parts);
  if (focused && document.activeElement === document.body) (next.get(focused)?.button || get('search')).focus();
  get('empty').hidden = matches.length > 0;
  setText('empty', processes.length ? 'No Results for “' + get('search').value.trim() + '”' : 'No Processes');
  setText('caption', integer.format(processes.length) + (processes.length === 1 ? ' process' : ' processes'));
}

function facts(title, rows) {
  const group = node('section', undefined, 'fact-section');
  const dl = node('dl', undefined, 'group facts');
  for (const [label, value] of rows) {
    const dd = node('dd');
    dd.append(value);
    dl.append(node('dt', label), dd);
  }
  group.append(node('h3', title), dl);
  return group;
}

function linkedProcess(row) {
  const link = node('button', displayName(row) + ' · ' + row.pid, 'plain relation');
  link.type = 'button';
  link.dataset.testid = 'related-process';
  link.dataset.relatedId = row.id;
  link.addEventListener('click', () => {
    const current = state.reading.snapshot.processes.find(({ id }) => id === row.id);
    if (current) selectProcess(current);
  });
  return link;
}

function endingReason() {
  if (!state.selected) return 'Select a process.';
  if (state.failure) return 'Refresh the reading before ending a process.';
  if (!currentProcess()) return 'This process has quit or is no longer in the reading.';
  if (!state.selected.managed) return 'Ending is available only for processes the operator allowed this provider to manage.';
  if (ending) return 'Waiting for the host provider.';
  return '';
}

function renderInspector() {
  const row = state.selected;
  get('inspector-empty').hidden = !!row;
  get('process-detail').hidden = !row;
  if (!row) {
    get('process-facts').replaceChildren();
    return;
  }
  const current = currentProcess();
  const { processes, scope } = state.reading.snapshot;
  setText('process-name', displayName(row));
  setText('process-meta', 'PID ' + row.pid + ' · UID ' + scope.uid);
  const status = current ? states[row.state] || row.state : 'Has quit or left scope';
  setText('process-state', status);
  get('process-state').classList.toggle('running', current?.state === 'R');
  const reason = endingReason();
  for (const action of ['terminate', 'force-terminate']) get(action).disabled = !!reason;
  setText('ending-reason', reason || 'Terminate asks the process to quit. It may save its work or ignore the request. Force Terminate stops it immediately without saving.');
  setText('ending-result', state.result);
  get('ending-result').hidden = !state.result;
  const parent = current && processes.find((candidate) => candidate.pid === row.ppid && candidate.start_ticks <= row.start_ticks);
  const children = (current ? processes.filter((candidate) => candidate.ppid === row.pid && candidate.start_ticks >= row.start_ticks) : []).sort((a, b) => a.pid - b.pid);
  const identity = [
    ['User', 'UID ' + scope.uid], ['Parent', parent ? linkedProcess(parent) : row.ppid ? 'Unavailable in this scope' : 'None'],
    ['Identity', row.id], ['Process name', row.name], ['Start ticks', integer.format(row.start_ticks)],
  ];
  const focusedRelation = document.activeElement.dataset.relatedId;
  get('process-facts').replaceChildren(
    facts('Usage', [['CPU ticks', integer.format(row.cpu_ticks)], ['Resident memory', memory(row.rss_kb)], ['Threads', integer.format(row.threads)]]),
    facts('Process Identity', identity),
    facts('Children', children.length ? children.map((child) => ['PID ' + child.pid, linkedProcess(child)]) : [['In scope', 'None in this reading']]),
  );
  if (focusedRelation) {
    const links = [...get('process-facts').querySelectorAll('[data-related-id]')];
    (links.find(({ dataset }) => dataset.relatedId === focusedRelation) || get('inspector-title')).focus();
  }
}

function meter(ratio) {
  const bar = node('meter');
  bar.min = 0;
  bar.max = 1;
  bar.value = ratio;
  bar.setAttribute('aria-label', 'Memory used');
  return bar;
}

function machineTile(title, value, description, ratio) {
  const tile = node('section', undefined, 'group machine-tile');
  tile.append(node('h3', title), node('strong', value));
  if (ratio !== undefined) tile.append(meter(ratio));
  if (description) tile.append(node('p', description, 'muted'));
  return tile;
}

function renderMachine() {
  const { machine, snapshot } = state.reading;
  const used = machine.mem_total_kb - machine.mem_available_kb;
  const loads = machine.load;
  const memoryRows = [['Used', memory(used)], ['Available', memory(machine.mem_available_kb)], ['Total', memory(machine.mem_total_kb)]];
  const ratio = machine.mem_total_kb > 0 && used >= 0 && used <= machine.mem_total_kb ? used / machine.mem_total_kb : undefined;
  const cores = Number.isFinite(machine.cpus) ? integer.format(machine.cpus) + ' logical processors' : '';
  const tiles = node('div', undefined, 'machine-tiles');
  tiles.append(machineTile('Processor', cores || unavailable, cores ? 'Utilization unavailable' : ''),
    machineTile('Memory', memory(used), Number.isFinite(machine.mem_total_kb) ? 'of ' + memory(machine.mem_total_kb) : '', ratio),
    machineTile('Swap', unavailable), machineTile('Disks', unavailable));
  get('machine-panel').replaceChildren(
    tiles,
    facts('Load Average', Array.isArray(loads) && loads.length === 3 && loads.every(Number.isFinite) ?
      [1, 5, 15].map((minutes, index) => [minutes + ' min', loadNumber.format(loads[index])]) : [['Load', unavailable]]),
    facts('Memory', memoryRows),
    facts('Network', [['Received', unavailable], ['Sent', unavailable]]),
    facts('Machine', [['Architecture', machine.arch || unavailable], ['Kernel', machine.kernel || unavailable],
      ['Uptime', duration(machine.uptime_s)], ['Boot ID', machine.boot_id], ['Processes in scope', integer.format(snapshot.processes.length)],
      ['Ending options', 'Terminate or Force Terminate for operator-managed processes']]),
  );
}

function render() {
  const { session, reading, section, screen, failure, busy } = state;
  const processes = section === 'processes';
  const scope = reading?.snapshot.scope;
  get('workspace').dataset.section = section;
  get('workspace').dataset.screen = screen;
  get('unlock-form').hidden = !!session;
  get('readings').hidden = !session;
  get('refresh').disabled = busy || !!ending;
  get('search-label').hidden = !processes || !reading;
  get('sort').hidden = !processes || !reading;
  get('process-panel').hidden = !processes || !reading;
  get('machine-panel').hidden = processes || !reading;
  get('reading-notice').hidden = !failure;
  setText('reading-status', failure ? 'This machine could not be measured. ' +
    (reading ? 'Showing the last reading. ' : '') + failure : '');
  get('retry').disabled = busy || !!ending;
  setText('inventory-title', processes ? 'Processes' : 'This Machine');
  setText('scope', scope ? 'UID ' + scope.uid + ' · ' + (scope.tree ? 'Provider process tree' : 'Provider account') : '');
  setText('reading-scope', get('scope').textContent);
  setText('refresh-caption', get('refresh-interval').value === '0' ? 'Refreshing is off' : get('refresh-interval').selectedOptions[0].textContent);
  setText('caption', scope ? 'UID ' + scope.uid + ' · ' + (scope.tree ? 'Provider process tree' : 'Provider account') :
    busy ? 'Reading the Machine…' : '');
  for (const button of document.querySelectorAll('[data-view]')) {
    if (button.dataset.view === section) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (reading && processes) renderProcesses();
  else {
    get('process-list').replaceChildren();
    rowElements.clear();
  }
  if (reading && !processes) renderMachine();
  else get('machine-panel').replaceChildren();
  renderInspector();
}

function confirmEnding(how) {
  if (endingReason()) return;
  const target = state.selected;
  confirmation = { session: state.session, target, how };
  const force = how === 'force-terminate';
  const action = force ? 'Force Terminate' : 'Terminate';
  setText('confirm-title', action + ' ' + displayName(target) + '?');
  setText('confirm-copy', 'PID ' + target.pid + '. ' + (force ?
    'This stops the process immediately. It cannot save its work and this cannot be undone.' :
    'The process may save its work before quitting, or ignore the request.'));
  setText('confirm-action', action);
  get('confirm-action').classList.toggle('danger', force);
  get('confirmation').dataset.force = String(force);
  get('confirmation').returnValue = 'cancel';
  get('confirmation').showModal();
  get(force ? 'confirm-cancel' : 'confirm-action').focus();
}

async function sendEnding(choice) {
  const { session, target, how } = choice;
  if (session !== state.session || target.id !== state.selected?.id) return;
  const refusal = endingReason();
  if (refusal) {
    state.result = refusal;
    render();
    return;
  }
  ending = choice;
  clearTimeout(timer);
  state.result = '';
  render();
  try {
    const answer = await request(session, 'processes/' + encodeURIComponent(target.id) + '/' + how, true);
    if (state.session === session && state.selected?.id === target.id) {
      state.result = how === 'terminate' ? 'Asked ' + displayName(target) + ' to quit. ' +
        (answer.ended ? 'It exited.' : 'It has not exited yet.') :
        (answer.ended ? 'Stopped ' + displayName(target) + '.' : 'Sent the force-stop signal to ' + displayName(target) + '. It has not exited yet.');
    }
  } catch (error) {
    if (state.session === session && sessionFailure(error)) lock(readingError(error));
    else if (state.session === session && state.selected?.id === target.id) state.result = readingError(error);
  } finally {
    ending = null;
    if (state.session) {
      render();
      refresh();
    }
  }
}

const unlock = get('unlock-form');
unlock.addEventListener('submit', (event) => {
  event.preventDefault();
  const field = get('access-code');
  const code = field.value.trim();
  field.value = '';
  if (!/^[a-f\d]{64}$/i.test(code)) {
    setText('unlock-error', 'Enter the 64-character access code from your NeoCloud operator.');
    field.focus();
    return;
  }
  state.session = { code, abort: new AbortController() };
  setText('unlock-error', '');
  render();
  get('inventory-title').focus();
  refresh();
});
get('lock').addEventListener('click', () => lock());
get('refresh').addEventListener('click', refresh);
get('retry').addEventListener('click', refresh);
get('refresh-interval').addEventListener('change', () => { render(); schedule(); });
get('sort').addEventListener('change', render);
get('search').addEventListener('input', render);
get('back').addEventListener('click', backToList);
get('sidebar-toggle').addEventListener('click', () => setSidebar(true));
get('sidebar-close').addEventListener('click', () => setSidebar(false));
get('sidebar').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.sidebar) setSidebar(false);
});
for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => showSection(button.dataset.view));
}
for (const action of ['terminate', 'force-terminate']) {
  get(action).addEventListener('click', () => confirmEnding(action));
}
get('confirmation').addEventListener('close', () => {
  const choice = confirmation;
  confirmation = null;
  if (choice && get('confirmation').returnValue === 'confirm') void sendEnding(choice);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(timer);
  else refresh();
});
window.addEventListener('online', refresh);
wide.addEventListener('change', () => setSidebar(false, false));
compact.addEventListener('change', () => {
  if (compact.matches && get('workspace').dataset.screen === 'list' && get('process-detail').contains(document.activeElement)) {
    get('inventory-title').focus();
  }
});
setSidebar(false, false);
render();
unlock.inert = false;
