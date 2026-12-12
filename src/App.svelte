<script>
  import { onMount } from 'svelte';
  import { app, setSidebar, start } from './processes.svelte.js';
  import Sidebar from './Sidebar.svelte';
  import ProcessList from './ProcessList.svelte';
  import ProcessDetail from './ProcessDetail.svelte';
  import Confirmation from './Confirmation.svelte';

  onMount(start);
</script>

<ui-window draws-system-chrome="false" tint-color="light-dark(#503bb0, #c1b2ff)">
  <main id="workspace" class="ui-workspace" class:ui-workspace--no-detail={app.section === 'machine'}
    class:show-primary={app.sidebarOpen} class:show-detail={app.section === 'processes' && app.showDetail}
    data-section={app.section} data-testid="workspace">
    <Sidebar />
    <ProcessList />
    <ProcessDetail />
    <div class="ui-workspace-scrim" aria-hidden="true" data-testid="sidebar-scrim" onclick={() => setSidebar(false)}></div>
  </main>
  <Confirmation />
</ui-window>
