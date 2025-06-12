// src/types.ts
// Removed: import { PanelOptions } from '@grafana/data';
// Removed: extends PanelOptions

export interface SimpleOptions { // <--- NO 'extends PanelOptions' HERE
  fileData: string[];
  positions?: Array<{ x: number; y: number }>;
  sizes?: Array<{ width: number; height: number }>;
  blendModes?: string[];
  connections?: Connection[];
  defaultPipeColor: string;
}

export interface Connection {
  from: number;
  to: number;
  animated: boolean;
  color: string;
}