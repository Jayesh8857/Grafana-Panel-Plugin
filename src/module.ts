// module.ts
import { PanelPlugin } from '@grafana/data';
import { SimplePanel } from './components/SimplePanel';
import { SimpleOptions } from './types'; // Import SimpleOptions interface
import { getPanelOptionsBuilder } from './img/Panel_options'; // Import the new options builder

export const plugin = new PanelPlugin<SimpleOptions>(SimplePanel)
  .setPanelOptions(getPanelOptionsBuilder); // Use the imported builder function directly