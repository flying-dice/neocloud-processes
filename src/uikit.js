import 'uikit-lit/styles/fleet-base';
import 'uikit-lit/styles/fleet-list';
import 'uikit-lit/styles/fleet-toolbar';
import 'uikit-lit/styles/fleet-workspace';
import 'uikit-lit/styles/fleet-dialog';
import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import '../node_modules/uikit-lit/dist/components/templates/window.js';
import '../node_modules/uikit-lit/dist/components/atoms/button.js';
import '../node_modules/uikit-lit/dist/components/atoms/image-view.js';
import '../node_modules/uikit-lit/dist/components/atoms/search-text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/progress-view.js';
import '../node_modules/uikit-lit/dist/components/molecules/content-unavailable-view.js';
import '../node_modules/uikit-lit/dist/components/organisms/menu.js';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

// SF Symbols the approved card and the prototype use that the kit's open set does not bundle.
const files = import.meta.glob('../node_modules/@phosphor-icons/core/assets/{regular/{waveform,app-window,memory,hard-drive,arrows-left-right},fill/{play-circle-fill,moon-fill,pause-circle-fill,stop-circle-fill,question-fill,hourglass-fill}}.svg', {
  eager: true, query: '?raw', import: 'default',
});
const icons = {
  'waveform': 'regular/waveform',
  'macwindow': 'regular/app-window',
  'memorychip': 'regular/memory',
  'internaldrive': 'regular/hard-drive',
  'arrow.left.arrow.right': 'regular/arrows-left-right',
  'play.circle.fill': 'fill/play-circle-fill',
  'moon.fill': 'fill/moon-fill',
  'pause.circle.fill': 'fill/pause-circle-fill',
  'stop.circle.fill': 'fill/stop-circle-fill',
  'questionmark.circle.fill': 'fill/question-fill',
  'hourglass': 'fill/hourglass-fill',
};
UIImage.registerBundledSvgSymbols(Object.fromEntries(
  Object.entries(icons).map(([name, file]) => [name, files['../node_modules/@phosphor-icons/core/assets/' + file + '.svg']]),
));
