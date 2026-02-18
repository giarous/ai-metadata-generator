
import React, { useRef, useState } from 'react';

interface UploadZoneProps {
  onFilesSelected: (files: FileList) => void;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFilesSelected }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
    }
    // Reset input so same files can be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div 
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-lg p-12 flex flex-col items-center justify-center gap-6 cursor-pointer transition-all group bg-white ${
        isDragging 
          ? 'border-blue-600 bg-blue-50' 
          : 'border-blue-400 hover:bg-blue-50/30'
      }`}
    >
      <i className={`fas fa-plus text-blue-500 text-3xl transition-transform ${isDragging ? 'scale-125' : 'group-hover:scale-125'}`}></i>
      <div className="text-center space-y-1">
        <p className="text-slate-500">Drop or</p>
        <button className="bg-blue-600 text-white px-6 py-2 rounded-md font-semibold flex items-center gap-2 pointer-events-none">
          <i className="fas fa-folder-open"></i> Choose more files
        </button>
      </div>
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        multiple 
        accept="image/*" 
        onChange={handleFileInputChange} 
      />
    </div>
  );
};
