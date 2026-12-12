import { tick } from 'svelte';
import { observeWorkspaceBreakpointFocus } from 'uikit-lit/foundation';
import { displayName, validReading } from './process.js';

const compact = matchMedia('(width < 700px)');
const wide = matchMedia('(width >= 900px)');

/** How often to read (decision 008: every window starts at 2 s). */
export const intervals = [[1000, 'Every 1 second'], [2000, 'Every 2 seconds'], [5000, 'Every 5 seconds'], [0, 'Never']];

export const app = $state({
  reading: null, failure: '', selected: null, result: null,
  section: 'processes', showDetail: false, sidebarOpen: false, busy: false, ending: false,
  query: '', sort: 'cpu', interval: 2000, confirmation: null,
  compact: compact.matches, wide: wide.matches,
});

let timer;
let activeRead;
let pendingRead = false;
const element = id => document.getElementById(id);
const focus = async id => { await tick(); element(id)?.focus(); };

class RequestFailure extends Error {
  constructor(response, data) {
    super(data.detail || data.error || ('The request returned HTTP ' + response.status + '.'));
    this.code = data.code || data.error;
    this.status = response.status;
  }
}

async function request(path, end = false) {
  const options = { signal: AbortSignal.timeout(12000), cache: 'no-store', redirect: 'error' };
  if (end) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json', 'X-Processes-Request': '1' };
    options.body = JSON.stringify({ confirm: true });
  }
  const response = await fetch('./api/' + path, options);
  const data = await response.json();
  if (!response.ok) throw new RequestFailure(response, data || {});
  return data;
}

const readingError = error => error instanceof RequestFailure ? error.message : 'Check the connection to this NeoCloud node and retry.';

export const processes = () => app.reading?.snapshot.processes ?? [];
export const scope = () => app.reading?.snapshot.scope;
export const currentProcess = () => processes().find(({ id }) => id === app.selected?.id);
export const intervalLabel = () => app.interval ? intervals.find(([value]) => value === app.interval)[1] : 'Refreshing is off';

function schedule() {
  clearTimeout(timer);
  if (!document.hidden && !app.ending && app.interval) timer = setTimeout(refresh, app.interval);
}

/** One reading at a time: a request made while one runs reads again when it finishes (story 004). */
export function refresh() {
  clearTimeout(timer);
  if (document.hidden) return;
  if (activeRead || app.ending) {
    pendingRead = true;
    return;
  }
  activeRead = runReading();
}

async function runReading() {
  app.busy = true;
  try {
    const snapshot = await request('processes');
    if (document.hidden) return;
    const machine = await request('machine');
    if (!validReading(snapshot, machine)) throw new Error('Invalid reading');
    // A reading replaces the last one whole (decision 009).
    app.reading = { snapshot, machine };
    app.failure = '';
    const current = currentProcess();
    if (current) app.selected = current;
  } catch (error) {
    app.failure = readingError(error);
  } finally {
    activeRead = null;
    app.busy = false;
    if (pendingRead) {
      pendingRead = false;
      refresh();
    } else {
      schedule();
    }
  }
}

export function chooseInterval(value) {
  app.interval = value;
  schedule();
}

export function showSection(section) {
  app.section = section;
  app.showDetail = false;
  setSidebar(false, false);
  void focus('inventory-title');
}

const showingCompactDetail = () => compact.matches && app.showDetail;

export function setSidebar(open, moveFocus = true) {
  app.sidebarOpen = open && !wide.matches;
  if (!moveFocus) return;
  if (app.sidebarOpen) void focus('sidebar-close');
  else void focus(showingCompactDetail() ? 'inspector-title' : 'sidebar-toggle');
}

export function selectProcess(row) {
  if (app.selected?.id !== row.id) app.result = null;
  app.selected = row;
  app.showDetail = true;
  void focus('inspector-title');
}

export function backToList() {
  app.showDetail = false;
  const id = app.selected?.id;
  void tick().then(() => (document.querySelector(`[data-process-id="${id}"]`) ?? element('inventory-title'))?.focus());
}

/** Why ending is unavailable, or '' (decision 005). */
export function endingReason() {
  if (!app.selected) return 'Select a process.';
  if (app.failure) return 'Refresh the reading before ending a process.';
  if (!currentProcess()) return 'This process has quit or is no longer in the reading.';
  if (!app.selected.managed) return 'Ending is available only for processes the operator allowed this provider to manage.';
  if (app.ending) return 'Waiting for the host provider.';
  return '';
}

/** Every ending is confirmed and names the process (decision 003). */
export function confirmEnding(how) {
  if (endingReason()) return;
  app.confirmation = { target: app.selected, how };
}

export async function answerConfirmation(confirmed) {
  const choice = app.confirmation;
  app.confirmation = null;
  if (choice && confirmed) await sendEnding(choice);
}

async function sendEnding({ target, how }) {
  if (target.id !== app.selected?.id) return;
  const refusal = endingReason();
  if (refusal) {
    app.result = { ok: false, text: refusal };
    return;
  }
  app.ending = true;
  clearTimeout(timer);
  app.result = null;
  const name = displayName(target);
  try {
    const answer = await request('processes/' + encodeURIComponent(target.id) + '/' + how, true);
    if (app.selected?.id === target.id) {
      app.result = { ok: true, text: how === 'terminate'
        ? 'Asked ' + name + ' to quit. ' + (answer.ended ? 'It exited.' : 'It has not exited yet.')
        : answer.ended ? 'Stopped ' + name + '.' : 'Sent the force-stop signal to ' + name + '. It has not exited yet.' };
    }
  } catch (error) {
    if (app.selected?.id === target.id) app.result = { ok: false, text: readingError(error) };
  } finally {
    app.ending = false;
    // One reading follows every ending, whatever the interval (decision 011).
    refresh();
  }
}

export function start() {
  const stopObserving = observeWorkspaceBreakpointFocus(element('workspace'), {
    breakpoints: [wide, compact],
    onChange(breakpoint) {
      app.compact = compact.matches;
      app.wide = wide.matches;
      if (breakpoint === wide) setSidebar(false, false);
    },
    fallback(previousFocus) {
      const compactDetail = showingCompactDetail();
      if (previousFocus === element('sidebar-toggle') || element('sidebar').contains(previousFocus)) {
        if (wide.matches) return element('sidebar-title');
        if (!compactDetail) return element('sidebar-toggle');
      }
      return element(compactDetail || previousFocus === element('back') ? 'inspector-title' : 'inventory-title');
    },
  });
  const escape = event => { if (event.key === 'Escape' && app.sidebarOpen && !app.confirmation) setSidebar(false); };
  const visibility = () => {
    if (document.hidden) clearTimeout(timer);
    else refresh();
  };
  document.addEventListener('keydown', escape);
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', visibility);
  refresh();
  return () => {
    stopObserving();
    clearTimeout(timer);
    document.removeEventListener('keydown', escape);
    window.removeEventListener('online', refresh);
    document.removeEventListener('visibilitychange', visibility);
  };
}
