// src/SimplePanel.tsx
import React, { useEffect, useState, useCallback, SyntheticEvent } from 'react';
import { PanelProps } from '@grafana/data';
// Imported necessary types from 'react-rnd' (excluding ResizeDirection)
import { Rnd, ResizableDelta, Position } from 'react-rnd';
// Explicitly import DraggableData and DraggableEvent from 'react-draggable'
import { DraggableData, DraggableEvent } from 'react-draggable';
// Manually defining ResizeDirection type here as a workaround
type ResizeDirection = 'left' | 'right' | 'top' | 'bottom' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

import { SimpleOptions, Connection } from '../types';
import { Button } from '@grafana/ui';

interface Props extends PanelProps<SimpleOptions> {}

// --- PIPE COLORS AND GRADIENT CONSTANTS ---
// Default Blue Gradient
export const PIPE_COLOR_GRADIENT_TOP_BOTTOM = "#183277";
export const PIPE_COLOR_GRADIENT_MIDDLE = "#6F7EA4";
export const PIPE_COLOR_GRADIENT_KEY = "gradient_blue"; // Renamed for clarity

// Yellow Gradient
export const PIPE_COLOR_YELLOW_TOP_BOTTOM = "#959013";
export const PIPE_COLOR_YELLOW_MIDDLE = "#D0CA3D";
export const PIPE_COLOR_YELLOW_GRADIENT_KEY = "gradient_yellow";

// Green Gradient
export const PIPE_COLOR_GREEN_TOP_BOTTOM = "#257C28";
export const PIPE_COLOR_GREEN_MIDDLE = "#8BC78D";
export const PIPE_COLOR_GREEN_GRADIENT_KEY = "gradient_green";

// Red Gradient
export const PIPE_COLOR_RED_TOP_BOTTOM = "#710D0D";
export const PIPE_COLOR_RED_MIDDLE = "#C35656";
export const PIPE_COLOR_RED_GRADIENT_KEY = "gradient_red";

// Solid Black
export const SOLID_BLACK_COLOR = "#000000";

// Map to easily get gradient colors by their key
const GRADIENT_COLOR_MAP: { [key: string]: { topBottom: string; middle: string } } = {
  [PIPE_COLOR_GRADIENT_KEY]: { topBottom: PIPE_COLOR_GRADIENT_TOP_BOTTOM, middle: PIPE_COLOR_GRADIENT_MIDDLE },
  [PIPE_COLOR_YELLOW_GRADIENT_KEY]: { topBottom: PIPE_COLOR_YELLOW_TOP_BOTTOM, middle: PIPE_COLOR_YELLOW_MIDDLE },
  [PIPE_COLOR_GREEN_GRADIENT_KEY]: { topBottom: PIPE_COLOR_GREEN_TOP_BOTTOM, middle: PIPE_COLOR_GREEN_MIDDLE },
  [PIPE_COLOR_RED_GRADIENT_KEY]: { topBottom: PIPE_COLOR_RED_TOP_BOTTOM, middle: PIPE_COLOR_RED_MIDDLE },
};
// --- END PIPE COLOR CONSTANTS ---


// --- NEW CONSTANTS FOR SOLID POLYGON ARROW DIMENSIONS ---
const ARROW_POLY_STEM_LENGTH = 20;
const ARROW_POLY_HEAD_LENGTH = 10;
const ARROW_POLY_STEM_WIDTH = 6;
const ARROW_POLY_HEAD_BASE_WIDTH = 12;

const ARROW_POLY_TOTAL_VISUAL_LENGTH = ARROW_POLY_STEM_LENGTH + ARROW_POLY_HEAD_LENGTH;
// --- END NEW ARROW CONSTANTS ---

// --- NEW CONSTANT FOR ARROW-NODE SEPARATION ---
const ARROW_NODE_CLEARANCE = 20;
// --- END NEW CONSTANT ---


export const SimplePanel: React.FC<Props> = ({ options, width, height, onOptionsChange }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null); // For node selection
  const [selectedConnectionIndex, setSelectedConnectionIndex] = useState<number | null>(null); // For pipe selection
  const [pendingConnectionIndex, setPendingConnectionIndex] = useState<number | null>(null);
  const [hoveredPipeIndex, setHoveredPipeIndex] = useState<number | null>(null);

  const pipeThickness = 13; // Thickness of the pipe
  const halfThickness = pipeThickness / 2; // Half thickness for calculations

  const nodeBorderColor = '#007bff'; // Color of the node border
  const nodeBorderWidth = '2px'; // Width of the node border
  const nodeShadowColor = 'rgba(0, 123, 255, 0.4)'; // Color of the node shadow
  const nodeShadowBlur = '12px'; // Blur radius of the node shadow

  const maxArrowsPerPipe = 5; // Maximum number of arrows to draw per pipe

  // --- CSS Animation Injection for Blinking Arrows ---
  useEffect(() => {
    if (!document.getElementById('arrow-blink-style')) {
      const styleTag = document.createElement('style');
      styleTag.id = 'arrow-blink-style';

      const blinkCycleDuration = '1s'; // Total duration for one blink cycle
      const halfBlinkCycleDuration = '0.5s'; // Half duration for the blink effect

      styleTag.innerHTML = `
        @keyframes blink-opacity {
          0% { opacity: 0; }
          25% { opacity: 1; }
          75% { opacity: 1; }
          100% { opacity: 0; }
        }

        .arrow-odd {
          animation: blink-opacity ${blinkCycleDuration} linear infinite;
          animation-delay: 0s;
        }

        .arrow-even {
          animation: blink-opacity ${blinkCycleDuration} linear infinite;
          animation-delay: -${halfBlinkCycleDuration};
        }
      `;
      document.head.appendChild(styleTag);
    }
  }, []);

  // --- Helper function for node deletion logic (used by Delete key only now) ---
  const deleteNode = useCallback((nodeIndexToDelete: number) => {
    if (nodeIndexToDelete === null || nodeIndexToDelete < 0 || nodeIndexToDelete >= options.fileData.length) {
      return;
    }

    const newFileData = [...options.fileData];
    const newSizes = [...(options.sizes || [])];
    const newBlendModes = [...(options.blendModes || [])];
    const currentPositions = [...(options.positions || [])]; // Make a copy here

    newFileData.splice(nodeIndexToDelete, 1);
    currentPositions.splice(nodeIndexToDelete, 1);
    newSizes.splice(nodeIndexToDelete, 1);
    newBlendModes.splice(nodeIndexToDelete, 1);

    const updatedConnections = (options.connections || [])
      .filter(conn => conn.from !== nodeIndexToDelete && conn.to !== nodeIndexToDelete)
      .map(conn => ({
        from: conn.from > nodeIndexToDelete ? conn.from - 1 : conn.from,
        to: conn.to > nodeIndexToDelete ? conn.to - 1 : conn.to,
        animated: conn.animated,
        color: conn.color,
      }));

    onOptionsChange({
      ...options,
      fileData: newFileData,
      positions: currentPositions,
      sizes: newSizes,
      blendModes: newBlendModes,
      connections: updatedConnections,
    });

    setSelectedIndex(null); // Deselect after deletion
  }, [options, onOptionsChange]);

  // --- Helper function for pipe deletion logic ---
  const deletePipe = useCallback((pipeIndexToDelete: number) => {
    if (pipeIndexToDelete === null || pipeIndexToDelete < 0 || pipeIndexToDelete >= (options.connections || []).length) {
        return;
    }

    const updatedConnections = [...(options.connections || [])];
    updatedConnections.splice(pipeIndexToDelete, 1);

    onOptionsChange({
        ...options,
        connections: updatedConnections,
    });
    setSelectedConnectionIndex(null); // Deselect after deletion
  }, [options, onOptionsChange]);


  // --- Keydown handler (for Delete key node/pipe deletion) ---
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Prioritize node deletion if a node is selected
      if (selectedIndex !== null) {
        if (e.key === 'Delete') {
          e.preventDefault();
          deleteNode(selectedIndex);
          return;
        }

        const step = e.shiftKey ? 20 : 10;
        const currentPositions = [...(options.positions || [])];
        if (!currentPositions[selectedIndex]) return; // Should not happen if selectedIndex is valid

        const pos = { ...currentPositions[selectedIndex] };

        switch (e.key) {
          case 'ArrowUp':
            e.preventDefault();
            pos.y -= step;
            break;
          case 'ArrowDown':
            e.preventDefault();
            pos.y += step;
            break;
          case 'ArrowLeft':
            e.preventDefault();
            pos.x -= step;
            break;
            case 'ArrowRight':
            e.preventDefault();
            pos.x += step;
            break;
          default:
            return;
        }

        currentPositions[selectedIndex] = pos;
        onOptionsChange({ ...options, positions: currentPositions });
      }
      // If no node is selected, check for pipe deletion
      else if (selectedConnectionIndex !== null) {
        if (e.key === 'Delete') {
          e.preventDefault();
          deletePipe(selectedConnectionIndex);
          return;
        }
      }
    },
    [selectedIndex, selectedConnectionIndex, options, onOptionsChange, deleteNode, deletePipe] // Added deletePipe to dependencies
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!options.fileData || options.fileData.length === 0) {
    return <div style={{ width, height }}>No images uploaded</div>;
  }

  // This handler will *only* prevent the browser's context menu.
  // Pipe deletion is handled by selection + Delete key.
  const handleRightClickOnSVG = (e: React.MouseEvent<SVGSVGElement>) => {
    e.preventDefault();
    // No pipe deletion logic here anymore
  };

  const getLineRectangleIntersection = (
    rectX: number, rectY: number, rectWidth: number, rectHeight: number,
    targetX: number, targetY: number
  ) => {
    const rectCenterX = rectX + rectWidth / 2;
    const rectCenterY = rectY + rectHeight / 2;

    const dx = targetX - rectCenterX;
    const dy = targetY - rectCenterY;

    if (dx === 0 && dy === 0) {
        return { x: rectCenterX, y: rectCenterY };
    }

    let t = Infinity;
    let intersectX: number | undefined, intersectY: number | undefined;

    if (dx !== 0) {
        const t1 = (rectX - rectCenterX) / dx;
        const y1 = rectCenterY + t1 * dy;
        if (t1 >= 0 && y1 >= rectY && y1 <= rectY + rectHeight) {
            t = t1;
            intersectX = rectX;
            intersectY = y1;
        }
    }

    if (dx !== 0) {
        const t2 = (rectX + rectWidth - rectCenterX) / dx;
        const y2 = rectCenterY + t2 * dy;
        if (t2 >= 0 && y2 >= rectY && y2 <= rectY + rectHeight && t2 < t) {
            t = t2;
            intersectX = rectX + rectWidth;
            intersectY = y2;
        }
    }

    if (dy !== 0) {
        const t3 = (rectY - rectCenterY) / dy;
        const x3 = rectCenterX + t3 * dx;
        if (t3 >= 0 && x3 >= rectX && x3 <= rectX + rectWidth && t3 < t) {
            t = t3;
            intersectX = x3;
            intersectY = rectY;
        }
    }

    if (dy !== 0) {
        const t4 = (rectY + rectHeight - rectCenterY) / dy;
        const x4 = rectCenterX + t4 * dx;
        if (t4 >= 0 && x4 >= rectX && x4 <= rectX + rectWidth && t4 < t) {
            t = t4;
            intersectX = x4;
            intersectY = rectY + rectHeight;
        }
    }

    if (t === Infinity) {
        return { x: rectCenterX, y: rectCenterY };
    }

    return { x: intersectX!, y: intersectY! };
  };

  const getAdjustedConnectionPoints = (
    fromRectX: number, fromRectY: number, fromRectW: number, fromRectH: number,
    toRectX: number, toRectY: number, toRectW: number, toRectH: number
  ) => {
    const fromCenterX = fromRectX + fromRectW / 2;
    const fromCenterY = fromRectY + fromRectH / 2;
    const toCenterX = toRectX + toRectW / 2;
    const toCenterY = toRectY + toRectH / 2;

    const startPoint = getLineRectangleIntersection(
      fromRectX, fromRectY, fromRectW, fromRectH,
      toCenterX, toCenterY
    );

    const endPoint = getLineRectangleIntersection(
      toRectX, toRectY, toRectW, toRectH,
      fromCenterX, fromCenterY
    );

    return {
      startX: startPoint.x,
      startY: startPoint.y,
      endX: endPoint.x,
      endY: endPoint.y,
    };
  };

  // Helper to determine arrow color based on pipe color
  // MODIFIED: This function now always returns "red" for arrow color.
  const getArrowColor = (pipeColor: string) => {
      return "red"; // Always return red for arrows
  };

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000',
      }}
    >
      <svg
        style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 0 }}
        onContextMenu={handleRightClickOnSVG} // Prevents browser context menu
      >
        <defs>
          {/* Define dynamic linear gradients for each pipe that uses a gradient key */}
          {(options.connections || []).map((connection, i) => {
            const gradientColors = GRADIENT_COLOR_MAP[connection.color];
            if (!gradientColors) {
                return null; // Not a gradient pipe, no gradient def needed
            }

            const fromPos = options.positions?.[connection.from];
            const toPos = options.positions?.[connection.to];
            const fromSize = options.sizes?.[connection.from];
            const toSize = options.sizes?.[connection.to];

            if (!fromPos || !toPos || !fromSize || !toSize) return null;

            const { startX, startY, endX, endY } = getAdjustedConnectionPoints(
              fromPos.x, fromPos.y, fromSize.width, fromSize.height,
              toPos.x, toPos.y, toSize.width, toSize.height
            );

            const pipeLength = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));

            if (pipeLength === 0) return null;

            // Perpendicular vector for gradient direction (normalized and scaled by halfThickness)
            const pipeVecX = endX - startX;
            const pipeVecY = endY - startY;
            const perpVecX = -pipeVecY / pipeLength * halfThickness;
            const perpVecY = pipeVecX / pipeLength * halfThickness;

            // Define the gradient line endpoints, perpendicular to the pipe path
            const gradientX1 = (startX + endX) / 2 - perpVecX;
            const gradientY1 = (startY + endY) / 2 - perpVecY;
            const gradientX2 = (startX + endX) / 2 + perpVecX;
            const gradientY2 = (startY + endY) / 2 + perpVecY;

            return (
              <linearGradient
                key={`pipeGradient-${i}`}
                id={`pipeGradient-${i}`}
                x1={gradientX1} y1={gradientY1} x2={gradientX2} y2={gradientY2}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={gradientColors.topBottom} />
                <stop offset="50%" stopColor={gradientColors.middle} />
                <stop offset="100%" stopColor={gradientColors.topBottom} />
              </linearGradient>
            );
          })}
        </defs>

        {(options.connections || []).map((connection, i) => {
          const fromPos = options.positions?.[connection.from];
          const toPos = options.positions?.[connection.to];
          const fromSize = options.sizes?.[connection.from];
          const toSize = options.sizes?.[connection.to];

          if (!fromPos || !toPos || !fromSize || !toSize) return null;

          const { startX, startY, endX, endY } = getAdjustedConnectionPoints(
            fromPos.x, fromPos.y, fromSize.width, fromSize.height,
            toPos.x, toPos.y, toSize.width, toSize.height
          );

          const pipeLength = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));

          if (pipeLength < 1) return null;

          // Calculate the angle of the pipe segment for rotation
          const angleRad = Math.atan2(endY - startY, endX - startX);
          const dx = halfThickness * Math.sin(angleRad);
          const dy = halfThickness * Math.cos(angleRad);

          // Points for the pipe path (rectangle)
          const p1x = startX - dx;
          const p1y = startY + dy;
          const p2x = startX + dx;
          const p2y = startY - dy;
          const p3x = endX + dx;
          const p3y = endY - dy;
          const p4x = endX - dx;
          const p4y = endY + dy;

          // Determine stroke based on selection priority, then hover
          const strokeColor = selectedConnectionIndex === i ? 'lime' : (hoveredPipeIndex === i ? 'yellow' : 'none');
          const strokeWidth = (selectedConnectionIndex === i || hoveredPipeIndex === i) ? 2 : 0;

          // Determine pipe fill based on whether it's a gradient key or a solid color
          const pipeFill = GRADIENT_COLOR_MAP[connection.color] ? `url(#pipeGradient-${i})` : connection.color;
          const arrowColor = getArrowColor(connection.color); // This will now always be "red" due to getArrowColor function

          const arrows = [];

          if (connection.animated) {
            const totalBufferAtEachEnd = ARROW_POLY_TOTAL_VISUAL_LENGTH / 2 + ARROW_NODE_CLEARANCE;
            const effectivePipeLengthForArrows = pipeLength - (totalBufferAtEachEnd * 2);

            if (effectivePipeLengthForArrows > 0) {
                const numArrowsToDraw = Math.min(maxArrowsPerPipe, Math.floor(effectivePipeLengthForArrows / (ARROW_POLY_TOTAL_VISUAL_LENGTH * 1.5)));

                let actualArrowSpacing = 0;
                if (numArrowsToDraw > 1) {
                  actualArrowSpacing = effectivePipeLengthForArrows / (numArrowsToDraw - 1);
                } else if (numArrowsToDraw === 1) {
                  actualArrowSpacing = effectivePipeLengthForArrows / 2;
                } else {
                  actualArrowSpacing = 0;
                }

                for (let arrowCount = 0; arrowCount < numArrowsToDraw; arrowCount++) {
                  const distAlongPipe = totalBufferAtEachEnd + (arrowCount * actualArrowSpacing);

                  if (distAlongPipe + ARROW_POLY_TOTAL_VISUAL_LENGTH > pipeLength - totalBufferAtEachEnd) {
                      break;
                  }

                  const arrowPolygonStartX = startX + (distAlongPipe / pipeLength) * (endX - startX);
                  const arrowPolygonStartY = startY + (distAlongPipe / pipeLength) * (endY - startY);

                  const relativePoints = [
                    { x: 0,                                 y: -ARROW_POLY_STEM_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,            y: -ARROW_POLY_STEM_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,            y: -ARROW_POLY_HEAD_BASE_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH + ARROW_POLY_HEAD_LENGTH, y: 0 },
                    { x: ARROW_POLY_STEM_LENGTH,            y: ARROW_POLY_HEAD_BASE_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,            y: ARROW_POLY_STEM_WIDTH / 2 },
                    { x: 0,                                 y: ARROW_POLY_STEM_WIDTH / 2 },
                  ];

                  let transformedPointsString = '';
                  for (const p_rel of relativePoints) {
                    const p_abs_x = arrowPolygonStartX + p_rel.x * Math.cos(angleRad) - p_rel.y * Math.sin(angleRad);
                    const p_abs_y = arrowPolygonStartY + p_rel.x * Math.sin(angleRad) + p_rel.y * Math.cos(angleRad);
                    transformedPointsString += `${p_abs_x},${p_abs_y} `;
                  }
                  transformedPointsString = transformedPointsString.trim();

                  const blinkClass = (arrowCount % 2 === 0) ? 'arrow-odd' : 'arrow-even';

                  arrows.push(
                    <polygon
                      key={`arrow-poly-${i}-${arrowCount}`}
                      points={transformedPointsString}
                      fill={arrowColor}
                      className={blinkClass}
                    />
                  );
                }
            }
          }

          return (
            <React.Fragment key={i}>
              <path
                d={`M${p1x},${p1y} L${p2x},${p2y} L${p3x},${p3y} L${p4x},${p4y} Z`}
                fill={pipeFill}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                onMouseEnter={() => setHoveredPipeIndex(i)}
                onMouseLeave={() => setHoveredPipeIndex(null)}
                onClick={() => {
                  setSelectedConnectionIndex(i); // Select this pipe
                  setSelectedIndex(null); // Deselect any node
                }}
                style={{ cursor: 'pointer' }}
              />

              {arrows}
            </React.Fragment>
          );
        })}
      </svg>

      <Button
        size="sm"
        onClick={() => onOptionsChange({ ...options, connections: [] })}
        style={{ position: 'absolute', top: 10, right: 10, zIndex: 2 }}
      >
        Clear All Connections
      </Button>

      {/* Removed "Delete Selected Pipe" button as per user request */}

      {options.fileData.map((url, index) => {
        const pos = options.positions?.[index] || { x: 50, y: 50 };
        const size = options.sizes?.[index] || { width: 150, height: 150 };
        const blendMode = options.blendModes?.[index] || 'normal';

        return (
          <Rnd
            key={index}
            size={{ width: size.width, height: size.height }}
            position={{ x: pos.x, y: pos.y }}
            bounds="parent"
            onDragStop={(e: DraggableEvent, d: DraggableData) => {
              const newPositions = [...(options.positions || [])];
              newPositions[index] = { x: d.x, y: d.y };
              onOptionsChange({ ...options, positions: newPositions });
            }}
            onResizeStop={(e: MouseEvent | TouchEvent, direction: ResizeDirection, ref: HTMLElement, delta: ResizableDelta, position: Position) => {
              const newSizes = [...(options.sizes || [])];
              newSizes[index] = {
                width: ref.offsetWidth,
                height: ref.offsetHeight,
              };
              const newPositions = [...(options.positions || [])];
              newPositions[index] = position;
              onOptionsChange({ ...options, sizes: newSizes, positions: newPositions });
            }}
            onClick={() => {
              if (pendingConnectionIndex === null) {
                setPendingConnectionIndex(index);
              } else if (pendingConnectionIndex !== index) {
                const newConnections: Connection[] = [...(options.connections || [])];
                newConnections.push({
                  from: pendingConnectionIndex,
                  to: index,
                  animated: false,
                  color: options.defaultPipeColor,
                });
                onOptionsChange({ ...options, connections: newConnections });
                setPendingConnectionIndex(null);
              }
              setSelectedIndex(index); // Select this node
              setSelectedConnectionIndex(null); // Deselect any pipe
            }}
            // NO onContextMenu handler here, so images won't be deleted on right-click
            style={{
              border: `${nodeBorderWidth} solid ${nodeBorderColor}`,
              backgroundColor: 'black',
              borderRadius: '8px',
              boxShadow: `0 0 ${nodeShadowBlur} ${nodeShadowColor}`,
              zIndex: 1, // Nodes are above pipes
              ...(selectedIndex === index && { outline: '2px solid yellow' }) // Node selected feedback
            }}
          >
            <img
              src={url}
              alt={`Uploaded ${index}`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                borderRadius: '8px',
                userSelect: 'none',
                pointerEvents: 'none', // Image doesn't capture mouse events, passes to Rnd
                opacity: 0.9,
                mixBlendMode: blendMode as React.CSSProperties['mixBlendMode'],
              }}
            />
          </Rnd>
        );
      })}
    </div>
  );
};