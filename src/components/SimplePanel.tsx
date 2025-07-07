import { Button } from '@grafana/ui';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { PanelProps } from '@grafana/data';
import { Rnd, ResizableDelta, Position } from 'react-rnd';
import { DraggableData, DraggableEvent } from 'react-draggable';
import Draggable from 'react-draggable';
import { SimpleOptions, Connection } from '../types'; // Ensure 'Connection' and 'SimpleOptions' are imported

type ResizeDirection = 'left' | 'right' | 'top' | 'bottom' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export const PIPE_COLOR_GRADIENT_TOP_BOTTOM = "#183277";
export const PIPE_COLOR_GRADIENT_MIDDLE = "#6F7EA4";
export const PIPE_COLOR_GRADIENT_KEY = "gradient_blue";

export const PIPE_COLOR_YELLOW_TOP_BOTTOM = "#959013";
export const PIPE_COLOR_YELLOW_MIDDLE = "#D0CA3D";
export const PIPE_COLOR_YELLOW_GRADIENT_KEY = "gradient_yellow";

export const PIPE_COLOR_GREEN_TOP_BOTTOM = "#257C28";
export const PIPE_COLOR_GREEN_MIDDLE = "#8BC78D";
export const PIPE_COLOR_GREEN_GRADIENT_KEY = "gradient_green";

export const PIPE_COLOR_RED_TOP_BOTTOM = "#710D0D";
export const PIPE_COLOR_RED_MIDDLE = "#C35656";
export const PIPE_COLOR_RED_GRADIENT_KEY = "gradient_red";

export const PIPE_COLOR_GREY_TOP_BOTTOM = "#4B4B4B";
export const PIPE_COLOR_GREY_MIDDLE = "#A9A9A9";
export const PIPE_COLOR_GREY_GRADIENT_KEY = "gradient_grey";

export const SOLID_BLACK_COLOR = "#000000";

const GRADIENT_COLOR_MAP: { [key: string]: { topBottom: string; middle: string } } = {
  [PIPE_COLOR_GRADIENT_KEY]: { topBottom: PIPE_COLOR_GRADIENT_TOP_BOTTOM, middle: PIPE_COLOR_GRADIENT_MIDDLE },
  [PIPE_COLOR_YELLOW_GRADIENT_KEY]: { topBottom: PIPE_COLOR_YELLOW_TOP_BOTTOM, middle: PIPE_COLOR_YELLOW_MIDDLE },
  [PIPE_COLOR_GREEN_GRADIENT_KEY]: { topBottom: PIPE_COLOR_GREEN_TOP_BOTTOM, middle: PIPE_COLOR_GREEN_MIDDLE },
  [PIPE_COLOR_RED_GRADIENT_KEY]: { topBottom: PIPE_COLOR_RED_TOP_BOTTOM, middle: PIPE_COLOR_RED_MIDDLE },
  [PIPE_COLOR_GREY_GRADIENT_KEY]: { topBottom: PIPE_COLOR_GREY_TOP_BOTTOM, middle: PIPE_COLOR_GREY_MIDDLE },
};

const ARROW_POLY_STEM_LENGTH = 20;
const ARROW_POLY_HEAD_LENGTH = 10;
const ARROW_POLY_STEM_WIDTH = 6;
const ARROW_POLY_HEAD_BASE_WIDTH = 12;

const ARROW_POLY_TOTAL_VISUAL_LENGTH = ARROW_POLY_STEM_LENGTH + ARROW_POLY_HEAD_LENGTH;

const ARROW_NODE_CLEARANCE = 20;

type IntersectionResult = {
  x: number;
  y: number;
  face: 'top' | 'bottom' | 'left' | 'right' | null;
};

interface Props extends PanelProps<SimpleOptions> {}

export const SimplePanel: React.FC<Props> = ({ options, width, height, onOptionsChange }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedConnectionIndex, setSelectedConnectionIndex] = useState<number | null>(null);
  const [pendingConnectionIndex, setPendingConnectionIndex] = useState<number | null>(null);
  const [hoveredPipeIndex, setHoveredPipeIndex] = useState<number | null>(null);

  // --- NEW LOCAL STATE FOR IMAGE DISPLAY SIZES ---
  const [imageDisplaySizes, setImageDisplaySizes] = useState<Array<{ width: number; height: number }>>([]);
  // --- END NEW LOCAL STATE ---

  const pipeOffsetGap = 8;

  const maxArrowsPerPipe = 5;

  const pipePropertiesRef = useRef<HTMLDivElement>(null);

  // Initialize imageDisplaySizes from options.sizes when component mounts or options.fileData changes
  useEffect(() => {
    if (options.fileData && options.fileData.length > 0) {
      const initialSizes = options.fileData.map((_, index) => {
        const storedSize = options.sizes?.[index];
        // If there's a stored size, use it. Otherwise, default.
        return storedSize || { width: 150, height: 150 }; // Match default Rnd size
      });
      setImageDisplaySizes(initialSizes);
    } else {
      setImageDisplaySizes([]); // Clear if no images
    }
  }, [options.fileData, options.sizes]); // Depend on fileData and sizes to re-initialize

  useEffect(() => {
    if (!document.getElementById('arrow-blink-style')) {
      const styleTag = document.createElement('style');
      styleTag.id = 'arrow-blink-style';

      const blinkCycleDuration = '1s';
      const halfBlinkCycleDuration = '0.5s';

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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectedConnectionIndex === null ||
          (pipePropertiesRef.current && pipePropertiesRef.current.contains(event.target as Node))) {
        return;
      }

      const target = event.target as HTMLElement;
      const isClickOnPipeElement = target.tagName.toLowerCase() === 'path' && target.closest('svg');

      if (!isClickOnPipeElement) {
        setSelectedConnectionIndex(null);
        setSelectedIndex(null);
      }
    };

    if (selectedConnectionIndex !== null) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [selectedConnectionIndex, setSelectedIndex]);

  const updateConnection = useCallback((index: number, updates: Partial<Connection>) => {
    const newConnections = [...(options.connections || [])];
    if (newConnections[index]) {
      newConnections[index] = { ...newConnections[index], ...updates };
      onOptionsChange({ ...options, connections: newConnections });
    }
  }, [options, onOptionsChange]);

  const deleteNode = useCallback((nodeIndexToDelete: number) => {
    if (nodeIndexToDelete === null || nodeIndexToDelete < 0 || nodeIndexToDelete >= options.fileData.length) {
      return;
    }

    const newFileData = [...options.fileData];
    const newRndSizes = [...(options.sizes || [])]; // Rnd size array
    const newBlendModes = [...(options.blendModes || [])];
    const currentPositions = [...(options.positions || [])];

    // --- UPDATE LOCAL STATE FOR IMAGE DISPLAY SIZES ---
    const updatedImageDisplaySizes = [...imageDisplaySizes];
    updatedImageDisplaySizes.splice(nodeIndexToDelete, 1);
    setImageDisplaySizes(updatedImageDisplaySizes);
    // --- END UPDATE LOCAL STATE ---

    newFileData.splice(nodeIndexToDelete, 1);
    currentPositions.splice(nodeIndexToDelete, 1);
    newRndSizes.splice(nodeIndexToDelete, 1); // Splice Rnd size
    newBlendModes.splice(nodeIndexToDelete, 1);

    const updatedConnections = (options.connections || [])
      .filter(conn => conn.from !== nodeIndexToDelete && conn.to !== nodeIndexToDelete)
      .map(conn => ({
        from: conn.from > nodeIndexToDelete ? conn.from - 1 : conn.from,
        to: conn.to > nodeIndexToDelete ? conn.to - 1 : conn.to,
        animated: conn.animated,
        color: conn.color,
        thickness: conn.thickness,
        fromManualOffsetAlongFace: conn.fromManualOffsetAlongFace,
        toManualOffsetAlongFace: conn.toManualOffsetAlongFace,
      }));

    onOptionsChange({
      ...options,
      fileData: newFileData,
      positions: currentPositions,
      sizes: newRndSizes, // Update with new Rnd sizes
      blendModes: newBlendModes,
      connections: updatedConnections,
    });

    setSelectedIndex(null);
    setSelectedConnectionIndex(null);
  }, [options, onOptionsChange, imageDisplaySizes]); // Add imageDisplaySizes to deps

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
    setSelectedConnectionIndex(null);
  }, [options, onOptionsChange]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (selectedIndex !== null) {
        if (e.key === 'Delete') {
          e.preventDefault();
          deleteNode(selectedIndex);
          return;
        }

        const step = e.shiftKey ? 20 : 10;
        const currentPositions = [...(options.positions || [])];
        if (!currentPositions[selectedIndex]) return;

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
      } else if (selectedConnectionIndex !== null) {
        if (e.key === 'Delete') {
          e.preventDefault();
          deletePipe(selectedConnectionIndex);
          return;
        }
      }
    },
    [selectedIndex, selectedConnectionIndex, options, onOptionsChange, deleteNode, deletePipe]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!options.fileData || options.fileData.length === 0) {
    return (
      <div style={{ width, height, display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#888', backgroundColor: '#000' }}>
        No images uploaded. Use the panel editor to upload images.
      </div>
    );
  }

  const handleRightClickOnSVG = (e: React.MouseEvent<SVGSVGElement>) => {
    e.preventDefault();
  };

  const getLineRectangleIntersection = (
    rectX: number, rectY: number, rectWidth: number, rectHeight: number,
    targetX: number, targetY: number
  ): IntersectionResult => {
    const rectCenterX = rectX + rectWidth / 2;
    const rectCenterY = rectY + rectHeight / 2;

    const dx = targetX - rectCenterX;
    const dy = targetY - rectCenterY;

    if (dx === 0 && dy === 0) {
      return { x: rectCenterX, y: rectCenterY, face: null };
    }

    let t = Infinity;
    let intersectX: number | undefined, intersectY: number | undefined;
    let face: IntersectionResult['face'] = null;

    if (dx > 0) {
      const t_candidate = (rectX + rectWidth - rectCenterX) / dx;
      const y_candidate = rectCenterY + t_candidate * dy;
      if (t_candidate >= 0 && y_candidate >= rectY && y_candidate <= rectY + rectHeight) {
        if (t_candidate < t) {
          t = t_candidate;
          intersectX = rectX + rectWidth;
          intersectY = y_candidate;
          face = 'right';
        }
      }
    }

    if (dx < 0) {
      const t_candidate = (rectX - rectCenterX) / dx;
      const y_candidate = rectCenterY + t_candidate * dy;
      if (t_candidate >= 0 && y_candidate >= rectY && y_candidate <= rectY + rectHeight) {
        if (t_candidate < t) {
          t = t_candidate;
          intersectX = rectX;
          intersectY = y_candidate;
          face = 'left';
        }
      }
    }

    if (dy < 0) {
      const t_candidate = (rectY - rectCenterY) / dy;
      const x_candidate = rectCenterX + t_candidate * dx;
      if (t_candidate >= 0 && x_candidate >= rectX && x_candidate <= rectX + rectWidth) {
        if (t_candidate < t) {
          t = t_candidate;
          intersectX = x_candidate;
          intersectY = rectY;
          face = 'top';
        }
      }
    }

    if (dy > 0) {
      const t_candidate = (rectY + rectHeight - rectCenterY) / dy;
      const x_candidate = rectCenterX + t_candidate * dx;
      if (t_candidate >= 0 && x_candidate >= rectX && x_candidate <= rectX + rectWidth) {
        if (t_candidate < t) {
          t = t_candidate;
          intersectX = x_candidate;
          intersectY = rectY + rectHeight;
          face = 'bottom';
        }
      }
    }

    if (t === Infinity || intersectX === undefined || intersectY === undefined) {
      return { x: rectCenterX, y: rectCenterY, face: null };
    }

    return { x: intersectX, y: intersectY, face: face };
  };

  interface AdjustedPointsResult {
    fromPoint: IntersectionResult;
    toPoint: IntersectionResult;
  }

  const getAdjustedConnectionPoints = (
    fromRectX: number, fromRectY: number, fromRectW: number, fromRectH: number,
    toRectX: number, toRectY: number, toRectW: number, toRectH: number
  ): AdjustedPointsResult => {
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

    return { fromPoint: startPoint, toPoint: endPoint };
  };

  // MODIFIED: This function now always returns a default red color for arrows.
  const getArrowColor = (pipeColor: string) => {
    return "#FF0000"; // Always return red for arrows
  };

  interface CalculatedConnectionPoint {
    connectionIndex: number;
    nodeIndex: number;
    x: number;
    y: number;
    face: 'top' | 'bottom' | 'left' | 'right' | null;
    isStart: boolean;
    pipeThickness: number;
  }

  const finalConnectionPoints = new Map<string, { x: number; y: number }>();
  const allCalculatedPoints: CalculatedConnectionPoint[] = [];

  if (options.connections) {
    options.connections.forEach((connection, i) => {
      // Use Rnd sizes for connection points calculation
      const fromPos = options.positions?.[connection.from];
      const toPos = options.positions?.[connection.to];
      const fromRndSize = options.sizes?.[connection.from]; // Rnd size
      const toRndSize = options.sizes?.[connection.to]; // Rnd size

      if (!fromPos || !toPos || !fromRndSize || !toRndSize) return;

      const { fromPoint, toPoint } = getAdjustedConnectionPoints(
        fromPos.x, fromPos.y, fromRndSize.width, fromRndSize.height,
        toPos.x, toPos.y, toRndSize.width, toRndSize.height
      );

      const currentPipeThickness = connection.thickness || options.defaultPipeThickness || 13;

      allCalculatedPoints.push({
        connectionIndex: i,
        nodeIndex: connection.from,
        x: fromPoint.x,
        y: fromPoint.y,
        face: fromPoint.face,
        isStart: true,
        pipeThickness: currentPipeThickness,
      });

      allCalculatedPoints.push({
        connectionIndex: i,
        nodeIndex: connection.to,
        x: toPoint.x,
        y: toPoint.y,
        face: toPoint.face,
        isStart: false,
        pipeThickness: currentPipeThickness,
      });
    });

    const groupedPoints = new Map<number, Map<string, CalculatedConnectionPoint[]>>();

    allCalculatedPoints.forEach(p => {
      if (p.face === null) {
        const key = `${p.connectionIndex}-${p.isStart ? 'start' : 'end'}`;
        finalConnectionPoints.set(key, { x: p.x, y: p.y });
        return;
      }

      if (!groupedPoints.has(p.nodeIndex)) {
        groupedPoints.set(p.nodeIndex, new Map<string, CalculatedConnectionPoint[]>());
      }
      const nodeFaces = groupedPoints.get(p.nodeIndex)!;

      if (!nodeFaces.has(p.face)) {
        nodeFaces.set(p.face, []);
      }
      nodeFaces.get(p.face)!.push(p);
    });

    groupedPoints.forEach((nodeFacesMap) => {
      nodeFacesMap.forEach((pointsOnFace, face) => {
        if (face === 'top' || face === 'bottom') {
          pointsOnFace.sort((a, b) => a.x - b.x);
        } else {
          pointsOnFace.sort((a, b) => a.y - b.y);
        }

        const numPipes = pointsOnFace.length;
        if (numPipes === 0) return;

        pointsOnFace.forEach((p, indexInGroup) => {
            let newX = p.x;
            let newY = p.y;
            const currentPipeThickness = p.pipeThickness;

            const individualSegmentLength = currentPipeThickness + pipeOffsetGap;

            const groupTotalSpan = pointsOnFace.reduce((sum, current) => sum + current.pipeThickness + pipeOffsetGap, 0) - pipeOffsetGap;

            const autoOffsetAlongEdge = (indexInGroup * individualSegmentLength) - (groupTotalSpan / 2) + (currentPipeThickness / 2);

            if (face === 'top' || face === 'bottom') {
                newX = p.x + autoOffsetAlongEdge;
            } else {
                newY = p.y + autoOffsetAlongEdge;
            }

            const currentConnection = options.connections![p.connectionIndex];
            let manualOffset = 0;
            if (p.isStart) {
                manualOffset = currentConnection.fromManualOffsetAlongFace || 0;
            } else {
                manualOffset = currentConnection.toManualOffsetAlongFace || 0;
            }

            if (face === 'top' || face === 'bottom') {
                newX += manualOffset;
            } else {    
                newY += manualOffset;
            }

            const key = `${p.connectionIndex}-${p.isStart ? 'start' : 'end'}`;
            finalConnectionPoints.set(key, { x: newX, y: newY });
        });
      });
    });
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const newUrl = e.target?.result as string;

        const img = new Image();
        img.onload = () => {
          const naturalWidth = img.naturalWidth;
          const naturalHeight = img.naturalHeight;

          const MAX_INITIAL_SIZE = 200;
          const MIN_SIZE = 50;

          let calculatedImageWidth = naturalWidth;
          let calculatedImageHeight = naturalHeight;

          // Calculate image display size first
          if (naturalWidth > MAX_INITIAL_SIZE || naturalHeight > MAX_INITIAL_SIZE) {
            const aspectRatio = naturalWidth / naturalHeight;
            if (naturalWidth > naturalHeight) {
                calculatedImageWidth = MAX_INITIAL_SIZE;
                calculatedImageHeight = MAX_INITIAL_SIZE / aspectRatio;
            } else {
                calculatedImageHeight = MAX_INITIAL_SIZE;
                calculatedImageWidth = MAX_INITIAL_SIZE * aspectRatio;
            }
          }

          // Ensure minimum size for the image itself
          if (calculatedImageWidth < MIN_SIZE) calculatedImageWidth = MIN_SIZE;
          if (calculatedImageHeight < MIN_SIZE) calculatedImageHeight = MIN_SIZE;

          const newFileData = [...(options.fileData || []), newUrl];
          const newPositions = [...(options.positions || []), { x: 50, y: 50 }];

          // Rnd container size starts off same as image display size
          const newRndSizes = [...(options.sizes || []), { width: calculatedImageWidth, height: calculatedImageHeight }];

          // --- UPDATE LOCAL STATE FOR IMAGE DISPLAY SIZES ---
          const updatedImageDisplaySizes = [...imageDisplaySizes, { width: calculatedImageWidth, height: calculatedImageHeight }];
          setImageDisplaySizes(updatedImageDisplaySizes);
          // --- END UPDATE LOCAL STATE ---

          const newBlendModes = [...(options.blendModes || []), 'normal'];

          onOptionsChange({
            ...options,
            fileData: newFileData,
            positions: newPositions,
            sizes: newRndSizes, // Rnd container initial size
            blendModes: newBlendModes,
          });
        };
        img.src = newUrl;
      };
      reader.readAsDataURL(file);
    }
  };


  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000', // Black background for the panel
      }}
    >
      <svg
        style={{ position: 'absolute', width: '100%', height: '100%', zIndex: 0 }}
        onContextMenu={handleRightClickOnSVG}
      >
        <defs>
          {(options.connections || []).map((connection, i) => {
            const gradientColors = GRADIENT_COLOR_MAP[connection.color];
            if (!gradientColors) {
              // If it's not a gradient, and potentially a solid color like SOLID_BLACK_COLOR,
              // we don't need a linearGradient definition.
              return null;
            }
            const startPoint = finalConnectionPoints.get(`${i}-start`);
            const endPoint = finalConnectionPoints.get(`${i}-end`);

            if (!startPoint || !endPoint) return null;

            const pipeLength = Math.sqrt(Math.pow(endPoint.x - startPoint.x, 2) + Math.pow(endPoint.y - startPoint.y, 2));

            if (pipeLength === 0) return null;

            const currentPipeThickness = connection.thickness || options.defaultPipeThickness || 14;
            const currentHalfThickness = currentPipeThickness / 2;

            const pipeVecX = endPoint.x - startPoint.x;
            const pipeVecY = endPoint.y - startPoint.y;
            const perpVecX = -pipeVecY / pipeLength * currentHalfThickness;
            const perpVecY = pipeVecX / pipeLength * currentHalfThickness;

            const gradientX1 = (startPoint.x + endPoint.x) / 2 - perpVecX;
            const gradientY1 = (startPoint.y + endPoint.y) / 2 - perpVecY;
            const gradientX2 = (startPoint.x + endPoint.x) / 2 + perpVecX;
            const gradientY2 = (startPoint.y + endPoint.y) / 2 + perpVecY;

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
          const startPoint = finalConnectionPoints.get(`${i}-start`);
          const endPoint = finalConnectionPoints.get(`${i}-end`);

          if (!startPoint || !endPoint) return null;

          const startX = startPoint.x;
          const startY = startPoint.y;
          const endX = endPoint.x;
          const endY = endPoint.y;

          const pipeLength = Math.sqrt(Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2));

          if (pipeLength < 1) return null;

          const currentPipeThickness = connection.thickness || options.defaultPipeThickness || 13;
          const currentHalfThickness = currentPipeThickness / 2;

          const angleRad = Math.atan2(endY - startY, endX - startX);
          const dx = currentHalfThickness * Math.sin(angleRad);
          const dy = currentHalfThickness * Math.cos(angleRad);

          const p1x = startX - dx;
          const p1y = startY + dy;
          const p2x = startX + dx;
          // The calculation for p2y should subtract dy, not add. Corrected below.
          const p2y = startY - dy; // Corrected: startY - dy instead of startY + dy for p2y

          const p3x = endX + dx;
          const p3y = endY - dy;
          const p4x = endX - dx;
          const p4y = endY + dy;

          const strokeColor = selectedConnectionIndex === i ? 'lime' : (hoveredPipeIndex === i ? 'yellow' : 'none');
          const strokeWidth = (selectedConnectionIndex === i || hoveredPipeIndex === i) ? 2 : 0;

          const pipeFill = GRADIENT_COLOR_MAP[connection.color] ? `url(#pipeGradient-${i})` : connection.color;
          const arrowColor = getArrowColor(connection.color); // Now dynamically gets color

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
                    { x: 0,                   y: -ARROW_POLY_STEM_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,    y: -ARROW_POLY_STEM_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,    y: -ARROW_POLY_HEAD_BASE_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH + ARROW_POLY_HEAD_LENGTH, y: 0 },
                    { x: ARROW_POLY_STEM_LENGTH,    y: ARROW_POLY_HEAD_BASE_WIDTH / 2 },
                    { x: ARROW_POLY_STEM_LENGTH,    y: ARROW_POLY_STEM_WIDTH / 2 },
                    { x: 0,                   y: ARROW_POLY_STEM_WIDTH / 2 },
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
                  setSelectedConnectionIndex(i);
                  setSelectedIndex(null);
                }}
                style={{ cursor: 'pointer' }}
              />

              {arrows}

              {selectedConnectionIndex === i && (
                <>
                  <Draggable
                    position={{ x: startX, y: startY }}
                    onStop={(e: DraggableEvent, data: DraggableData) => {
                      const fromNodePos = options.positions?.[connection.from];
                      const fromNodeSize = options.sizes?.[connection.from]; // Rnd size
                      const toNodePos = options.positions?.[connection.to];
                      const toNodeSize = options.sizes?.[connection.to]; // Rnd size

                      if (!fromNodePos || !fromNodeSize || !toNodePos || !toNodeSize) return;

                      const originalFromPoint = getLineRectangleIntersection(
                          fromNodePos.x, fromNodePos.y, fromNodeSize.width, fromNodeSize.height,
                          toNodePos.x + toNodeSize.width / 2, toNodePos.y + toNodeSize.height / 2
                      );

                      const autoCalculatedFromPoint = allCalculatedPoints.find(
                        p => p.connectionIndex === i && p.isStart
                      );

                      if (originalFromPoint.face && autoCalculatedFromPoint) {
                          let newManualOffset = 0;
                          if (originalFromPoint.face === 'top' || originalFromPoint.face === 'bottom') {
                              newManualOffset = data.x - autoCalculatedFromPoint.x;
                          } else {
                              newManualOffset = data.y - autoCalculatedFromPoint.y;
                          }
                          updateConnection (i, { fromManualOffsetAlongFace: newManualOffset });
                      }
                    }}
                  >
                    <circle
                      cx="0" cy="0" r="8"
                      fill="cyan"
                      stroke="black"
                      strokeWidth="1"
                      style={{ cursor: 'grab' }}
                    />
                  </Draggable>

                  <Draggable
                    position={{ x: endX, y: endY }}
                    onStop={(e: DraggableEvent, data: DraggableData) => {
                      const fromNodePos = options.positions?.[connection.from];
                      const fromNodeSize = options.sizes?.[connection.from]; // Rnd size
                      const toNodePos = options.positions?.[connection.to];
                      const toNodeSize = options.sizes?.[connection.to]; // Rnd size

                      if (!fromNodePos || !fromNodeSize || !toNodePos || !toNodeSize) return;

                      const originalToPoint = getLineRectangleIntersection(
                          toNodePos.x, toNodePos.y, toNodeSize.width, toNodeSize.height,
                          fromNodePos.x + fromNodeSize.width / 2, fromNodePos.y + fromNodeSize.height / 2
                      );

                      const autoCalculatedToPoint = allCalculatedPoints.find(
                        p => p.connectionIndex === i && !p.isStart
                      );

                      if (originalToPoint.face && autoCalculatedToPoint) {
                          let newManualOffset = 0;
                          if (originalToPoint.face === 'top' || originalToPoint.face === 'bottom') {
                              newManualOffset = data.x - autoCalculatedToPoint.x;
                          } else {
                              newManualOffset = data.y - autoCalculatedToPoint.y;
                          }
                          updateConnection(i, { toManualOffsetAlongFace: newManualOffset });
                      }
                    }}
                  >
                    <circle
                      cx="0" cy="0" r="8"
                      fill="cyan"
                      stroke="black"
                      strokeWidth="1"
                      style={{ cursor: 'grab' }}
                    />
                  </Draggable>
                </>
              )}
            </React.Fragment>
          );
        })}
      </svg>

      <Button
        size="sm"
        onClick={() => {
            onOptionsChange({ ...options, connections: [], fileData: [], positions: [], sizes: [], blendModes: [] }); // Clear all relevant options
            setImageDisplaySizes([]); // Clear local state for images too
        }}
        style={{ position: 'absolute', top: 10, right: 10, zIndex: 100 }}
      >
        Clear All
      </Button>

      {selectedConnectionIndex !== null && options.connections?.[selectedConnectionIndex] && (
          <div
              ref={pipePropertiesRef}
              style={{
                  position: 'absolute',
                  top: 50,
                  right: 10,
                  zIndex: 100,
                  background: 'rgba(0,0,0,0.7)',
                  padding: '10px',
                  borderRadius: '5px',
                  color: 'white',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.3)'
              }}
          >
              <h4>Pipe {selectedConnectionIndex + 1} Properties</h4>
              <div>
                  <label>Thickness:</label>
                  <input
                      type="number"
                      value={options.connections[selectedConnectionIndex].thickness || options.defaultPipeThickness || 13}
                      onChange={(e) => {
                          const newThickness = parseFloat(e.target.value);
                          if (!isNaN(newThickness) && newThickness >= 1) {
                              updateConnection(selectedConnectionIndex, { thickness: newThickness });
                          }
                      }}
                      min="1"
                      step="1"
                      style={{ width: '60px', marginLeft: '5px' }}
                  />
              </div>
              <div style={{ marginTop: '10px' }}>
                  <label>Animated:</label>
                  <input
                      type="checkbox"
                      checked={options.connections[selectedConnectionIndex].animated || false}
                      onChange={(e) => {
                          updateConnection(selectedConnectionIndex, { animated: e.target.checked });
                      }}
                      style={{ marginLeft: '5px' }}
                  />
              </div>
              <div style={{ marginTop: '10px' }}>
                  <label>Color:</label>
                  <select
                      value={options.connections[selectedConnectionIndex].color || options.defaultPipeColor || PIPE_COLOR_GRADIENT_KEY}
                      onChange={(e) => {
                          updateConnection(selectedConnectionIndex, { color: e.target.value });
                      }}
                      style={{ marginLeft: '5px', background: '#333', color: 'white', border: '1px solid #555', borderRadius: '3px' }}
                  >
                      {Object.keys(GRADIENT_COLOR_MAP).map(key => (
                          <option key={key} value={key}>{key.replace('gradient_', '').toUpperCase()}</option>
                      ))}
                       <option value={SOLID_BLACK_COLOR}>BLACK</option>
                  </select>
              </div>
          </div>
      )}

      {options.fileData.map((url, index) => {
        const pos = options.positions?.[index] || { x: 50, y: 50 };
        // Use options.sizes for Rnd container dimensions
        const rndSize = options.sizes?.[index] || { width: 150, height: 150 }; // Default for Rnd container

        // --- Use LOCAL STATE for actual image dimensions ---
        // Provide a fallback to Rnd size if local state isn't populated (e.g. on first load)
        const currentImageDisplaySize = imageDisplaySizes[index] || rndSize;
        // --- END LOCAL STATE USAGE ---

        const blendMode = options.blendModes?.[index] || 'normal';

        return (
          <Rnd
            key={index}
            size={{ width: rndSize.width, height: rndSize.height }} // Rnd uses its own size
            position={{ x: pos.x, y: pos.y }}
            bounds="parent"
            onDragStop={(e: DraggableEvent, d: DraggableData) => {
              const newPositions = [...(options.positions || [])];
              newPositions[index] = { x: d.x, y: d.y };
              onOptionsChange({ ...options, positions: newPositions });
            }}
            onResizeStop={(e: MouseEvent | TouchEvent, direction: ResizeDirection, ref: HTMLElement, delta: ResizableDelta, position: Position) => {
              const newRndSizes = [...(options.sizes || [])];
              newRndSizes[index] = {
                width: ref.offsetWidth,
                height: ref.offsetHeight,
              };
              const newPositions = [...(options.positions || [])];
              newPositions[index] = position;
              // ONLY update Rnd sizes, imageDisplaySizes remain untouched
              onOptionsChange({ ...options, sizes: newRndSizes, positions: newPositions });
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
                  thickness: options.defaultPipeThickness || 13,
                  fromManualOffsetAlongFace: 0,
                  toManualOffsetAlongFace: 0,
                });
                onOptionsChange({ ...options, connections: newConnections });
                setPendingConnectionIndex(null);
              }
              setSelectedIndex(index);
              setSelectedConnectionIndex(null);
            }}
            style={{
              border: 'none',
              backgroundColor: 'transparent',
              borderRadius: '0px',
              boxShadow: 'none',
              zIndex: 10,
              overflow: 'hidden', // <--- IMPORTANT: This clips the image if Rnd is smaller
              display: 'flex', // Use flexbox to center the image if Rnd is larger
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <img
              src={url}
              alt={`Uploaded ${index}`}
              style={{
                width: currentImageDisplaySize.width, // <--- Image uses its own fixed width from local state
                height: currentImageDisplaySize.height, // <--- Image uses its own fixed height from local state
                // Removed objectFit: 'contain' and 100% width/height
                borderRadius: '0px',
                userSelect: 'none',
                pointerEvents: 'none',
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