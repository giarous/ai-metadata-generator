import React, { useState } from 'react';
import { ImageFile, ProcessingStatus } from '../types';

interface ImageCardProps {
  image: ImageFile;
  onUpdateKeyword: (id: string, index: number, value: string) => void;
  onAddKeyword: (id: string, value: string) => void;
  onDeleteKeyword: (id: string, index: number) => void;
}

export const ImageCard: React.FC<ImageCardProps> = ({
  image,
  onUpdateKeyword,
  onAddKeyword,
  onDeleteKeyword
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [copied, setCopied] = useState(false);

  const handleStartEdit = (index: number, value: string) => {
    setEditingIndex(index);
    setEditValue(value);
  };

  const handleSaveEdit = (index: number) => {
    if (editValue.trim()) {
      onUpdateKeyword(image.id, index, editValue.trim());
    }
    setEditingIndex(null);
  };

  const handleKeyDownEdit = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter') {
      handleSaveEdit(index);
    } else if (e.key === 'Escape') {
      setEditingIndex(null);
    }
  };

  const handleAddNew = () => {
    if (newKeyword.trim()) {
      onAddKeyword(image.id, newKeyword.trim());
      setNewKeyword('');
    }
  };

  const handleKeyDownNew = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddNew();
    }
  };

  const handleCopyAll = () => {
    navigator.clipboard.writeText(image.metadata?.keywords.join(', ') || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Only render if processing is done and metadata exists
  if (image.status !== ProcessingStatus.DONE || !image.metadata) {
    return null;
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row gap-6 shadow-soft group hover:border-blue-300 transition-all">
      <div className="w-full md:w-64 h-48 bg-slate-50 rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center relative shrink-0">
        <img src={image.previewUrl} className="max-h-full max-w-full object-contain" alt={image.file.name} />
      </div>
      
      <div className="flex-1 space-y-6">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Optimized Title</label>
          <p className="font-bold text-slate-800 leading-tight">{image.metadata.title}</p>
        </div>

        <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
            <p className="text-sm text-slate-600 leading-relaxed">{image.metadata.description}</p>
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Keywords Management ({image.metadata.keywords.length})
            </label>
            <button 
              onClick={handleCopyAll} 
              className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${
                copied ? 'text-emerald-500' : 'text-blue-500 hover:underline'
              }`}
            >
              {copied ? <><i className="fas fa-check"></i> Copied!</> : 'Copy All'}
            </button>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {image.metadata.keywords.map((kw, idx) => (
              <div key={`${kw}-${idx}`} className="relative group/tag">
                {editingIndex === idx ? (
                  <input
                    autoFocus
                    type="text"
                    className="px-2 py-1 bg-white border border-blue-400 rounded text-[10px] font-bold text-blue-600 w-24 outline-none"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => handleSaveEdit(idx)}
                    onKeyDown={(e) => handleKeyDownEdit(e, idx)}
                  />
                ) : (
                  <span 
                    onClick={() => handleStartEdit(idx, kw)}
                    className="pl-2.5 pr-8 py-1 bg-slate-50 border border-slate-100 rounded text-[10px] font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-100 transition-all cursor-pointer flex items-center"
                  >
                    {kw}
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDeleteKeyword(image.id, idx); }}
                      className="absolute right-2 text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <i className="fas fa-times text-[8px]"></i>
                    </button>
                  </span>
                )}
              </div>
            ))}
            
            {/* Add New Tag Input */}
            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="+ Add tag"
                className="px-2.5 py-1 border border-dashed border-slate-200 rounded text-[10px] font-bold text-slate-400 focus:border-blue-300 focus:text-slate-600 outline-none w-20"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={handleKeyDownNew}
              />
              {newKeyword && (
                <button onClick={handleAddNew} className="text-blue-500 hover:text-blue-600">
                  <i className="fas fa-plus-circle text-xs"></i>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};