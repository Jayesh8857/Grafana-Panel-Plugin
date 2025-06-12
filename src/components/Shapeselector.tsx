// import React from 'react';
// import { Select } from '@grafana/ui';
// import { SelectableValue } from '@grafana/data';

// interface ShapeSelectorProps {
//   value?: string;
//   onChange: (value?: string) => void;
// }

// const shapeOptions: Array<SelectableValue<string>> = [
//   { label: 'None', value: '' },
//   { label: 'Rectangle', value: 'rectangle' },
//   { label: 'Ellipse', value: 'ellipse' },
//   { label: 'Line', value: 'line' },
// ];

// export const ShapeSelector: React.FC<ShapeSelectorProps> = ({ value, onChange }) => {
//   return (
//     <div>
//       <h5>Shape Toolbox</h5>
//       <Select
//         options={shapeOptions}
//         value={shapeOptions.find(opt => opt.value === value)}
//         onChange={e => onChange(e?.value)}
//       />
//     </div>
//   );
// };
