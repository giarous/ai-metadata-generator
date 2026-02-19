import React from 'react';
import { ImageFile, ProcessingStatus } from '../types';
import { ImageCard } from './ImageCard';

interface ImageListProps {
  images: ImageFile[];
  onUpdateKeyword: (id: string, index: number, value: string) => void;
  onAddKeyword: (id: string, value: string) => void;
  onDeleteKeyword: (id: string, index: number) => void;
  onRegenerate: (id: string) => void;
}

export const ImageList: React.FC<ImageListProps> = ({
  images,
  onUpdateKeyword,
  onAddKeyword,
  onDeleteKeyword,
  onRegenerate
}) => {
  const processedImages = images.filter(img => img.status === ProcessingStatus.DONE);

  if (processedImages.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6 pt-10 pb-20">
      <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-3">
        <span className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm">{processedImages.length}</span>
        Generated Metadata Results
      </h3>
      <div className="grid gap-6">
        {processedImages.map(img => (
          <ImageCard
            key={img.id}
            image={img}
            onUpdateKeyword={onUpdateKeyword}
            onAddKeyword={onAddKeyword}
            onDeleteKeyword={onDeleteKeyword}
            onRegenerate={onRegenerate}
          />
        ))}
      </div>
    </div>
  );
};