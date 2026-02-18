
import React, { useEffect, useState } from 'react';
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

  // Derive available models based on API Keys
  const availableModels = allModels.filter(model => {
    const key = settings.apiKeys[model.provider as keyof typeof settings.apiKeys];
    return key && key.length > 0;
  });

  // Auto-select valid model
  useEffect(() => {
    if (availableModels.length > 0) {
      const currentIsValid = availableModels.some(m => m.id === settings.selectedModel);
      if (!currentIsValid) {
        setSettings(prev => ({ ...prev, selectedModel: availableModels[0].id }));
      }
    }
  }, [settings.apiKeys, availableModels, settings.selectedModel, setSettings]);

  // Handler for Start Processing
  const handleProcessStart = async (onlySelected: boolean = false) => {
    if (availableModels.length === 0) {
      alert("Please add an API Key in the settings panel to proceed.");
      return;
    }
    await processQueue(settings, onlySelected);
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
    const data = images
      .filter(img => img.status === ProcessingStatus.DONE && img.metadata)
      .map(img => ({
        Filename: img.file.name,
        Title: img.metadata?.title,
        Keywords: img.metadata?.keywords.join(', '),
        ExportTargets: settings.exportOptions.join('; ')
      }));
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Metagen_Export_${new Date().toLocaleDateString()}.csv`;
    a.click();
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
              
              <UploadZone onFilesSelected={handleFiles} />

              <div className="border border-slate-200 rounded-lg bg-white shadow-sm flex flex-col relative overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                   <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        checked={images.length > 0 && selectedCount === images.length}
                        onChange={toggleSelectAll}
                        disabled={images.length === 0}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <h4 className="font-bold text-slate-700 flex items-center gap-2 text-sm uppercase tracking-wider">
                        <i className="fas fa-images text-blue-500"></i> Uploaded Files
                      </h4>
                   </div>
                  <div className="flex items-center gap-3">
                    <span className="bg-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase">{images.length} file(s)</span>
                  </div>
                </div>

                {/* Bulk Action Bar - Appears when items selected */}
                {selectedCount > 0 && (
                   <div className="bg-blue-50 border-b border-blue-100 p-3 flex flex-col md:flex-row gap-3 items-center justify-between animate-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 text-blue-700 font-bold text-xs uppercase tracking-wide">
                        <i className="fas fa-check-square"></i> {selectedCount} Selected
                      </div>
                      
                      <div className="flex flex-1 items-center gap-2 w-full md:w-auto">
                         <input 
                           type="text" 
                           placeholder="Apply Theme..." 
                           value={batchTheme}
                           onChange={(e) => setBatchTheme(e.target.value)}
                           className="flex-1 px-2 py-1.5 rounded border border-blue-200 text-xs focus:border-blue-400 outline-none"
                         />
                         <input 
                           type="text" 
                           placeholder="Add Keywords..." 
                           value={batchKeywords}
                           onChange={(e) => setBatchKeywords(e.target.value)}
                           className="flex-1 px-2 py-1.5 rounded border border-blue-200 text-xs focus:border-blue-400 outline-none"
                         />
                         <button 
                           onClick={applyBatchUpdates}
                           disabled={!batchTheme && !batchKeywords}
                           className="px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-bold uppercase hover:bg-blue-700 disabled:opacity-50"
                         >
                           Apply
                         </button>
                      </div>

                      <div className="flex items-center gap-2">
                         <button 
                            onClick={() => handleProcessStart(true)}
                            className="px-3 py-1.5 bg-emerald-500 text-white rounded text-xs font-bold uppercase hover:bg-emerald-600 flex items-center gap-1"
                          >
                           <i className="fas fa-play"></i> Process
                         </button>
                         <button 
                            onClick={deleteSelected}
                            className="px-3 py-1.5 bg-red-100 text-red-600 rounded text-xs font-bold uppercase hover:bg-red-200"
                          >
                           <i className="fas fa-trash"></i>
                         </button>
                      </div>
                   </div>
                )}

                <div className="flex-1 max-h-[280px] overflow-y-auto p-2 space-y-2">
                  {images.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-300 py-10">
                      <i className="fas fa-cloud-upload text-3xl mb-2"></i>
                      <p className="text-xs font-semibold">No files uploaded</p>
                    </div>
                  ) : (
                    images.map(img => (
                      <div key={img.id} className={`flex items-center gap-3 p-2 border rounded-md group transition-colors ${img.isSelected ? 'bg-blue-50 border-blue-200' : 'bg-slate-50/50 border-slate-100 hover:border-blue-200'}`}>
                        <input 
                           type="checkbox"
                           checked={!!img.isSelected}
                           onChange={() => toggleSelection(img.id)}
                           className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <img src={img.previewUrl} className="w-10 h-10 object-cover rounded bg-white shadow-sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700 truncate">{img.file.name}</p>
                          <div className="flex items-center gap-2">
                            <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">{img.sizeFormatted}</p>
                            {/* Badges for custom overrides */}
                            {img.customTheme && <span className="text-[9px] bg-purple-100 text-purple-600 px-1 rounded font-bold">Theme</span>}
                            {img.customIncludeKeywords && <span className="text-[9px] bg-orange-100 text-orange-600 px-1 rounded font-bold">Kwds</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                           {img.status === ProcessingStatus.DONE && <i className="fas fa-check-circle text-emerald-500"></i>}
                           {img.status === ProcessingStatus.ERROR && <i className="fas fa-exclamation-circle text-red-500"></i>}
                           {img.status === ProcessingStatus.PROCESSING && <i className="fas fa-circle-notch animate-spin text-blue-500"></i>}
                           <button onClick={() => removeImage(img.id)} className="text-slate-300 hover:text-red-500 p-2">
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
              className={`w-full py-5 rounded-lg font-black text-xl uppercase tracking-widest flex items-center justify-center gap-3 shadow-lg transition-all ${
                isProcessing || images.length === 0 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              {isProcessing ? <i className="fas fa-circle-notch animate-spin"></i> : <i className="fas fa-sparkles"></i>}
              <span>{isProcessing ? 'Processing...' : 'Generate Metadata (All)'}</span>
            </button>
            
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
                 <button 
                  onClick={handleExportCSV}
                  disabled={!images.some(img => img.status === ProcessingStatus.DONE)}
                  className="w-full py-3 bg-white border border-slate-300 text-slate-600 rounded-md font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-slate-50 hover:text-blue-600 transition-colors disabled:opacity-50"
                >
                  <i className="fas fa-file-csv"></i> Export CSV
                </button>
            </div>

          </div>

          <SettingsDrawer 
            settings={settings} 
            setSettings={setSettings} 
            availableModels={availableModels} 
            toggleExportOption={toggleExportOption} 
          />

        </div>

        {/* Results Area (Extracted) */}
        <ImageList 
          images={images}
          onUpdateKeyword={updateKeyword}
          onAddKeyword={addKeyword}
          onDeleteKeyword={deleteKeyword}
        />
        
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
