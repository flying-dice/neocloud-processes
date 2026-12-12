<script>
  import { tick } from 'svelte';
  import { answerConfirmation, app } from './processes.svelte.js';
  import { displayName } from './process.js';

  let dialog;
  let choice = $derived(app.confirmation);
  let force = $derived(choice?.how === 'force-terminate');
  let action = $derived(force ? 'Force Terminate' : 'Terminate');

  // Cancel leads and the confirming answer trails; Force Terminate's confirm is red with Cancel bold and holding
  // Return, Terminate's confirm is the bold one (decision 003). Escape cancels.
  $effect(() => {
    if (!choice || dialog.open) return;
    dialog.returnValue = 'cancel';
    dialog.showModal();
    void tick().then(() => document.getElementById(force ? 'confirm-cancel' : 'confirm-action')?.focus());
  });
</script>

<dialog class="ui-sheet" id="confirmation" bind:this={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-copy"
  data-force={force} data-testid="confirmation" onclose={() => answerConfirmation(dialog.returnValue === 'confirm')}>
  {#if choice}
    <form method="dialog">
      <h2 id="confirm-title">{action} {displayName(choice.target)}?</h2>
      <p id="confirm-copy">PID {choice.target.pid}. {force
        ? 'This stops the process immediately. It cannot save its work and this cannot be undone.'
        : 'The process may save its work before quitting, or ignore the request.'}</p>
      <footer class="ui-sheet-actions">
        <button id="confirm-cancel" class="ui-action-button" class:ui-action-button--prominent={force} type="submit" value="cancel"
          data-testid="cancel-confirmation">Cancel</button>
        <button id="confirm-action" class="ui-action-button" class:ui-action-button--danger={force}
          class:ui-action-button--prominent={!force} type="submit" value="confirm" data-testid="confirm-action">{action}</button>
      </footer>
    </form>
  {/if}
</dialog>
