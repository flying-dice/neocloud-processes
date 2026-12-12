<script>
  import { app, processes, scope } from './processes.svelte.js';
  import { machineFacts, machineTiles } from './process.js';

  let machine = $derived(app.reading.machine);
</script>

<div class="ui-detail-stack machine" data-testid="machine-panel">
  <div class="tiles">
    {#each machineTiles(machine) as [key, title, symbol, value, fraction, caption] (key)}
      <section class="ui-list ui-list--inset-grouped" aria-label={title} data-testid={'machine-' + key}>
        <div class="ui-detail-stack">
          <h3 class="ui-list-footnote ui-list-secondary">
            <ui-image-view image={symbol} point-size="13" symbol-weight="semibold" tint-color="var(--ui-tint)" aria-hidden="true"></ui-image-view>
            <span>{title}</span>
          </h3>
          <strong class="tile-value">{value}</strong>
          {#if fraction !== undefined}<ui-progress-view progress={fraction} aria-label={title + ' used'}></ui-progress-view>{/if}
          {#if caption}<p class="ui-list-footnote ui-list-secondary"><span>{caption}</span></p>{/if}
        </div>
      </section>
    {/each}
  </div>
  {#each machineFacts(machine, processes(), scope()) as [title, rows] (title)}
    {@const id = 'facts-' + title.toLowerCase().replace(/ /g, '-')}
    <section class="ui-section" aria-labelledby={id}>
      <h3 {id} class="ui-section-header">{title}</h3>
      <dl class="ui-list ui-list--inset-grouped">
        {#each rows as [key, value] (key)}
          <div class="ui-list-row ui-list-row--value">
            <dt class="ui-list-key">{key}</dt>
            <dd class="ui-list-value">{value}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/each}
</div>
