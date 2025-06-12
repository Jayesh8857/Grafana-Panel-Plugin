// src/components/ConnectionAnimatorEditor.tsx
import React from 'react';
import { StandardEditorProps } from '@grafana/data';
import { Button, Field, Switch } from '@grafana/ui';
import { Connection, SimpleOptions } from '../types'; // Import Connection and SimpleOptions

// Define editor settings if needed (not strictly necessary for this example)
interface EditorSettings {}

// Props type for the custom editor:
// value: The data from 'options.connections' (an array of Connection objects)
// onChange: Function to update 'options.connections'
// context: Provides access to other panel options (useful for displaying node names)
type Props = StandardEditorProps<Connection[], EditorSettings, SimpleOptions>;

export const ConnectionAnimatorEditor: React.FC<Props> = ({ value, onChange, context }) => {
  const currentConnections = value || []; // The current array of connections
  
  // FIX: Access node names/indices from fileData safely by checking context.options
  const nodeNames = (context.options?.fileData || []).map((_, idx) => `Node ${idx + 1}`);

  const toggleAnimation = (index: number) => {
    const updatedConnections = [...currentConnections]; // Create a mutable copy
    if (updatedConnections[index]) {
      updatedConnections[index] = {
        ...updatedConnections[index], // Copy existing properties
        animated: !updatedConnections[index].animated, // Toggle the animated flag
      };
      onChange(updatedConnections); // Notify Grafana of the change
    }
  };

//   const animateAllPipes = () => {
//     const updatedConnections = currentConnections.map(c => ({...c, animated: true}));
//     onChange(updatedConnections);
//   };

//   const stopAllAnimations = () => {
//     const updatedConnections = currentConnections.map(c => ({...c, animated: false}));
//     onChange(updatedConnections);
//   };

  return (
    <div>
      <h3>Pipe Animation Settings</h3>
      {currentConnections.length === 0 ? (
        <p>No pipes defined yet. Create connections between images in the panel to configure animation here.</p>
      ) : (
        currentConnections.map((conn, index) => (
          <Field
            key={index}
            // Use nodeNames for clearer labels if available, otherwise fall back to raw indices
            label={`Pipe ${index + 1}: ${nodeNames[conn.from] || `Node ${conn.from + 1}`} to ${nodeNames[conn.to] || `Node ${conn.to + 1}`}`}
            //description={`Toggle animation for the pipe between Node ${conn.from + 1} and Node ${conn.to + 1}.`}
            htmlFor={`animation-switch-${index}`} // Good practice for accessibility
          >
            <Switch
              value={conn.animated}
              onChange={() => toggleAnimation(index)}
              label="w" // The label prop is usually sufficient
              // REMOVED: showLabel={true}
              id={`animation-switch-${index}`} // Connects to htmlFor
            />
          </Field>
        ))
      )}
      {currentConnections.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          {/* <Button onClick={animateAllPipes}>
            Animate All Pipes
          </Button> */}
          {/* <Button onClick={stopAllAnimations} variant="secondary" style={{ marginLeft: '8px' }}>
            Stop All Animations
          </Button> */}
        </div>
      )}
    </div>
  );
};