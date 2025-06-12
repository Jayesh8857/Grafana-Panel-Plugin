// src/panel_options.ts
import { PanelOptionsEditorBuilder } from '@grafana/data'; // Still using PanelOptionsEditorBuilder
import { SimpleOptions } from '../types';
import {
  PIPE_COLOR_GRADIENT_KEY,
  PIPE_COLOR_YELLOW_GRADIENT_KEY,
  PIPE_COLOR_GREEN_GRADIENT_KEY,
  PIPE_COLOR_RED_GRADIENT_KEY,
  SOLID_BLACK_COLOR,
} from '../components/SimplePanel';

import { SimpleEditor } from '../components/SimpleEditor';
import { ConnectionAnimatorEditor } from '../components/ConnectionArrow';

export const getPanelOptionsBuilder = (builder: PanelOptionsEditorBuilder<SimpleOptions>) => {
  builder
    .addCustomEditor({
      id: 'fileUploader',
      path: 'fileData',
      name: 'Upload Images',
      editor: SimpleEditor,
      category: ['Images'],
    })
    .addCustomEditor({
      id: 'connectionsAnimator',
      path: 'connections',
      name: 'Pipe Animation',
      description: 'Control animation for individual pipes.',
      editor: ConnectionAnimatorEditor,
      category: ['Pipes'],
    })
    // --- Adapted Pipe Drawing Color Option ---
    // Removed addOptionsGroup as it's not available
    .addSelect({ // Using addSelect as a fallback for addRadioGroup
      path: 'defaultPipeColor',
      name: 'Pipe Drawing Color', // This becomes the main label
      description: 'Select the default color for newly drawn pipes.',
      settings: {
        options: [
          {
            value: PIPE_COLOR_GRADIENT_KEY,
            label: 'Blue Gradient',
          },
          {
            value: PIPE_COLOR_YELLOW_GRADIENT_KEY,
            label: 'Yellow Gradient',
          },
          {
            value: PIPE_COLOR_GREEN_GRADIENT_KEY,
            label: 'Green Gradient',
          },
          {
            value: PIPE_COLOR_RED_GRADIENT_KEY,
            label: 'Red Gradient',
          },
          {
            value: SOLID_BLACK_COLOR,
            label: 'Black (Solid)',
          },
        ],
      },
      defaultValue: PIPE_COLOR_GRADIENT_KEY,
      category: ['Pipes'], // Assign it to a category, like 'Pipes' or a new one
    });

  return builder;
};