<script>
  import { UIMenu, UIMenuAction } from '../node_modules/uikit-lit/dist/foundation/menu.js';
  import Machine from './Machine.svelte';
  import { app, currentProcess, intervalLabel, processes, refresh, scope, selectProcess, setSidebar } from './processes.svelte.js';
  import { count, cpuHeading, cpuValue, displayName, look, matches, memory, ordered, sorts, subtitle } from './process.js';

  let all = $derived(processes());
  let shown = $derived(ordered(all.filter(row => matches(row, app.query)), app.sort));
  // The chosen process stays listed when a search hides it.
  let rows = $derived.by(() => {
    const open = currentProcess();
    return open && !shown.includes(open) ? [open, ...shown] : shown;
  });
  let busiest = $derived(ordered(all, 'cpu')[0]?.id);
  let caption = $derived(count(all.length) + (all.length === 1 ? ' process' : ' processes'));
  const sortMenu = current => new UIMenu({
    title: 'Sort By',
    options: ['singleSelection'],
    children: sorts.map(([value, title]) => new UIMenuAction({
      title, state: value === current ? 'on' : 'off', handler: () => { app.sort = value; },
    })),
  });
  const label = row => displayName(row) + ', ' + subtitle(row, scope()) + ', ' + cpuValue(row)
    + (cpuHeading([row]) === 'CPU' ? ' CPU' : ' CPU ticks') + ', ' + memory(row.rss_kb) + ' memory' + (row.managed ? ', Managed' : '');
</script>

<section id="inventory" class="ui-workspace-list ui-workspace-pane" aria-labelledby="inventory-title" data-testid="inventory"
  inert={app.sidebarOpen}>
  <header class="ui-title-bar">
    <h1 id="inventory-title" class="ui-title-bar-title" tabindex="-1">{app.section === 'processes' ? 'Processes' : 'This Machine'}</h1>
    <div class="ui-title-bar-actions">
      <button id="sidebar-toggle" class="ui-toolbar-icon ui-toolbar-icon--glass ui-workspace-toggle" type="button" aria-label="Open sidebar"
        aria-controls="sidebar" aria-expanded={app.sidebarOpen} data-testid="sidebar-toggle" onclick={() => setSidebar(true)}>
        <ui-image-view image="sidebar.leading" point-size="19" aria-hidden="true"></ui-image-view>
      </button>
    </div>
  </header>
  {#if !app.reading}
    <div class="ui-workspace-scroll">
      <ui-content-unavailable-view layout="compact" heading-level="2" role="status" data-testid="reading-status"
        configuration={app.failure ? 'empty' : 'loading'} image="exclamationmark.triangle"
        text={app.failure ? 'Couldn’t Read the Machine' : 'Reading the Machine'}
        secondary-text={app.failure ? 'This machine could not be measured. ' + app.failure : 'The list appears in a moment.'}>
        {#if app.failure}
          <ui-button configuration="filled" title="Try Again" disabled={app.busy || app.ending} data-testid="retry"
            onprimaryActionTriggered={() => refresh()}></ui-button>
        {/if}
      </ui-content-unavailable-view>
    </div>
  {:else}
    <div class="ui-list-header">
      {#if app.section === 'processes'}
        <ui-search-text-field appearance="grouped" placeholder="Find a process" accessibility-label="Search processes"
          clear-button-mode="whileEditing" maxlength="200" text={app.query} data-testid="process-search"
          oneditingChanged={event => { app.query = event.detail.text; }}></ui-search-text-field>
      {/if}
      <div class="reading-bar">
        <p class="ui-list-footnote ui-list-secondary" data-testid="reading-caption">
          {app.section === 'processes' ? caption : intervalLabel()}{#if app.failure}{' · Showing the last reading'}{/if}
        </p>
        {#if app.section === 'processes'}
          <ui-button configuration="bordered" corner-style="capsule" button-size="small" image-padding="6" title={sorts.find(([key]) => key === app.sort)[1]}
            image="line.3.horizontal.decrease" symbol-point-size="15" base-foreground-color="var(--ui-tint)"
            base-background-color="var(--ui-toolbar-glass-fill)" content-insets="9,12" shows-menu-as-primary-action
            menu={sortMenu(app.sort)} accessibility-label={'Sort by ' + sorts.find(([key]) => key === app.sort)[1]}
            data-testid="process-sort"></ui-button>
        {/if}
        <button id="refresh" class="ui-toolbar-icon ui-toolbar-icon--glass" type="button" aria-label="Refresh" disabled={app.busy || app.ending}
          data-testid="refresh" onclick={() => refresh()}>
          <ui-image-view image="arrow.clockwise" point-size="19" aria-hidden="true"></ui-image-view>
        </button>
      </div>
    </div>
    <div class="ui-workspace-scroll ui-list-stack">
      {#if app.failure}
        <p class="ui-section-footer ui-section-footer--error" role="status" data-testid="reading-status">
          This machine could not be measured. Showing the last reading. {app.failure}
          <button class="ui-toolbar-back" type="button" disabled={app.busy || app.ending} data-testid="retry" onclick={() => refresh()}>Try Again</button>
        </p>
      {/if}
      {#if app.section === 'processes'}
        <div data-testid="process-panel">
          {#if rows.length}
            <p class="ui-section-header ui-list-secondary columns" aria-hidden="true"><span>Name</span><span>{cpuHeading(all) === 'CPU' ? 'CPU' : 'CPU ticks'}</span><span>Memory</span></p>
            <ul class="ui-list ui-list--inset-grouped processes" aria-label="Processes" data-testid="process-list">
              {#each rows as row (row.id)}
                {@const { symbol } = look(row, true)}
                <li>
                  <button class="ui-list-row ui-list-row--media process-row" type="button" aria-current={!app.compact && row.id === app.selected?.id}
                    aria-label={label(row)} data-testid="process-row" data-process-id={row.id} onclick={() => selectProcess(row)}>
                    <ui-icon-tile image={symbol}></ui-icon-tile>
                    <span class="ui-list-content">
                      <span class="ui-list-title">{displayName(row)}</span>
                      <span class="ui-list-footnote ui-list-secondary"><span>{subtitle(row, scope())}</span></span>
                    </span>
                    <span class="ui-list-state cpu" data-tone={row.id === busiest ? 'tint' : undefined}>{cpuValue(row)}</span>
                    <span class="ui-list-footnote ui-list-secondary memory">{memory(row.rss_kb)}</span>
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
          {#if !shown.length}
            <ui-content-unavailable-view layout="compact" heading-level="2" data-testid="empty-processes"
              image={all.length ? 'magnifyingglass' : 'list.bullet'} text={all.length ? 'No Results' : 'No Processes'}
              secondary-text={all.length ? 'No process matches “' + app.query.trim() + '”. Search by name or PID.' : 'This machine did not report any programs.'}></ui-content-unavailable-view>
          {/if}
        </div>
      {:else}
        <Machine />
      {/if}
    </div>
  {/if}
</section>
