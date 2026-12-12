/** Pure mapping from provider readings to what the window shows. Optional fields (NEOC-614) show only when reported. */
export const unavailable = 'This machine did not report any';

const integer = new Intl.NumberFormat();
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const loadNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const names = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
const finite = value => typeof value === 'number' && Number.isFinite(value);
const text = value => typeof value === 'string' && value ? value : '';

export const displayName = row => row.label || row.name;
export const count = value => integer.format(value);
export const load = value => loadNumber.format(value);

export function memory(kb) {
  if (!finite(kb)) return unavailable;
  if (kb === 0) return '0 B';
  if (kb < 1024) return decimal.format(kb) + ' KB';
  if (kb < 1024 ** 2) return decimal.format(kb / 1024) + ' MB';
  return decimal.format(kb / 1024 ** 2) + ' GB';
}

export function duration(seconds) {
  if (!finite(seconds)) return unavailable;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days && days + 'd', hours && hours + 'h', minutes && minutes + 'm'].filter(Boolean).join(' ') || 'Under 1 minute';
}

/** A provider that measures utilization reports CPU as a percentage of one core; the qualified one reports cumulative ticks. */
export const measuresPercent = row => finite(row.cpu_percent);
const cpuMeasure = row => measuresPercent(row) ? row.cpu_percent : row.cpu_ticks;
export const cpuValue = row => measuresPercent(row) ? percent.format(row.cpu_percent) + '%' : integer.format(row.cpu_ticks);
export const cpuHeading = rows => rows.length && rows.every(measuresPercent) ? 'CPU' : 'CPU ticks';

/** A scoped reading names its account; a machine-wide one names each process's user. */
export const isScoped = scope => Number.isInteger(scope?.uid) && typeof scope.tree === 'boolean';
export const scopeLabel = scope => isScoped(scope) ? 'UID ' + scope.uid + ' · ' + (scope.tree ? 'Provider process tree' : 'Provider account') : '';
export const owner = (row, scope) => text(row.user) || (isScoped(scope) ? 'UID ' + scope.uid : 'Unknown user');
export const subtitle = (row, scope) => 'PID ' + row.pid + ' · ' + owner(row, scope);

export function validReading(snapshot, machine) {
  return Array.isArray(snapshot?.processes) && (isScoped(snapshot.scope) || snapshot?.scope?.all === true)
    && typeof machine?.boot_id === 'string' && snapshot.boot_id === machine.boot_id.slice(0, 8);
}

/** The state word, its tone and pill glyph; a process that has left the reading has quit. */
const states = {
  R: ['Running', 'green', 'play.circle.fill'],
  S: ['Sleeping', 'gray', 'moon.fill'],
  I: ['Idle', 'gray', 'moon.fill'],
  D: ['Waiting for I/O', 'orange', 'hourglass'],
  W: ['Paging', 'orange', 'hourglass'],
  T: ['Stopped', 'orange', 'stop.circle.fill'],
  t: ['Tracing stop', 'orange', 'stop.circle.fill'],
  P: ['Parked', 'gray', 'pause.circle.fill'],
  Z: ['Zombie', 'red', 'exclamationmark.triangle.fill'],
  X: ['Exited', 'gray', 'xmark.circle.fill'],
};
export function look(row, current) {
  const [state, tone, badge] = current ? states[row.state] ?? [row.state || 'Unknown', 'gray', 'questionmark.circle.fill']
    : ['Has quit', 'red', 'xmark.circle.fill'];
  return { state, tone, badge, symbol: text(row.symbol) || 'square.stack.3d.up' };
}

export const sorts = [['cpu', 'CPU'], ['memory', 'Memory'], ['pid', 'PID'], ['name', 'Name']];

/** Busiest first by default, ties by lower PID so rows do not swap between readings (decision 007). */
export function ordered(rows, sort) {
  const order = {
    cpu: (a, b) => cpuMeasure(b) - cpuMeasure(a),
    memory: (a, b) => b.rss_kb - a.rss_kb,
    pid: () => 0,
    name: (a, b) => names.compare(displayName(a), displayName(b)),
  }[sort];
  return rows.slice().sort((a, b) => order(a, b) || a.pid - b.pid);
}

/** By PID (starts with) or name (contains). */
export function matches(row, query) {
  const q = query.trim().toLowerCase();
  if (/^\d+$/.test(q)) return String(row.pid).startsWith(q);
  return row.name.toLowerCase().includes(q) || displayName(row).toLowerCase().includes(q);
}

export function usage(row) {
  return [
    measuresPercent(row) ? ['CPU', percent.format(row.cpu_percent) + '% of one core'] : ['CPU ticks', integer.format(row.cpu_ticks)],
    ['Memory', memory(row.rss_kb)],
    finite(row.vsz_kb) && ['Virtual Memory', memory(row.vsz_kb)],
    finite(row.elapsed_s) && ['Running Time', duration(row.elapsed_s)],
    finite(row.threads) && ['Threads', integer.format(row.threads)],
  ].filter(Boolean);
}

export const executable = row => text(row.exe);
export const command = row => text(row.cmdline);

export function family(row, processes) {
  const parent = processes.find(other => other.pid === row.ppid && other.start_ticks <= row.start_ticks);
  const children = processes.filter(other => other.ppid === row.pid && other.start_ticks >= row.start_ticks)
    .sort((a, b) => a.pid - b.pid);
  return { parent, children };
}

/** This Machine's usage tiles: a figure, a bar when there is a fraction, a caption. */
export function machineTiles(machine) {
  const used = machine.mem_total_kb - machine.mem_available_kb;
  const fraction = (part, whole) => finite(part) && finite(whole) && whole > 0 && part >= 0 && part <= whole ? part / whole : undefined;
  const cores = finite(machine.cpus) ? integer.format(machine.cpus) + (machine.cpus === 1 ? ' logical processor' : ' logical processors') : '';
  const processor = finite(machine.cpu_percent)
    ? [percent.format(machine.cpu_percent) + '%', machine.cpu_percent / 100, cores || 'Processor in use']
    : [cores || unavailable, undefined, cores ? 'Utilization unavailable' : ''];
  const swap = finite(machine.swap_total_kb) && machine.swap_total_kb > 0
    ? [memory(machine.swap_used_kb), fraction(machine.swap_used_kb, machine.swap_total_kb), 'of ' + memory(machine.swap_total_kb)]
    : [unavailable, undefined, ''];
  const disks = finite(machine.disk_total_kb) && machine.disk_total_kb > 0
    ? [memory(machine.disk_used_kb), fraction(machine.disk_used_kb, machine.disk_total_kb), 'of ' + memory(machine.disk_total_kb)]
    : [unavailable, undefined, ''];
  return [
    ['processor', 'Processor', 'cpu', ...processor],
    ['memory', 'Memory', 'memorychip', memory(used), fraction(used, machine.mem_total_kb),
      finite(machine.mem_total_kb) ? 'of ' + memory(machine.mem_total_kb) : ''],
    ['swap', 'Swap', 'arrow.left.arrow.right', ...swap],
    ['disks', 'Disks', 'internaldrive', ...disks],
  ];
}

const rate = bytes => memory(bytes / 1024).replace(/ (\w+)$/, ' $1/s');

/** This Machine's sections, each a list of [key, value]. */
export function machineFacts(machine, processes, scope) {
  const loads = machine.load;
  const used = machine.mem_total_kb - machine.mem_available_kb;
  return [
    ['Load Average', Array.isArray(loads) && loads.length === 3 && loads.every(finite)
      ? [1, 5, 15].map((minutes, index) => [minutes + ' min', load(loads[index])]) : [['Load', unavailable]]],
    ['Memory', [['Used', memory(used)], ['Available', memory(machine.mem_available_kb)], ['Total', memory(machine.mem_total_kb)]]],
    ['Network', finite(machine.rx_bytes_s) && finite(machine.tx_bytes_s)
      ? [['Received', rate(machine.rx_bytes_s)], ['Sent', rate(machine.tx_bytes_s)]] : [['Received', unavailable], ['Sent', unavailable]]],
    ['Machine', [['Architecture', machine.arch || unavailable], ['Kernel', machine.kernel || unavailable],
      ['Uptime', duration(machine.uptime_s)], ['Boot ID', machine.boot_id], [isScoped(scope) ? 'Processes in scope' : 'Processes', integer.format(processes.length)],
      ['Ending options', 'Terminate or Force Terminate for operator-managed processes']]],
  ];
}
