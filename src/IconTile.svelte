<script>
  /** A pale tile in the tint (or a tone) with a process's glyph. */
  let { tone = undefined, symbol } = $props();
</script>

<span class="ui-list-icon-tile ui-list-icon-tile--tinted" data-tone={tone} aria-hidden="true">
  <ui-image-view image={symbol} point-size="17" tint-color="currentColor"></ui-image-view>
</span>
