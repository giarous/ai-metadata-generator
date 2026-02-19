import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { ImageFile, ProcessingStatus, AppSettings, ImageMetadata } from '../types';
import { generateMetadata } from '../services/geminiService';
import { generateMetadataOpenAI } from '../services/openaiService';
import { generateMetadataGrok } from '../services/grokService';
import { fileToBase64, resizeImage, getImageDimensions } from '../utils/fileUtils';

export const allModels = [
  { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Fast)', provider: 'gemini' },
  { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro (Detailed)', provider: 'gemini' },
  { id: 'gpt-4o', name: 'OpenAI GPT-4o', provider: 'openai' },
  { id: 'grok-2-vision-1212', name: 'Grok 2 Vision', provider: 'grok' }
];

export const useMetadataProcessor = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Track images ref for cleanup on unmount
  const imagesRef = useRef<ImageFile[]>([]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      imagesRef.current.forEach(img => {
        if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
  }, []);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFiles = useCallback(async (files: FileList) => {
    const newImages: ImageFile[] = await Promise.all(
      Array.from(files).map(async (file) => {
        const fullBase64 = await fileToBase64(file);
        const optimizedBase64 = await resizeImage(fullBase64);
        const dimensions = await getImageDimensions(file);
        
        return {
          id: Math.random().toString(36).substr(2, 9),
          file,
          previewUrl: URL.createObjectURL(file),
          base64: optimizedBase64,
          status: ProcessingStatus.PENDING,
          sizeFormatted: formatSize(file.size),
          dimensions: dimensions.width > 0 ? `${dimensions.width}x${dimensions.height}` : undefined,
          isSelected: false
        };
      })
    );
    setImages((prev) => [...prev, ...newImages]);
  }, []);

  const clearAllImages = useCallback(() => {
    imagesRef.current.forEach(img => {
      if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    setImages([]);
  }, []);

  const removeImage = useCallback((id: string) => {
    // 1. Perform side-effect using the ref BEFORE updating state
    const imgToRemove = imagesRef.current.find(img => img.id === id);
    if (imgToRemove && imgToRemove.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imgToRemove.previewUrl);
    }
    
    // 2. Pure state update
    setImages(prev => prev.filter(img => img.id !== id));
  }, []);

  // --- Selection Logic ---

  const toggleSelection = useCallback((id: string) => {
    setImages(prev => prev.map(img => 
      img.id === id ? { ...img, isSelected: !img.isSelected } : img
    ));
  }, []);

  const toggleSelectAll = useCallback(() => {
    setImages(prev => {
      const allSelected = prev.every(img => img.isSelected);
      return prev.map(img => ({ ...img, isSelected: !allSelected }));
    });
  }, []);

  const deleteSelected = useCallback(() => {
    // 1. Perform side-effect using the ref
    imagesRef.current.forEach(img => {
      if (img.isSelected && img.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    
    // 2. Pure state update
    setImages(prev => prev.filter(img => !img.isSelected));
  }, []);

  const updateSelectedImages = useCallback((updates: Partial<ImageFile>) => {
    setImages(prev => prev.map(img => 
      img.isSelected ? { ...img, ...updates } : img
    ));
  }, []);

  const selectedCount = useMemo(() => images.filter(i => i.isSelected).length, [images]);

  // --- Processing Logic ---

  const processQueue = async (settings: AppSettings, onlySelected: boolean = false) => {
    if (isProcessing) return;

    // Filter images: PENDING and (if onlySelected is true, match selection)
    const pendingImages = images.filter((img) => 
      img.status === ProcessingStatus.PENDING && (!onlySelected || img.isSelected)
    );

    if (pendingImages.length === 0) return;

    setIsProcessing(true);

    const MAX_CONCURRENT = 3;
    let currentIndex = 0;

    const worker = async () => {
      while (currentIndex < pendingImages.length) {
        const img = pendingImages[currentIndex];
        currentIndex++;

        setImages((prev) =>
          prev.map((i) => (i.id === img.id ? { ...i, status: ProcessingStatus.PROCESSING } : i))
        );

        try {
          let metadata: ImageMetadata;
          const modelInfo = allModels.find(m => m.id === settings.selectedModel);
          
          // Merge global settings with per-image overrides
          const effectiveSettings: AppSettings = {
            ...settings,
            theme: img.customTheme ? img.customTheme : settings.theme,
            includeKeywords: img.customIncludeKeywords 
              ? (settings.includeKeywords ? `${settings.includeKeywords}, ${img.customIncludeKeywords}` : img.customIncludeKeywords) 
              : settings.includeKeywords
          };
          
          // resizeImage returns a JPEG, so we must pass 'image/jpeg' to the APIs regardless of original file type
          // unless the API service handles conversion internally, but for safety with Gemini we send correct mime
          const mimeTypeForAI = 'image/jpeg';

          if (modelInfo?.provider === 'openai') {
            metadata = await generateMetadataOpenAI(img.base64, mimeTypeForAI, effectiveSettings);
          } else if (modelInfo?.provider === 'grok') {
            metadata = await generateMetadataGrok(img.base64, mimeTypeForAI, effectiveSettings);
          } else {
            metadata = await generateMetadata(img.base64, mimeTypeForAI, effectiveSettings);
          }
          
          // Fix: Do NOT revoke the blob URL here. 
          // We want to keep the high-quality blob for display instead of replacing it with the resized base64.
          // The blob URL will be cleaned up when the image is removed or the component unmounts.

          setImages((prev) =>
            prev.map((i) =>
              i.id === img.id ? { 
                ...i, 
                status: ProcessingStatus.DONE, 
                metadata,
                // Do not overwrite previewUrl here
              } : i
            )
          );
        } catch (error: any) {
          setImages((prev) =>
            prev.map((i) =>
              i.id === img.id
                ? { ...i, status: ProcessingStatus.ERROR, error: error.message || 'Failed to process' }
                : i
            )
          );
        }

        // Add a small breather before picking up the next image in the queue to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 500)); 
      }
    };

    const workerPromises = Array.from(
      { length: Math.min(MAX_CONCURRENT, pendingImages.length) }, 
      () => worker()
    );

    await Promise.all(workerPromises);
    setIsProcessing(false);
  };

  const addKeyword = (imgId: string, value: string) => {
    if (!value.trim()) return;
    setImages(prev => prev.map(img => {
      if (img.id === imgId && img.metadata) {
        return {
          ...img,
          metadata: {
            ...img.metadata,
            keywords: [...img.metadata.keywords, value.trim()]
          }
        };
      }
      return img;
    }));
  };

  const updateKeyword = (imgId: string, index: number, value: string) => {
    setImages(prev => prev.map(img => {
      if (img.id === imgId && img.metadata) {
        const newKeywords = [...img.metadata.keywords];
        newKeywords[index] = value;
        return {
          ...img,
          metadata: { ...img.metadata, keywords: newKeywords }
        };
      }
      return img;
    }));
  };

  const deleteKeyword = (imgId: string, index: number) => {
    setImages(prev => prev.map(img => {
      if (img.id === imgId && img.metadata) {
        return {
          ...img,
          metadata: {
            ...img.metadata,
            keywords: img.metadata.keywords.filter((_, i) => i !== index)
          }
        };
      }
      return img;
    }));
  };

  return {
    images,
    isProcessing,
    selectedCount,
    handleFiles,
    clearAllImages,
    removeImage,
    processQueue,
    addKeyword,
    updateKeyword,
    deleteKeyword,
    toggleSelection,
    toggleSelectAll,
    deleteSelected,
    updateSelectedImages
  };
};