import React, { useState } from 'react';
import { AppSettings } from '../types';

interface SettingsDrawerProps {
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  availableModels: { id: string; name: string; provider: string }[];
  toggleExportOption: (option: string) => void;
  onExportCSV: () => void;
  isExportDisabled: boolean;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  settings,
  setSettings,
  availableModels,
  toggleExportOption,
  onExportCSV,
  isExportDisabled
}) => {
  // Collapsible States - Defaulting to false (collapsed)
  const [isParamsExpanded, setIsParamsExpanded] = useState(false);
  const [isExportExpanded, setIsExportExpanded] = useState(false);
  const [isModelExpanded, setIsModelExpanded] = useState(false);
  const [isThemeExpanded, setIsThemeExpanded] = useState(false);
  const [isPromptExpanded, setIsPromptExpanded] = useState(false);
  const [isApiKeysExpanded, setIsApiKeysExpanded] = useState(true); // Default open for visibility

  // State for new key input
  const [newKeyValues, setNewKeyValues] = useState<{ [key: string]: string }>({ gemini: '', openai: '', grok: '' });

  // Helper styles
  const getChevronClass = (isExpanded: boolean) => 
    `fas fa-chevron-up transition-transform duration-300 ${!isExpanded ? 'rotate-180' : ''}`;

  const getContainerClass = (isExpanded: boolean) =>
    `transition-height duration-300 overflow-hidden ${isExpanded ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0'}`;

  const headerBtnClass = "w-full flex items-center justify-between p-4 bg-slate-50/50 dark:bg-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-100 dark:border-slate-700";

  // Key Management Handlers
  const handleAddKey = (provider: 'gemini' | 'openai' | 'grok') => {
     const val = newKeyValues[provider].trim();
     if (!val) return;

     setSettings(prev => ({
        ...prev,
        apiKeys: {
            ...prev.apiKeys,
            [provider]: [...prev.apiKeys[provider], val]
        }
     }));

     setNewKeyValues(prev => ({ ...prev, [provider]: '' }));
  };

  const handleRemoveKey = (provider: 'gemini' | 'openai' | 'grok', index: number) => {
    setSettings(prev => ({
        ...prev,
        apiKeys: {
            ...prev.apiKeys,
            [provider]: prev.apiKeys[provider].filter((_, i) => i !== index)
        }
    }));
  };

  const countKeys = () => {
    return settings.apiKeys.gemini.length + settings.apiKeys.openai.length + settings.apiKeys.grok.length;
  };

  return (
    <aside className="w-full lg:w-[380px] space-y-4">
      
      {/* Parameters Section */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden transition-colors">
        <button onClick={() => setIsParamsExpanded(!isParamsExpanded)} className={headerBtnClass}>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 uppercase tracking-widest text-sm">
            <i className="fas fa-sliders text-blue-500"></i> Parameters
          </h3>
          <i className={getChevronClass(isParamsExpanded)}></i>
        </button>
        
        <div className={getContainerClass(isParamsExpanded)}>
           <div className="p-6 space-y-6">
              {/* Title Length */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-heading text-slate-400"></i> Title Length
                    </label>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-300">{settings.titleLength} chars</span>
                </div>
                <input 
                    type="range" 
                    min="50" 
                    max="200" 
                    value={settings.titleLength} 
                    onChange={(e) => setSettings(prev => ({...prev, titleLength: parseInt(e.target.value)}))} 
                    className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer" 
                />
              </div>
              
              {/* Keyword Count */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-tags text-slate-400"></i> Keywords Count
                    </label>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-300">{settings.keywordCount} items</span>
                </div>
                <input 
                    type="range" 
                    min="10" 
                    max="50" 
                    value={settings.keywordCount} 
                    onChange={(e) => setSettings(prev => ({...prev, keywordCount: parseInt(e.target.value)}))} 
                    className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer" 
                />
              </div>

              {/* Description Length */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-align-left text-slate-400"></i> Description Length
                    </label>
                    <span className="text-xs font-black text-slate-700 dark:text-slate-300">{settings.descriptionLength} chars</span>
                </div>
                <input 
                    type="range" 
                    min="100" 
                    max="300" 
                    value={settings.descriptionLength} 
                    onChange={(e) => setSettings(prev => ({...prev, descriptionLength: parseInt(e.target.value)}))} 
                    className="w-full accent-blue-600 h-1.5 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer" 
                />
              </div>

              {/* Keyword Format */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-list-ul text-slate-400"></i> Keyword Format
                </label>
                <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-md">
                    {(['single', 'double', 'auto'] as const).map(f => (
                    <button 
                        key={f} 
                        onClick={() => setSettings(prev => ({...prev, keywordFormat: f}))}
                        className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded transition-all ${
                        settings.keywordFormat === f 
                            ? 'bg-white dark:bg-slate-600 text-blue-600 dark:text-blue-400 shadow-sm' 
                            : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                        }`}
                    >
                        <i className={`fas ${f === 'single' ? 'fa-tag' : f === 'double' ? 'fa-tags' : 'fa-magic'} mr-1`}></i>
                        {f}
                    </button>
                    ))}
                </div>
              </div>

              {/* Include Keywords */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-plus-circle text-slate-400"></i> Include Keywords
                </label>
                <div className="flex gap-2">
                    <input 
                    type="text" 
                    value={settings.includeKeywords}
                    onChange={(e) => setSettings(prev => ({...prev, includeKeywords: e.target.value}))}
                    placeholder="technology, AI..."
                    className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                    />
                </div>
              </div>

              {/* Exclude Keywords */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <i className="fas fa-minus-circle text-slate-400"></i> Exclude Keywords
                </label>
                <div className="flex gap-2">
                    <input 
                    type="text" 
                    value={settings.excludeKeywords}
                    onChange={(e) => setSettings(prev => ({...prev, excludeKeywords: e.target.value}))}
                    placeholder="spam, generic..."
                    className="flex-1 px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-500 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 outline-none transition-colors placeholder:text-slate-300 dark:placeholder:text-slate-600"
                    />
                </div>
              </div>
           </div>
        </div>
      </section>

      {/* Export Options */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden transition-colors">
        <button onClick={() => setIsExportExpanded(!isExportExpanded)} className={headerBtnClass}>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
            <i className="fas fa-share-from-square text-blue-500"></i> Export Options
          </h3>
          <i className={getChevronClass(isExportExpanded)}></i>
        </button>

        <div className={getContainerClass(isExportExpanded)}>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {['Adobe Stock', 'Freepik', 'iStock', 'Canva'].map(plat => {
                const isSelected = settings.exportOptions.includes(plat);
                return (
                  <button 
                    key={plat} 
                    onClick={() => toggleExportOption(plat)}
                    className={`flex flex-col items-center justify-center p-3 border rounded-md transition-all group ${
                      isSelected 
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' 
                        : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:border-blue-300 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-tighter text-center leading-none">{plat}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700 rounded-md">
                <input 
                  type="checkbox"
                  id="includeSvg"
                  checked={settings.includeSvg}
                  onChange={(e) => setSettings(prev => ({...prev, includeSvg: e.target.checked}))}
                  className="w-4 h-4 rounded border-slate-300 accent-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="includeSvg" className="text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  Include SVG versions
                </label>
            </div>

            <button 
              onClick={onExportCSV}
              disabled={isExportDisabled}
              className="w-full py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded-md font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 hover:border-blue-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <i className="fas fa-file-csv"></i> Download CSV
            </button>
          </div>
        </div>
      </section>

      {/* Model Selection */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden transition-colors">
        <button onClick={() => setIsModelExpanded(!isModelExpanded)} className={headerBtnClass}>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
            <i className="fas fa-robot text-blue-500"></i> Model Selection
          </h3>
          <i className={getChevronClass(isModelExpanded)}></i>
        </button>

        <div className={getContainerClass(isModelExpanded)}>
          <div className="p-4 space-y-3">
            {availableModels.length > 0 ? (
              <select 
                value={settings.selectedModel}
                onChange={(e) => setSettings(prev => ({...prev, selectedModel: e.target.value}))}
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-blue-200 dark:border-slate-700 rounded-md text-xs outline-none focus:border-blue-500 font-bold text-slate-700 dark:text-slate-200 shadow-sm"
              >
                {availableModels.map(model => (
                  <option key={model.id} value={model.id}>{model.name}</option>
                ))}
              </select>
            ) : (
              <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-md border border-red-100 dark:border-red-900/30">
                <p className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase tracking-wide">No Active Models</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Add an API Key below to unlock models.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Theme & Style */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden transition-colors">
        <button onClick={() => setIsThemeExpanded(!isThemeExpanded)} className={headerBtnClass}>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
            <i className="fas fa-palette text-blue-500"></i> Theme & Style
          </h3>
          <i className={getChevronClass(isThemeExpanded)}></i>
        </button>

        <div className={getContainerClass(isThemeExpanded)}>
          <div className="p-4 space-y-3">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="fas fa-palette text-slate-400 group-focus-within:text-blue-500 transition-colors"></i>
              </div>
              <input 
                  type="text"
                  placeholder="e.g. Cinematic, Minimalist..."
                  value={settings.theme}
                  onChange={(e) => setSettings(prev => ({...prev, theme: e.target.value}))}
                  className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs outline-none focus:border-blue-500 font-bold text-slate-700 dark:text-slate-200 shadow-sm transition-all focus:ring-1 focus:ring-blue-500 placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-slate-600"
                />
            </div>
            <p className="text-[10px] text-slate-400">Add style tags to append to your prompt.</p>
          </div>
        </div>
      </section>

      {/* Custom Prompt */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden transition-colors">
        <button onClick={() => setIsPromptExpanded(!isPromptExpanded)} className={headerBtnClass}>
          <h3 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm uppercase tracking-wider">
            <i className="fas fa-wand-magic-sparkles text-blue-500"></i> Custom Prompt
          </h3>
          <i className={getChevronClass(isPromptExpanded)}></i>
        </button>

        <div className={getContainerClass(isPromptExpanded)}>
          <div className="p-4">
            <textarea 
                placeholder="e.g. 'Use travel concepts, focus on blue tones...'"
                value={settings.customPrompt}
                onChange={(e) => setSettings(prev => ({...prev, customPrompt: e.target.value}))}
                className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-xs h-24 outline-none focus:border-blue-500 resize-none text-slate-600 dark:text-slate-300 focus:ring-1 focus:ring-blue-500 transition-all shadow-sm"
              />
            <p className="text-[10px] text-slate-400 mt-2">Add specific instructions for the AI to follow.</p>
          </div>
        </div>
      </section>

      {/* API Keys - Multi-key support */}
      <section className="border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 shadow-sm overflow-hidden mb-8 transition-colors">
        <button 
          onClick={() => setIsApiKeysExpanded(!isApiKeysExpanded)}
          className={headerBtnClass}
        >
          <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 text-sm">
            <i className="fas fa-key text-blue-500"></i> API Keys
          </span>
          <div className="flex items-center gap-4">
            <span className="bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
              {countKeys()} Keys
            </span>
            <i className={getChevronClass(isApiKeysExpanded)}></i>
          </div>
        </button>
        
        <div className={getContainerClass(isApiKeysExpanded)}>
          <div className="p-5 space-y-6 bg-white dark:bg-slate-800">
            <div className="text-[10px] bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 p-2 rounded border border-blue-100 dark:border-blue-900/30 leading-relaxed">
               <i className="fas fa-info-circle mr-1"></i>
               Add multiple keys per service. If a key fails (e.g. quota limit), the system automatically tries the next one, then fails over to other providers.
            </div>

            {(['gemini', 'openai', 'grok'] as const).map((provider) => (
              <div key={provider} className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{provider} Keys</label>
                    <span className="text-[9px] text-slate-400 font-bold">{settings.apiKeys[provider].length} active</span>
                 </div>
                 
                 {/* Existing Keys List */}
                 <div className="space-y-1.5">
                    {settings.apiKeys[provider].map((key, idx) => (
                       <div key={idx} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-700">
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex-1 truncate">
                             ••••••••••••••••{key.slice(-4)}
                          </span>
                          <button 
                             onClick={() => handleRemoveKey(provider, idx)}
                             className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 w-6 h-6 flex items-center justify-center rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                             <i className="fas fa-trash text-[10px]"></i>
                          </button>
                       </div>
                    ))}
                 </div>

                 {/* Add New Key Input */}
                 <div className="flex gap-2">
                    <input 
                       type="password"
                       value={newKeyValues[provider]}
                       onChange={(e) => setNewKeyValues(prev => ({ ...prev, [provider]: e.target.value }))}
                       placeholder={`Add new ${provider} key...`}
                       className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs focus:border-blue-500 dark:focus:border-blue-500 outline-none transition-colors dark:text-slate-200"
                       onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddKey(provider);
                       }}
                    />
                    <button 
                       onClick={() => handleAddKey(provider)}
                       disabled={!newKeyValues[provider].trim()}
                       className="px-3 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                       Add
                    </button>
                 </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
};