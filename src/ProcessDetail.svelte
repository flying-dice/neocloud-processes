<script>
  import { app, backToList, confirmEnding, currentProcess, endingReason, processes, scope, selectProcess } from './processes.svelte.js';
  import { command, displayName, executable, family, isScoped, look, owner, subtitle, usage } from './process.js';

  let row = $derived(app.selected);
  let current = $derived(currentProcess());
  let reason = $derived(endingReason());
  let related = $derived(row && current ? family(row, processes()) : { parent: undefined, children: [] });
  const follow = other => {
    const latest = processes().find(({ id }) => id === other.id);
    if (latest) selectProcess(latest);
  };
  const parentText = () => row.ppid ? (isScoped(scope()) ? 'Unavailable in this scope' : 'Not running') : 'None';
</script>

<section id="inspector" class="ui-workspace-detail ui-workspace-pane" aria-labelledby="inspector-title" data-testid="inspector"
  inert={app.sidebarOpen}>
  <button id="back" class="ui-toolbar-back ui-workspace-detail-back" type="button" aria-label="Back to Processes"
    data-testid="back-to-processes" onclick={backToList}>
    <ui-image-view image="chevron.backward" point-size="17" symbol-weight="semibold" aria-hidden="true"></ui-image-view>
    <span>Processes</span>
  </button>
  <header class="ui-title-bar">
    <h2 id="inspector-title" class="ui-title-bar-title" tabindex="-1">Process</h2>
  </header>
  <div class="ui-workspace-scroll ui-detail-stack" data-testid="process-detail">
    {#if !row || !app.reading}
      <ui-content-unavailable-view layout="compact" heading-level="3" image="square.stack.3d.up" text="No Process Selected"
        secondary-text="Pick a process to see its details and end it."></ui-content-unavailable-view>
    {:else}
      {@const { state, tone, badge, symbol } = look(row, !!current)}
      <header class="ui-inspector-header">
        <ui-icon-tile image={symbol} point-size="22"></ui-icon-tile>
        <div class="ui-list-content">
          <h3 class="ui-inspector-header-title" data-testid="process-name">{displayName(row)}</h3>
          <p class="ui-list-footnote ui-list-secondary"><span>{subtitle(row, scope())}</span></p>
        </div>
        <span class="ui-pill" data-tone={tone} data-testid="process-state">
          <ui-image-view image={badge} point-size="12" tint-color="currentColor" aria-hidden="true"></ui-image-view>{state}
        </span>
      </header>
      <div class="ui-action-bar">
        <button class="ui-action-button ui-action-button--danger" type="button" disabled={!!reason}
          aria-describedby={reason ? 'ending-reason' : undefined} data-testid="terminate" onclick={() => confirmEnding('terminate')}>
          <ui-image-view image="xmark.circle" point-size="15" tint-color="currentColor" aria-hidden="true"></ui-image-view>
          Terminate
        </button>
        <button class="ui-action-button ui-action-button--danger" type="button" disabled={!!reason}
          aria-describedby={reason ? 'ending-reason' : undefined} data-testid="force-terminate" onclick={() => confirmEnding('force-terminate')}>
          <ui-image-view image="hand.raised" point-size="15" tint-color="currentColor" aria-hidden="true"></ui-image-view>
          Force Terminate
        </button>
      </div>
      {#if reason}<p id="ending-reason" class="ui-section-footer" data-testid="ending-reason">{reason}</p>{/if}
      {#if app.result}
        <ul class="ui-list ui-list--inset-grouped">
          <li class="ui-list-row" role="status" data-testid="ending-result">
            <ui-image-view image={app.result.ok ? 'checkmark.circle.fill' : 'exclamationmark.triangle.fill'} point-size="17"
              tint-color={app.result.ok ? 'var(--ui-tint)' : 'var(--fleet-red)'} aria-hidden="true"></ui-image-view>
            <span class="ui-list-content">{app.result.text}</span>
          </li>
        </ul>
      {/if}
      <div class="ui-detail-stack facts" data-testid="process-facts">
        <section class="ui-section" aria-labelledby="usage-title">
          <h4 id="usage-title" class="ui-section-header">Usage</h4>
          <dl class="ui-list ui-list--inset-grouped fact-rows">
            {#each usage(row) as [key, value] (key)}
              <div class="ui-list-row ui-list-row--value"><dt class="ui-list-key">{key}</dt><dd class="ui-list-value">{value}</dd></div>
            {/each}
          </dl>
        </section>
        <section class="ui-section" aria-labelledby="identity-title">
          <h4 id="identity-title" class="ui-section-header">Process Identity</h4>
          <ul class="ui-list ui-list--inset-grouped fact-rows">
            <li class="ui-list-row ui-list-row--value"><span class="ui-list-key">User</span><span class="ui-list-value">{owner(row, scope())}</span></li>
            <li>
              {#if related.parent}
                <button class="ui-list-row ui-list-row--value" type="button" data-testid="related-process" data-related-id={related.parent.id}
                  onclick={() => follow(related.parent)}>
                  <span class="ui-list-key">Parent</span><span class="ui-list-value">{displayName(related.parent)} · {related.parent.pid}</span>
                </button>
              {:else}
                <span class="ui-list-row ui-list-row--value"><span class="ui-list-key">Parent</span><span class="ui-list-value">{parentText()}</span></span>
              {/if}
            </li>
            {#if executable(row)}
              <li class="ui-list-row ui-list-row--value"><span class="ui-list-key">Executable</span>
                <span class="ui-list-value ui-list-value--mono">{executable(row)}</span></li>
            {/if}
            {#if row.label && row.label !== row.name}
              <li class="ui-list-row ui-list-row--value"><span class="ui-list-key">Process Name</span><span class="ui-list-value">{row.name}</span></li>
            {/if}
            <li class="ui-list-row ui-list-row--value"><span class="ui-list-key">Identity</span><span class="ui-list-value">{row.id}</span></li>
          </ul>
        </section>
        {#if related.children.length}
          <section class="ui-section" aria-labelledby="children-title">
            <h4 id="children-title" class="ui-section-header">Children</h4>
            <ul class="ui-list ui-list--inset-grouped fact-rows">
              {#each related.children as child (child.id)}
                <li>
                  <button class="ui-list-row ui-list-row--value" type="button" data-testid="related-process" data-related-id={child.id}
                    onclick={() => follow(child)}>
                    <span class="ui-list-key">PID {child.pid}</span><span class="ui-list-value">{displayName(child)}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
        {#if command(row)}
          <section class="ui-section" aria-labelledby="command-title">
            <h4 id="command-title" class="ui-section-header">Command</h4>
            <div class="ui-list ui-list--inset-grouped">
              <p class="ui-list-row command"><span class="ui-list-content ui-list-value--mono">{command(row)}</span></p>
            </div>
          </section>
        {/if}
      </div>
    {/if}
  </div>
</section>
