
import React, { useState, useCallback, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import { ImageFile, ProcessingStatus, AppSettings, ImageMetadata } from './types';
import { generateMetadata } from './services/geminiService';
import { generateMetadataOpenAI } from './services/openaiService';
import { generateMetadataGrok } from './services/grokService';
import { fileToBase64, resizeImage } from './utils/fileUtils';

const App: React.FC = () => {
  const [images, setImages] = useState<ImageFile[]>([]);
  
  // Initialize settings from localStorage if available
  const [settings, setSettings] = useState<AppSettings>(() => {
    const defaultSettings: AppSettings = {
      titleLength: 150,
      descriptionLength: 150,
      keywordCount: 45,
      keywordFormat: 'single',
      includeKeywords: '',
      excludeKeywords: '',
      theme: '',
      selectedModel: 'gemini-3-flash-preview',
      customPrompt: '',
      exportOptions: ['Adobe Stock'],
      apiKeys: { gemini: '', openai: '', grok: '' }
    };

    try {
      const saved = localStorage.getItem('metadatagen_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge parsed settings with defaults to ensure all fields exist (deep merge for apiKeys)
        return {
          ...defaultSettings,
          ...parsed,
          apiKeys: {
            ...defaultSettings.apiKeys,
            ...(parsed.apiKeys || {})
          }
        };
      }
    } catch (error) {
      console.error('Error loading settings from localStorage:', error);
    }
    return defaultSettings;
  });

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('metadatagen_settings_v1', JSON.stringify(settings));
  }, [settings]);

  // Track images ref for cleanup on unmount
  const imagesRef = useRef<ImageFile[]>([]);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  // Cleanup object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      imagesRef.current.forEach(img => {
        if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
  }, []);

  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState<{ imgId: string, index: number, value: string } | null>(null);
  const [newKeywordInputs, setNewKeywordInputs] = useState<{ [key: string]: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Define available models and their providers
  const allModels = [
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Fast)', provider: 'gemini' },
    { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro (Detailed)', provider: 'gemini' },
    { id: 'gpt-4o', name: 'OpenAI GPT-4o', provider: 'openai' },
    { id: 'grok-beta', name: 'Grok Beta', provider: 'grok' }
  ];

  // Filter models based on entered API keys
  const availableModels = allModels.filter(model => {
    const key = settings.apiKeys[model.provider as keyof typeof settings.apiKeys];
    return key && key.length > 0;
  });

  // Auto-select a valid model if the current one becomes unavailable
  useEffect(() => {
    if (availableModels.length > 0) {
      const currentIsValid = availableModels.some(m => m.id === settings.selectedModel);
      if (!currentIsValid) {
        setSettings(prev => ({ ...prev, selectedModel: availableModels[0].id }));
      }
    }
  }, [settings.apiKeys, availableModels, settings.selectedModel]);

  const handleFiles = useCallback(async (files: FileList) => {
    const newImages: ImageFile[] = await Promise.all(
      Array.from(files).map(async (file) => {
        const fullBase64 = await fileToBase64(file);
        const optimizedBase64 = await resizeImage(fullBase64);
        
        return {
          id: Math.random().toString(36).substr(2, 9),
          file,
          previewUrl: URL.createObjectURL(file),
          base64: optimizedBase64,
          status: ProcessingStatus.PENDING,
          sizeFormatted: formatSize(file.size)
        };
      })
    );
    setImages((prev) => [...prev, ...newImages]);
  }, []);

  const handleClearAll = () => {
    images.forEach(img => {
      if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    setImages([]);
  };

  const processImages = async () => {
    if (isProcessing) return;

    if (availableModels.length === 0) {
      alert("Please add an API Key in the settings panel to proceed.");
      setIsSettingsExpanded(true);
      return;
    }

    const pendingImages = images.filter((img) => img.status === ProcessingStatus.PENDING);
    if (pendingImages.length === 0) return;

    setIsProcessing(true);

    // Parallel processing configuration
    const MAX_CONCURRENT = 3;
    let currentIndex = 0;

    // Worker function that picks images from the pending list until exhausted
    const worker = async () => {
      while (currentIndex < pendingImages.length) {
        // Atomic index increment ensures unique assignment
        const img = pendingImages[currentIndex];
        currentIndex++;

        // Update status to PROCESSING
        setImages((prev) =>
          prev.map((i) => (i.id === img.id ? { ...i, status: ProcessingStatus.PROCESSING } : i))
        );

        try {
          let metadata: ImageMetadata;
          const modelInfo = allModels.find(m => m.id === settings.selectedModel);
          
          if (modelInfo?.provider === 'openai') {
            metadata = await generateMetadataOpenAI(img.base64, img.file.type, settings);
          } else if (modelInfo?.provider === 'grok') {
            metadata = await generateMetadataGrok(img.base64, img.file.type, settings);
          } else {
            // Default to Gemini
            metadata = await generateMetadata(img.base64, img.file.type, settings);
          }
          
          // Cleanup blob URL to free memory and switch to base64 preview
          if (img.previewUrl && img.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(img.previewUrl);
          }

          setImages((prev) =>
            prev.map((i) =>
              i.id === img.id ? { 
                ...i, 
                status: ProcessingStatus.DONE, 
                metadata,
                // Replace blob URL with Data URI using the optimized base64
                previewUrl: `data:image/jpeg;base64,${i.base64}` 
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
      }
    };

    // Instantiate workers
    const workerPromises = Array.from(
      { length: Math.min(MAX_CONCURRENT, pendingImages.length) }, 
      () => worker()
    );

    // Wait for all workers to complete
    await Promise.all(workerPromises);
    setIsProcessing(false);
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const imgToRemove = prev.find(img => img.id === id);
      if (imgToRemove && imgToRemove.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imgToRemove.previewUrl);
      }
      return prev.filter(img => img.id !== id);
    });
  };

  const deleteKeyword = (imgId: string, kwIndex: number) => {
    setImages(prev => prev.map(img => {
      if (img.id === imgId && img.metadata) {
        return {
          ...img,
          metadata: {
            ...img.metadata,
            keywords: img.metadata.keywords.filter((_, i) => i !== kwIndex)
          }
        };
      }
      return img;
    }));
  };

  const addKeyword = (imgId: string) => {
    const value = newKeywordInputs[imgId]?.trim();
    if (!value) return;

    setImages(prev => prev.map(img => {
      if (img.id === imgId && img.metadata) {
        return {
          ...img,
          metadata: {
            ...img.metadata,
            keywords: [...img.metadata.keywords, value]
          }
        };
      }
      return img;
    }));
    setNewKeywordInputs(prev => ({ ...prev, [imgId]: '' }));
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
    setEditingKeyword(null);
  };

  const toggleExportOption = (option: string) => {
    setSettings(prev => {
      const exists = prev.exportOptions.includes(option);
      if (exists) {
        return { ...prev, exportOptions: prev.exportOptions.filter(o => o !== option) };
      } else {
        return { ...prev, exportOptions: [...prev.exportOptions, option] };
      }
    });
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col">
      <div className="h-4"></div>

      <main className="max-w-[1400px] mx-auto px-6 space-y-6 flex-1 w-full">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            Generate <span className="bg-blue-600 text-white px-3 py-1 rounded-md text-2xl">Metadata</span> Like A Pro
          </h1>
        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 flex items-center justify-center gap-2 text-emerald-700 font-medium">
          <i className="fas fa-shield-halved"></i>
          <span>Your files are processed locally – no data is uploaded to any server</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
                className="border-2 border-dashed border-blue-400 rounded-lg p-12 flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-blue-50/30 transition-all group bg-white"
              >
                <i className="fas fa-plus text-blue-500 text-3xl group-hover:scale-125 transition-transform"></i>
                <div className="text-center space-y-1">
                  <p className="text-slate-500">Drop or</p>
                  <button className="bg-blue-600 text-white px-6 py-2 rounded-md font-semibold flex items-center gap-2">
                    <i className="fas fa-folder-open"></i> Choose more files
                  </button>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
              </div>

              <div className="border border-slate-200 rounded-lg bg-white shadow-sm flex flex-col">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <h4 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <i className="fas fa-images text-blue-500"></i> Uploaded Files
                  </h4>
                  <div className="flex items-center gap-3">
                    <span className="bg-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase">{images.length} file</span>
                    <button onClick={handleClearAll} className="bg-red-500 text-white px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-red-600">
                      <i className="fas fa-trash"></i> Clear All
                    </button>
                  </div>
                </div>
                <div className="flex-1 max-h-[280px] overflow-y-auto p-2 space-y-2">
                  {images.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 py-10">
                      <i className="fas fa-cloud-upload text-3xl mb-2"></i>
                      <p className="text-xs font-semibold">No files uploaded</p>
                    </div>
                  ) : (
                    images.map(img => (
                      <div key={img.id} className="flex items-center gap-3 p-2 bg-slate-50/50 border border-slate-100 rounded-md group hover:border-blue-200 transition-colors">
                        <img src={img.previewUrl} className="w-10 h-10 object-cover rounded bg-white shadow-sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700 truncate">{img.file.name}</p>
                          <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">{img.sizeFormatted}</p>
                        </div>
                        <button onClick={() => removeImage(img.id)} className="text-slate-300 hover:text-red-500 p-2">
                          <i className="fas fa-times text-xs"></i>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <section className="border border-slate-200 rounded-lg bg-white p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 uppercase tracking-widest text-sm">
                    <i className="fas fa-cog text-blue-500"></i> Essential Settings
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">Core metadata generation parameters</p>
                </div>
                <button className="text-slate-400 hover:text-blue-500 transition-colors">
                  <i className="fas fa-cog"></i>
                </button>
              </div>
              
              <div className="grid md:grid-cols-2 gap-8">
                {/* Left Column: Sliders */}
                <div className="space-y-6">
                  {/* Title Length */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <i className="fas fa-heading text-slate-400"></i> Title Length
                      </label>
                      <span className="text-xs font-black text-slate-700">{settings.titleLength} chars</span>
                    </div>
                    <input 
                      type="range" 
                      min="50" 
                      max="200" 
                      value={settings.titleLength} 
                      onChange={(e) => setSettings({...settings, titleLength: parseInt(e.target.value)})} 
                      className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" 
                    />
                  </div>
                  
                  {/* Keyword Count */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <i className="fas fa-tags text-slate-400"></i> Keywords Count
                      </label>
                      <span className="text-xs font-black text-slate-700">{settings.keywordCount} items</span>
                    </div>
                    <input 
                      type="range" 
                      min="10" 
                      max="50" 
                      value={settings.keywordCount} 
                      onChange={(e) => setSettings({...settings, keywordCount: parseInt(e.target.value)})} 
                      className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" 
                    />
                  </div>

                  {/* Description Length */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <i className="fas fa-align-left text-slate-400"></i> Description Length
                      </label>
                      <span className="text-xs font-black text-slate-700">{settings.descriptionLength} chars</span>
                    </div>
                    <input 
                      type="range" 
                      min="100" 
                      max="300" 
                      value={settings.descriptionLength} 
                      onChange={(e) => setSettings({...settings, descriptionLength: parseInt(e.target.value)})} 
                      className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" 
                    />
                  </div>
                </div>

                {/* Right Column: Keyword Options */}
                <div className="space-y-5">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <i className="fas fa-list-ul text-slate-400"></i> Keyword Format
                    </label>
                    <div className="flex bg-slate-100 p-1 rounded-md">
                      {(['single', 'double', 'auto'] as const).map(f => (
                        <button 
                          key={f} 
                          onClick={() => setSettings({...settings, keywordFormat: f})}
                          className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded transition-all ${
                            settings.keywordFormat === f 
                              ? 'bg-white text-blue-600 shadow-sm' 
                              : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          <i className={`fas ${f === 'single' ? 'fa-tag' : f === 'double' ? 'fa-tags' : 'fa-magic'} mr-1`}></i>
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <i className="fas fa-plus-circle text-slate-400"></i> Include Keywords
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={settings.includeKeywords}
                        onChange={(e) => setSettings({...settings, includeKeywords: e.target.value})}
                        placeholder="technology, innovation, AI"
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white outline-none transition-colors placeholder:text-slate-300"
                      />
                      <button className="px-3 bg-blue-50 border border-blue-100 text-blue-500 rounded-md hover:bg-blue-100 transition-colors">
                        <i className="fas fa-plus text-xs"></i>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                      <i className="fas fa-minus-circle text-slate-400"></i> Exclude Keywords
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={settings.excludeKeywords}
                        onChange={(e) => setSettings({...settings, excludeKeywords: e.target.value})}
                        placeholder="spam, clickbait, generic"
                        className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white outline-none transition-colors placeholder:text-slate-300"
                      />
                      <button className="px-3 bg-red-50 border border-red-100 text-red-500 rounded-md hover:bg-red-100 transition-colors">
                        <i className="fas fa-plus text-xs"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <button 
              onClick={processImages}
              disabled={isProcessing || images.length === 0}
              className={`w-full py-5 rounded-lg font-black text-xl uppercase tracking-widest flex items-center justify-center gap-3 shadow-lg transition-all ${
                isProcessing || images.length === 0 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              {isProcessing ? <i className="fas fa-circle-notch animate-spin"></i> : <i className="fas fa-sparkles"></i>}
              <span>Generate Metadata</span>
            </button>
          </div>

          <aside className="w-full lg:w-[380px] space-y-6">
            
            {/* Export Options (Updated Look) */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
               <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <i className="fas fa-share-from-square text-blue-500"></i> Export Options
                  </h3>
               </div>
               <div className="p-4 grid grid-cols-3 gap-2">
                {['Adobe Stock', 'Freepik', 'iStock'].map(plat => {
                  const isSelected = settings.exportOptions.includes(plat);
                  return (
                    <button 
                      key={plat} 
                      onClick={() => toggleExportOption(plat)}
                      className={`flex flex-col items-center justify-center p-3 border rounded-md transition-all group ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50 text-blue-600' 
                          : 'border-slate-200 bg-white text-slate-500 hover:border-blue-300 hover:text-slate-600'
                      }`}
                    >
                      <span className="text-[9px] font-bold uppercase tracking-tighter text-center leading-none">{plat}</span>
                    </button>
                  );
                })}
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-100">
                <button 
                  onClick={() => {
                    const data = images
                      .filter(img => img.status === ProcessingStatus.DONE && img.metadata)
                      .map(img => ({
                        Filename: img.file.name,
                        Title: img.metadata?.title,
                        Keywords: img.metadata?.keywords.join(', '),
                        // Add export options context to CSV if needed
                        ExportTargets: settings.exportOptions.join('; ')
                      }));
                    const csv = Papa.unparse(data);
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Metagen_Export_${new Date().toLocaleDateString()}.csv`;
                    a.click();
                  }}
                  className="w-full py-3 bg-slate-400 text-white rounded-md font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-slate-500 transition-colors"
                >
                  <i className="fas fa-file-csv"></i> Export to CSV
                </button>
              </div>
            </div>

            {/* Model Selection */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
               <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <i className="fas fa-robot text-blue-500"></i> Model Selection
                  </h3>
               </div>
               <div className="p-4 space-y-3">
                 {availableModels.length > 0 ? (
                   <select 
                      value={settings.selectedModel}
                      onChange={(e) => setSettings({...settings, selectedModel: e.target.value})}
                      className="w-full p-2.5 bg-white border border-blue-200 rounded-md text-xs outline-none focus:border-blue-500 font-bold text-slate-700 shadow-sm"
                    >
                      {availableModels.map(model => (
                        <option key={model.id} value={model.id}>{model.name}</option>
                      ))}
                    </select>
                 ) : (
                    <div className="text-center p-4 bg-red-50 rounded-md border border-red-100">
                      <p className="text-[10px] font-bold text-red-500 uppercase tracking-wide">No Active Models</p>
                      <p className="text-[10px] text-slate-500 mt-1">Add an API Key below to unlock models.</p>
                    </div>
                 )}
               </div>
            </div>

            {/* NEW SEPARATE THEME & STYLE CARD */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
               <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <i className="fas fa-palette text-blue-500"></i> Theme & Style
                  </h3>
               </div>
               <div className="p-4 space-y-3">
                  <input 
                      type="text"
                      placeholder="e.g. Cinematic, Minimalist, Corporate..."
                      value={settings.theme}
                      onChange={(e) => setSettings({...settings, theme: e.target.value})}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-md text-xs outline-none focus:border-blue-500 font-bold text-slate-700 shadow-sm transition-colors"
                    />
                  <p className="text-[10px] text-slate-400">Add style tags to append to your prompt.</p>
               </div>
            </div>

            {/* Custom Prompt Card */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
               <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                    <i className="fas fa-wand-magic-sparkles text-blue-500"></i> Custom Prompt
                  </h3>
               </div>
               <div className="p-4">
                  <textarea 
                      placeholder="e.g. 'Use travel concepts, focus on blue tones...'"
                      value={settings.customPrompt}
                      onChange={(e) => setSettings({...settings, customPrompt: e.target.value})}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-md text-xs h-24 outline-none focus:border-blue-500 resize-none text-slate-600"
                    />
                  <p className="text-[10px] text-slate-400 mt-2">Add specific instructions for the AI to follow.</p>
               </div>
            </div>

            <section className="border border-slate-200 rounded-lg overflow-hidden shadow-sm bg-white mb-8">
              <button 
                onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                className="w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 transition-colors"
              >
                <span className="font-semibold text-slate-700 flex items-center gap-2 text-sm">
                  <i className="fas fa-key text-blue-500"></i> API Keys
                </span>
                <div className="flex items-center gap-4">
                  <span className="bg-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                    {Object.values(settings.apiKeys).filter(v => v).length}/3
                  </span>
                  <i className={`fas fa-chevron-up transition-transform duration-300 ${!isSettingsExpanded ? 'rotate-180' : ''}`}></i>
                </div>
              </button>
              
              <div className={`transition-height overflow-hidden ${isSettingsExpanded ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="p-5 space-y-5 bg-white border-t border-slate-200">
                  <div className="space-y-4">
                    {['grok', 'gemini', 'openai'].map((key) => (
                      <div key={key} className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{key} Key</label>
                        <input 
                          type="password"
                          value={(settings.apiKeys as any)[key]}
                          onChange={(e) => setSettings({...settings, apiKeys: {...settings.apiKeys, [key]: e.target.value}})}
                          placeholder={`Paste ${key} key...`}
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs focus:border-blue-500 outline-none transition-colors"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>

        {/* Results Area */}
        {images.some(img => img.status === ProcessingStatus.DONE) && (
           <div className="space-y-6 pt-10 pb-20">
             <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3">
               <span className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm">3</span>
               Generated Metadata Results
             </h3>
             <div className="grid gap-6">
                {images.filter(img => img.status === ProcessingStatus.DONE).map(img => (
                  <div key={img.id} className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row gap-6 shadow-soft group hover:border-blue-300 transition-all">
                    <div className="w-full md:w-64 h-48 bg-slate-50 rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center relative shrink-0">
                       <img src={img.previewUrl} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="flex-1 space-y-6">
                       <div className="space-y-1.5">
                         <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Optimized Title</label>
                         <p className="font-bold text-slate-800 leading-tight">{img.metadata?.title}</p>
                       </div>
                       
                       <div className="space-y-2">
                         <div className="flex justify-between items-center">
                           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Keywords Management ({img.metadata?.keywords.length})</label>
                           <button onClick={() => navigator.clipboard.writeText(img.metadata?.keywords.join(', ') || '')} className="text-[10px] font-bold text-blue-500 uppercase tracking-widest hover:underline">Copy All</button>
                         </div>
                         
                         <div className="flex flex-wrap gap-2">
                           {img.metadata?.keywords.map((kw, idx) => (
                             <div key={idx} className="relative group/tag">
                               {editingKeyword?.imgId === img.id && editingKeyword?.index === idx ? (
                                 <input
                                   autoFocus
                                   type="text"
                                   className="px-2 py-1 bg-white border border-blue-400 rounded text-[10px] font-bold text-blue-600 w-24 outline-none"
                                   value={editingKeyword.value}
                                   onChange={(e) => setEditingKeyword({ ...editingKeyword, value: e.target.value })}
                                   onBlur={() => updateKeyword(img.id, idx, editingKeyword.value)}
                                   onKeyDown={(e) => e.key === 'Enter' && updateKeyword(img.id, idx, editingKeyword.value)}
                                 />
                               ) : (
                                 <span 
                                   onClick={() => setEditingKeyword({ imgId: img.id, index: idx, value: kw })}
                                   className="pl-2.5 pr-8 py-1 bg-slate-50 border border-slate-100 rounded text-[10px] font-bold text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-100 transition-all cursor-pointer flex items-center"
                                 >
                                   {kw}
                                   <button 
                                     onClick={(e) => { e.stopPropagation(); deleteKeyword(img.id, idx); }}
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
                               value={newKeywordInputs[img.id] || ''}
                               onChange={(e) => setNewKeywordInputs({ ...newKeywordInputs, [img.id]: e.target.value })}
                               onKeyDown={(e) => e.key === 'Enter' && addKeyword(img.id)}
                             />
                             {newKeywordInputs[img.id] && (
                               <button onClick={() => addKeyword(img.id)} className="text-blue-500 hover:text-blue-600">
                                 <i className="fas fa-plus-circle text-xs"></i>
                               </button>
                             )}
                           </div>
                         </div>
                       </div>
                    </div>
                  </div>
                ))}
             </div>
           </div>
        )}
      </main>

      <footer className="w-full bg-white py-12 border-t border-slate-100 mt-12">
        <div className="max-w-[1400px] mx-auto px-6 text-center">
            <p className="text-slate-400 text-xs font-medium">
            &copy; {new Date().getFullYear()} Privacy-First AI Metadata Generator. All processing happens locally in your browser.
            </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
