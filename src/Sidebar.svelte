<script>
  import { UIMenu, UIMenuAction } from '../node_modules/uikit-lit/dist/foundation/menu.js';
  import IconTile from './IconTile.svelte';
  import { app, chooseInterval, intervalLabel, intervals, scope, setSidebar, showSection } from './processes.svelte.js';
  import { scopeLabel } from './process.js';

  const sections = [['processes', 'Processes', 'list.bullet'], ['machine', 'This Machine', 'cpu']];
  const intervalMenu = current => new UIMenu({
    title: 'Refresh Every',
    options: ['singleSelection'],
    children: intervals.map(([value, title]) => new UIMenuAction({
      title, state: value === current ? 'on' : 'off', handler: () => chooseInterval(value),
    })),
  });
</script>

<aside id="sidebar" class="ui-workspace-primary ui-workspace-pane" aria-label="Processes sidebar" data-testid="sidebar">
  <header class="ui-title-bar">
    <button id="sidebar-close" class="ui-toolbar-icon ui-toolbar-icon--glass ui-workspace-primary-back ui-workspace-compact-toggle"
      type="button" aria-label="Close sidebar" data-testid="sidebar-close" onclick={() => setSidebar(false)}>
      <ui-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" aria-hidden="true"></ui-image-view>
    </button>
    <IconTile symbol="waveform" />
    <h2 id="sidebar-title" class="ui-title-bar-title ui-title-bar-title--inline" tabindex="-1" data-testid="sidebar-title">Processes</h2>
  </header>
  <nav class="ui-workspace-scroll sections" aria-label="Sections">
    <ul class="ui-list ui-list--spaced">
      {#each sections as [key, label, symbol] (key)}
        <li>
          <button class="ui-list-row ui-list-row--sidebar" type="button" aria-current={!app.compact && app.section === key}
            data-testid={'nav-' + key} onclick={() => showSection(key)}>
            <span class="ui-list-media"><ui-image-view image={symbol} point-size="17" tint-color="currentColor" aria-hidden="true"></ui-image-view></span>
            <span class="ui-list-title">{label}</span>
            <ui-image-view class="ui-list-chevron ui-workspace-compact-accessory" image="chevron.forward" point-size="13"
              symbol-weight="semibold" tint-color="currentColor" aria-hidden="true"></ui-image-view>
          </button>
        </li>
      {/each}
    </ul>
  </nav>
  <footer class="sidebar-foot">
    {#if scopeLabel(scope())}
      <p class="ui-section-footer" data-testid="reading-scope">{scopeLabel(scope())}</p>
    {/if}
    <ui-button configuration="plain" button-size="mini" title={intervalLabel()} image="arrow.clockwise" symbol-point-size="12" image-padding="4"
      content-insets="12,0" shows-menu-as-primary-action menu={intervalMenu(app.interval)}
      accessibility-label={'Refresh interval: ' + intervalLabel()} data-testid="refresh-interval"></ui-button>
  </footer>
</aside>
