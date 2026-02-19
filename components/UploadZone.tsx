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
      className={`border-2 border-dashed rounded-lg p-6 flex flex-col sm:flex-row items-center justify-center gap-4 cursor-pointer transition-all group bg-white dark:bg-slate-800 ${
        isDragging 
          ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30' 
          : 'border-blue-400 dark:border-blue-600 hover:bg-blue-50/30 dark:hover:bg-blue-900/20'
      }`}
    >
      <i className={`fas fa-cloud-arrow-up text-blue-500 text-2xl transition-transform ${isDragging ? 'scale-110' : 'group-hover:scale-110'}`}></i>
      <div className="flex items-center gap-3">
        <span className="text-slate-500 dark:text-slate-400 font-medium text-sm">Drop files here or</span>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-md font-bold text-xs uppercase tracking-wider flex items-center gap-2 pointer-events-none shadow-sm hover:bg-blue-700 transition-colors">
          <i className="fas fa-folder-open"></i> Browse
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