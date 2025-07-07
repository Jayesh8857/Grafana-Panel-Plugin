// src/img/panel_options.ts
import { PanelOptionsEditorBuilder } from '@grafana/data';
import { SimpleOptions } from '../types';
import {
  PIPE_COLOR_GRADIENT_KEY,
  PIPE_COLOR_YELLOW_GRADIENT_KEY,
  PIPE_COLOR_GREEN_GRADIENT_KEY,
  PIPE_COLOR_RED_GRADIENT_KEY,
  SOLID_BLACK_COLOR,
  PIPE_COLOR_GREY_GRADIENT_KEY,
} from '../components/SimplePanel';

import { SimpleEditor } from '../components/SimpleEditor';
import { ConnectionAnimatorEditor } from '../components/ConnectionArrow';
import { Slider } from '@grafana/ui'; // Still needed for custom editors if you were using it elsewhere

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
    .addSelect({
      path: 'defaultPipeColor',
      name: 'Pipe Drawing Color',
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
          {
            value: PIPE_COLOR_GREY_GRADIENT_KEY,
            label: 'Grey Gradient',
          },
        ],
      },
      defaultValue: PIPE_COLOR_GRADIENT_KEY,
      category: ['Pipes'],
    })
    // CORRECTED: Add the Pipe Thickness Slider Input
    // .addSliderInput({
    //   path: 'pipeThickness', // This links to SimpleOptions.pipeThickness
    //   name: 'Pipe Thickness',
    //   defaultValue: 13, // Default thickness
    //   category: ['Pipes'], // Group it under the 'Pipes' category
    //   description: 'Adjust the visual thickness of the connection pipes.',
    //   settings: { // <--- THESE PROPERTIES MUST BE INSIDE 'settings'
    //     min: 1,           // Minimum allowed thickness
    //     max: 50,          // Maximum allowed thickness
    //     step: 1,          // Step increment for the slider
    //   }
    // });

  return builder;
};