// src/types.ts

export interface SimpleOptions {
  fileData: string[]; // Base64 encoded image data
  positions?: Array<{ x: number; y: number }>; // Position of each node
  sizes?: Array<{ width: number; height: number }>; // Size of each node
  blendModes?: string[]; // Blend modes for each node
  connections?: Connection[];// Connections between nodes
  defaultPipeColor: string; // Default color for newly drawn pipes
  pipeThickness: number; // Thickness of the connection line - moved here and named consistently
  defaultPipeThickness?: number; // Default thickness for newly drawn pipes
}

export interface Connection {
  from: number; // Index of the source node
  to: number; // Index of the target node
  animated: boolean; // Whether the connection is animated
  color: string; // Color of the connection
  fromManualOffsetAlongFace?: number; // Manual offset for the source node along its face
  toManualOffsetAlongFace?: number;// Manual offset for the target node along its face
  thickness?: number; // Thickness of the connection line
}
