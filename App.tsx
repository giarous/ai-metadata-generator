import React, { useEffect, useState, useMemo } from 'react';
import Papa from 'papaparse';
import { ProcessingStatus } from './types';
import { useSettings } from './hooks/useSettings';
import { useMetadataProcessor, allModels } from './hooks/useMetadataProcessor';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ImageList } from './components/ImageList';
import { UploadZone } from './components/UploadZone';

const App: React.FC = () => {
  // Use Custom Hooks
  const { settings, setSettings, toggleExportOption } = useSettings();
  const { 
    images, 
    isProcessing, 
    selectedCount,
    handleFiles, 
    removeImage, 
    processQueue, 
    addKeyword, 
    updateKeyword, 
    deleteKeyword,
    toggleSelection,
    toggleSelectAll,
    deleteSelected,
    updateSelectedImages
  } = useMetadataProcessor();

  // Local UI State
  const [batchTheme, setBatchTheme] = useState('');
  const [batchKeywords, setBatchKeywords] = useState('');
  
  // Theme State
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      // If user has saved preference, use it
      if (saved) return saved === 'dark';
      // Otherwise default to light
      return false; 
    }
    return false;
  });

  // Apply Theme Effect
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const toggleTheme = () => {
    setDarkMode(prev => !prev);
  };

  // Derive available models based on API Keys
  const availableModels = useMemo(() => {
    return allModels.filter(model => {
      const key = settings.apiKeys[model.provider as keyof typeof settings.apiKeys];
      return key && key.length > 0;
    });
  }, [settings.apiKeys]);

  // Auto-select valid model
  useEffect(() => {
    if (availableModels.length > 0) {
      const currentIsValid = availableModels.some(m => m.id === settings.selectedModel);
      if (!currentIsValid) {
        setSettings(prev => ({ ...prev, selectedModel: availableModels[0].id }));
      }
    }
  }, [availableModels, settings.selectedModel, setSettings]);

  // Handler for Start Processing
  const handleProcessStart = async (onlySelected: boolean = false) => {
    if (availableModels.length === 0) {
      alert("Please add an API Key in the settings panel to proceed.");
      return;
    }
    await processQueue(settings, onlySelected);
  };

  // Handler for Regenerating Single Image
  const handleRegenerateSingle = async (id: string) => {
    if (availableModels.length === 0) {
      alert("Please add an API Key.");
      return;
    }
    await processQueue(settings, false, [id]);
  };

  // Handler for Regenerating Selected
  const handleRegenerateSelected = async () => {
    if (availableModels.length === 0) {
      alert("Please add an API Key.");
      return;
    }
    const selectedIds = images.filter(i => i.isSelected).map(i => i.id);
    if (selectedIds.length === 0) return;
    
    await processQueue(settings, false, selectedIds);
  };

  const applyBatchUpdates = () => {
    const updates: any = {};
    if (batchTheme) updates.customTheme = batchTheme;
    if (batchKeywords) updates.customIncludeKeywords = batchKeywords;
    
    if (Object.keys(updates).length > 0) {
        updateSelectedImages(updates);
        setBatchTheme('');
        setBatchKeywords('');
    }
  };

  // CSV Export Logic
  const handleExportCSV = () => {
    const validImages = images.filter(img => img.status === ProcessingStatus.DONE && img.metadata);
    
    if (validImages.length === 0) {
      alert("No processed images available to export.");
      return;
    }

    if (settings.exportOptions.length === 0) {
      alert("Please select at least one export platform in the settings.");
      return;
    }

    // Iterate through each selected platform and generate a file
    settings.exportOptions.forEach((platform, index) => {
      let csvData: any[] = [];
      const sanitizedPlatform = platform.replace(/\s+/g, '');
      const timestamp = new Date().toISOString().slice(0, 10);
      const fileName = `MetaGen_${sanitizedPlatform}_${timestamp}.csv`;

      // Helper to lowercase keywords
      const getKeywords = (keywords: string[]) => keywords.map(k => k.toLowerCase()).join(', ');

      // ADOBE STOCK FORMAT
      // Filename,Title,Keywords,Category,Releases
      if (platform === 'Adobe Stock') {
        csvData = validImages.flatMap(img => {
          const baseName = img.file.name;
          const rows = [];

          // Primary File Row
          rows.push({
            Filename: baseName,
            Title: img.metadata?.title || '',
            Keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : '',
            Category: '', // User to fill manually
            Releases: ''  // User to fill manually
          });

          // SVG Row (if enabled)
          if (settings.includeSvg) {
             const svgName = baseName.replace(/\.[^/.]+$/, "") + ".svg";
             rows.push({
               Filename: svgName,
               Title: img.metadata?.title || '',
               Keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : '',
               Category: '',
               Releases: ''
             });
          }
          return rows;
        });
      } 
      // CANVA FORMAT
      // filename,title,keywords,Artist,locale,description
      else if (platform === 'Canva') {
        csvData = validImages.flatMap(img => {
          const baseName = img.file.name;
          const rows = [];

          rows.push({
            filename: baseName,
            title: img.metadata?.title || '',
            keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : '',
            Artist: '',
            locale: 'en',
            description: img.metadata?.description || ''
          });

          if (settings.includeSvg) {
            const svgName = baseName.replace(/\.[^/.]+$/, "") + ".svg";
            rows.push({
              filename: svgName,
              title: img.metadata?.title || '',
              keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : '',
              Artist: '',
              locale: 'en',
              description: img.metadata?.description || ''
            });
          }
          return rows;
        });
      }
      // GENERIC FORMAT (Freepik, iStock, etc.)
      else {
        csvData = validImages.flatMap(img => {
          const baseName = img.file.name;
          const rows = [];
          
          rows.push({
            Filename: baseName,
            Title: img.metadata?.title || '',
            Description: img.metadata?.description || '',
            Keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : ''
          });

          if (settings.includeSvg) {
             const svgName = baseName.replace(/\.[^/.]+$/, "") + ".svg";
             rows.push({
               Filename: svgName,
               Title: img.metadata?.title || '',
               Description: img.metadata?.description || '',
               Keywords: img.metadata?.keywords ? getKeywords(img.metadata.keywords) : ''
             });
          }
          return rows;
        });
      }

      // Trigger Download with delay to prevent browser blocking multiple downloads
      setTimeout(() => {
        const csv = Papa.unparse(csvData, { quotes: true }); // Ensure proper quoting
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, index * 500); // 500ms delay between each file
    });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-300">
      <div className="h-4"></div>

      <main className="max-w-[1400px] mx-auto px-6 space-y-6 flex-1 w-full">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold flex items-center gap-2 text-slate-800 dark:text-white">
            DiYu <span className="bg-blue-600 text-white px-3 py-1 rounded-md text-2xl">Metadata</span> Generator
          </h1>
          
          <button 
            onClick={toggleTheme}
            className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-yellow-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? <i className="fas fa-sun text-lg"></i> : <i className="fas fa-moon text-lg"></i>}
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 space-y-6">
            {/* Stack Upload Zone and File List vertically */}
            <div className="flex flex-col gap-6 w-full">
              
              <div className="w-full">
                <UploadZone onFilesSelected={handleFiles} />
              </div>

              <div className="w-full border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm flex flex-col relative overflow-hidden transition-colors duration-300">
                <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-700/50">
                   <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        checked={images.length > 0 && selectedCount === images.length}
                        onChange={toggleSelectAll}
                        disabled={images.length === 0}
                        className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 accent-blue-400 focus:ring-blue-300 cursor-pointer transition-transform active:scale-95 disabled:opacity-50"
                      />
                      <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
                        <i className="fas fa-images text-blue-500"></i> Uploaded Files
                      </h4>
                   </div>
                  <div className="flex items-center gap-3">
                    <span className="bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase">{images.length} file(s)</span>
                  </div>
                </div>

                {/* Bulk Action Bar - Appears when items selected */}
                {selectedCount > 0 && (
                   <div className="bg-blue-50 dark:bg-slate-700 border-b border-blue-100 dark:border-slate-600 p-3 flex flex-col md:flex-row gap-3 items-center justify-between animate-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 font-bold text-xs uppercase tracking-wide">
                        <i className="fas fa-check-square"></i> {selectedCount} Selected
                      </div>
                      
                      <div className="flex flex-1 items-center gap-2 w-full md:w-auto">
                         {/* Batch Theme Input */}
                         <div className="relative flex-1 group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <i className="fas fa-palette text-slate-400 group-focus-within:text-blue-500 transition-colors text-xs"></i>
                            </div>
                            <input 
                              type="text" 
                              placeholder="Apply Theme..." 
                              value={batchTheme}
                              onChange={(e) => setBatchTheme(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-md text-xs font-bold text-slate-700 dark:text-slate-200 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all shadow-sm"
                            />
                         </div>

                         {/* Batch Keywords Input */}
                         <div className="relative flex-1 group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <i className="fas fa-tags text-slate-400 group-focus-within:text-blue-500 transition-colors text-xs"></i>
                            </div>
                            <input 
                              type="text" 
                              placeholder="Add Keywords..." 
                              value={batchKeywords}
                              onChange={(e) => setBatchKeywords(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-md text-xs font-bold text-slate-700 dark:text-slate-200 placeholder:font-normal placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all shadow-sm"
                            />
                         </div>

                         <button 
                           onClick={applyBatchUpdates}
                           disabled={!batchTheme && !batchKeywords}
                           className="px-4 py-2 bg-blue-600 text-white rounded-md text-xs font-bold uppercase tracking-wider hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all active:scale-95"
                         >
                           Apply
                         </button>
                      </div>

                      <div className="flex items-center gap-2">
                         <button 
                            onClick={() => handleProcessStart(true)}
                            className="px-3 py-2 bg-emerald-500 text-white rounded-md text-xs font-bold uppercase tracking-wider hover:bg-emerald-600 flex items-center gap-2 shadow-sm transition-all active:scale-95"
                          >
                           <i className="fas fa-play text-[10px]"></i> Process
                         </button>
                         
                         <button 
                            onClick={handleRegenerateSelected}
                            className="px-3 py-2 bg-blue-500 text-white rounded-md text-xs font-bold uppercase tracking-wider hover:bg-blue-600 flex items-center gap-2 shadow-sm transition-all active:scale-95"
                            title="Regenerate Metadata for Selected"
                          >
                           <i className="fas fa-sync-alt text-[10px]"></i> Regen
                         </button>

                         <button 
                            onClick={deleteSelected}
                            className="px-3 py-2 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/50 text-red-500 rounded-md text-xs font-bold uppercase hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 shadow-sm transition-all active:scale-95"
                          >
                           <i className="fas fa-trash"></i>
                         </button>
                      </div>
                   </div>
                )}

                <div className="flex-1 max-h-[280px] overflow-y-auto p-2 space-y-2">
                  {images.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 py-10">
                      <i className="fas fa-cloud-upload text-3xl mb-2"></i>
                      <p className="text-xs font-semibold">No files uploaded</p>
                    </div>
                  ) : (
                    images.map(img => (
                      <div key={img.id} className={`flex items-center gap-3 p-3 border rounded-md group transition-all ${
                          img.isSelected 
                            ? 'bg-blue-50/50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700 shadow-sm' 
                            : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-blue-200 dark:hover:border-blue-600 hover:shadow-sm'
                        }`}>
                        <input 
                           type="checkbox"
                           checked={!!img.isSelected}
                           onChange={() => toggleSelection(img.id)}
                           className="w-5 h-5 rounded border-slate-300 dark:border-slate-600 accent-blue-400 focus:ring-blue-300 cursor-pointer transition-transform active:scale-90"
                        />
                        <img src={img.previewUrl} className="w-12 h-12 object-cover rounded bg-slate-100 dark:bg-slate-900 shadow-sm border border-slate-200 dark:border-slate-600" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{img.file.name}</p>
                          <div className="flex flex-col gap-1 mt-1">
                            {/* File Info Row */}
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium leading-none">
                              <span>{img.sizeFormatted}</span>
                              {img.dimensions && (
                                <>
                                  <span className="w-0.5 h-0.5 bg-slate-300 rounded-full"></span>
                                  <span>{img.dimensions}</span>
                                </>
                              )}
                            </div>
                            
                            {/* Metadata Badges Row */}
                            {(img.customTheme || img.customIncludeKeywords) && (
                              <div className="flex flex-wrap gap-1.5 mt-0.5">
                                {img.customTheme && (
                                  <span className="text-[9px] bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded border border-purple-100 dark:border-purple-800 truncate max-w-[150px] flex items-center gap-1" title={`Theme: ${img.customTheme}`}>
                                    <i className="fas fa-palette text-[8px] opacity-70"></i>
                                    {img.customTheme}
                                  </span>
                                )}
                                {img.customIncludeKeywords && (
                                  <span className="text-[9px] bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-1.5 py-0.5 rounded border border-orange-100 dark:border-orange-800 truncate max-w-[150px] flex items-center gap-1" title={`Keywords: ${img.customIncludeKeywords}`}>
                                    <i className="fas fa-tags text-[8px] opacity-70"></i>
                                    {img.customIncludeKeywords}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 pl-2">
                           {img.status === ProcessingStatus.DONE && <i className="fas fa-check-circle text-emerald-500 text-sm"></i>}
                           {img.status === ProcessingStatus.ERROR && <i className="fas fa-exclamation-circle text-red-500 text-sm"></i>}
                           {img.status === ProcessingStatus.PROCESSING && <i className="fas fa-circle-notch animate-spin text-blue-500 text-sm"></i>}
                           
                           {/* Quick Regenerate Button for Upload List Item */}
                           {(img.status === ProcessingStatus.DONE || img.status === ProcessingStatus.ERROR) && (
                              <button onClick={() => handleRegenerateSingle(img.id)} className="text-slate-300 hover:text-blue-500 p-1.5 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Regenerate">
                                <i className="fas fa-sync-alt text-xs"></i>
                              </button>
                           )}

                           <button onClick={() => removeImage(img.id)} className="text-slate-300 hover:text-red-500 p-1.5 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                             <i className="fas fa-times text-xs"></i>
                           </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <button 
              onClick={() => handleProcessStart(false)}
              disabled={isProcessing || images.length === 0}
              className={`w-full py-3 rounded-lg font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-2 shadow-md transition-all ${
                isProcessing || images.length === 0 
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              {isProcessing ? <i className="fas fa-circle-notch animate-spin text-sm"></i> : <i className="fas fa-sparkles text-sm"></i>}
              <span>{isProcessing ? 'Processing...' : 'Generate Metadata (All)'}</span>
            </button>
            
          </div>

          <SettingsDrawer 
            settings={settings} 
            setSettings={setSettings} 
            availableModels={availableModels} 
            toggleExportOption={toggleExportOption} 
            onExportCSV={handleExportCSV}
            isExportDisabled={!images.some(img => img.status === ProcessingStatus.DONE)}
          />

        </div>

        {/* Results Area (Extracted) */}
        <ImageList 
          images={images}
          onUpdateKeyword={updateKeyword}
          onAddKeyword={addKeyword}
          onDeleteKeyword={deleteKeyword}
          onRegenerate={handleRegenerateSingle}
        />
        
      </main>

      <footer className="w-full bg-white dark:bg-slate-900 py-8 border-t border-slate-100 dark:border-slate-800 mt-12 transition-colors duration-300">
        <div className="max-w-[1400px] mx-auto px-6 text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-500 font-medium text-sm">
              <i className="fas fa-shield-halved"></i>
              <span>Your files are processed locally – no data is uploaded to any server</span>
            </div>
            <p className="text-slate-400 dark:text-slate-500 text-xs font-medium">
            &copy; {new Date().getFullYear()} Privacy-First AI Metadata Generator.
            </p>
        </div>
      </footer>
    </div>
  );
};

export default App;