// Import necessary modules from React and Grafana UI
import React, { useRef } from 'react';
import { Button } from '@grafana/ui';

// Define the props expected by this component
interface Props {
  // Array of image strings (in base64 format)
  value: string[];

  // Function to call when images are updated
  onChange: (value: string[]) => void;
}

// Define the SimpleEditor component
export const SimpleEditor: React.FC<Props> = ({
  value = [], // Default to empty array if no value provided
  onChange,
}) => {
  // Create a reference to the hidden file input element
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle when files are selected by the user
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files; // Get the selected files
    if (!files || files.length === 0) return; // Exit if no files selected

    // Convert FileList to an array
    const fileArray = Array.from(files);

    // Read each file as a base64 string using FileReader
    const readers = fileArray.map(file => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader(); // Create a new FileReader instance
        reader.onloadend = () => resolve(reader.result as string); // Resolve when done reading
        reader.onerror = reject; // Reject on error
        reader.readAsDataURL(file); // Read file as base64 string
      });
    });

    // Wait for all files to be read and then update the image list
    Promise.all(readers)
      .then(base64Images => {
        // Append new base64 images to existing value
        const updatedImages = [...value, ...base64Images];
        onChange(updatedImages); // Notify parent of updated images
      })
      .catch(err => {
        // Log any error encountered while reading files
        console.error('Error reading files:', err);
      });
  };

  return (
    <div>
      {/* Hidden file input to trigger with custom button */}
      <input
        type="file"
        ref={fileInputRef} // Connect ref to input element
        accept="image/*" // Accept only image files
        multiple // Allow selecting multiple images
        onChange={handleFileUpload} // Call handler on file selection
        style={{ display: 'none' }} // Hide input visually
      />

      {/* Button to trigger file selection */}
      <Button onClick={() => fileInputRef.current?.click()} size="md">
        Upload Images
      </Button>
    </div>
  );
};
