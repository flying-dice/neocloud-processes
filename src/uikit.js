import 'uikit-lit/styles/fleet-base';
import 'uikit-lit/styles/fleet-list';
import 'uikit-lit/styles/fleet-toolbar';
import 'uikit-lit/styles/fleet-workspace';
import 'uikit-lit/styles/fleet-dialog';
import '../node_modules/uikit-lit/dist/foundation/system-fonts.js';
import '../node_modules/uikit-lit/dist/components/templates/window.js';
import '../node_modules/uikit-lit/dist/components/atoms/button.js';
import '../node_modules/uikit-lit/dist/components/atoms/icon-tile.js';
import '../node_modules/uikit-lit/dist/components/atoms/image-view.js';
import '../node_modules/uikit-lit/dist/components/atoms/search-text-field.js';
import '../node_modules/uikit-lit/dist/components/atoms/progress-view.js';
import '../node_modules/uikit-lit/dist/components/molecules/content-unavailable-view.js';
import '../node_modules/uikit-lit/dist/components/organisms/menu.js';
import { registerFleetSymbols } from 'uikit-lit/foundation';
import { UIImage } from '../node_modules/uikit-lit/dist/foundation/image.js';

// The Fleet apps' shared fallbacks: waveform, macwindow, internaldrive and the state circles.
registerFleetSymbols();

// SF Symbols the approved card and the prototype use that neither the kit's set nor the shared fallbacks draw.
const files = import.meta.glob('../node_modules/@phosphor-icons/core/assets/{regular/{memory,arrows-left-right},fill/{moon-fill,hourglass-fill}}.svg', {
  eager: true, query: '?raw', import: 'default',
});
const icons = {
  'memorychip': 'regular/memory',
  'arrow.left.arrow.right': 'regular/arrows-left-right',
  'moon.fill': 'fill/moon-fill',
  'hourglass': 'fill/hourglass-fill',
};
UIImage.registerBundledSvgSymbols(Object.fromEntries(
  Object.entries(icons).map(([name, file]) => [name, files['../node_modules/@phosphor-icons/core/assets/' + file + '.svg']]),
));
