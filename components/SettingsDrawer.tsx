
import React, { useState } from 'react';
import { AppSettings } from '../types';

interface SettingsDrawerProps {
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  availableModels: { id: string; name: string; provider: string }[];
  toggleExportOption: (option: string) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  settings,
  setSettings,
  availableModels,
  toggleExportOption
}) => {
  const [isApiKeysExpanded, setIsApiKeysExpanded] = useState(false);

  return (
    <aside className="w-full lg:w-[380px] space-y-6">
      
      {/* Essential Settings (Moved from Main Area) */}
      <section className="border border-slate-200 rounded-lg bg-white p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-slate-700 flex items-center gap-2 uppercase tracking-widest text-sm">
              <i className="fas fa-sliders text-blue-500"></i> Parameters
            </h3>
          </div>
        </div>
        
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
                onChange={(e) => setSettings(prev => ({...prev, titleLength: parseInt(e.target.value)}))} 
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
                onChange={(e) => setSettings(prev => ({...prev, keywordCount: parseInt(e.target.value)}))} 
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
                onChange={(e) => setSettings(prev => ({...prev, descriptionLength: parseInt(e.target.value)}))} 
                className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer" 
            />
            </div>

            {/* Keyword Format */}
            <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-list-ul text-slate-400"></i> Keyword Format
            </label>
            <div className="flex bg-slate-100 p-1 rounded-md">
                {(['single', 'double', 'auto'] as const).map(f => (
                <button 
                    key={f} 
                    onClick={() => setSettings(prev => ({...prev, keywordFormat: f}))}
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

            {/* Include Keywords */}
            <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-plus-circle text-slate-400"></i> Include Keywords
            </label>
            <div className="flex gap-2">
                <input 
                type="text" 
                value={settings.includeKeywords}
                onChange={(e) => setSettings(prev => ({...prev, includeKeywords: e.target.value}))}
                placeholder="technology, AI..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white outline-none transition-colors placeholder:text-slate-300"
                />
            </div>
            </div>

            {/* Exclude Keywords */}
            <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <i className="fas fa-minus-circle text-slate-400"></i> Exclude Keywords
            </label>
            <div className="flex gap-2">
                <input 
                type="text" 
                value={settings.excludeKeywords}
                onChange={(e) => setSettings(prev => ({...prev, excludeKeywords: e.target.value}))}
                placeholder="spam, generic..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:border-blue-500 focus:bg-white outline-none transition-colors placeholder:text-slate-300"
                />
            </div>
            </div>
        </div>
      </section>

      {/* Export Options */}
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
                onChange={(e) => setSettings(prev => ({...prev, selectedModel: e.target.value}))}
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

      {/* Theme & Style */}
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
                onChange={(e) => setSettings(prev => ({...prev, theme: e.target.value}))}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-md text-xs outline-none focus:border-blue-500 font-bold text-slate-700 shadow-sm transition-colors"
              />
            <p className="text-[10px] text-slate-400">Add style tags to append to your prompt.</p>
          </div>
      </div>

      {/* Custom Prompt */}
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
                onChange={(e) => setSettings(prev => ({...prev, customPrompt: e.target.value}))}
                className="w-full p-2.5 bg-white border border-slate-200 rounded-md text-xs h-24 outline-none focus:border-blue-500 resize-none text-slate-600"
              />
            <p className="text-[10px] text-slate-400 mt-2">Add specific instructions for the AI to follow.</p>
          </div>
      </div>

      {/* API Keys */}
      <section className="border border-slate-200 rounded-lg overflow-hidden shadow-sm bg-white mb-8">
        <button 
          onClick={() => setIsApiKeysExpanded(!isApiKeysExpanded)}
          className="w-full flex items-center justify-between p-4 bg-slate-50/50 hover:bg-slate-50 transition-colors"
        >
          <span className="font-semibold text-slate-700 flex items-center gap-2 text-sm">
            <i className="fas fa-key text-blue-500"></i> API Keys
          </span>
          <div className="flex items-center gap-4">
            <span className="bg-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
              {Object.values(settings.apiKeys).filter(v => v).length}/3
            </span>
            <i className={`fas fa-chevron-up transition-transform duration-300 ${!isApiKeysExpanded ? 'rotate-180' : ''}`}></i>
          </div>
        </button>
        
        <div className={`transition-height overflow-hidden ${isApiKeysExpanded ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}>
          <div className="p-5 space-y-5 bg-white border-t border-slate-200">
            <div className="space-y-4">
              {['grok', 'gemini', 'openai'].map((key) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{key} Key</label>
                  <input 
                    type="password"
                    value={(settings.apiKeys as any)[key]}
                    onChange={(e) => setSettings(prev => ({...prev, apiKeys: {...prev.apiKeys, [key]: e.target.value}}))}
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
  );
};
