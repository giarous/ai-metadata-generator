import { useState, useEffect } from 'react';
import { AppSettings } from '../types';

export const useSettings = () => {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const defaultSettings: AppSettings = {
      titleLength: 150,
      descriptionLength: 150,
      keywordCount: 45,
      keywordFormat: 'auto',
      includeKeywords: '',
      excludeKeywords: '',
      theme: '',
      selectedModel: 'gemini-3-flash-preview',
      customPrompt: '',
      exportOptions: [], // Default to none selected
      includeSvg: false,
      apiKeys: { gemini: [], openai: [], grok: [] }
    };

    try {
      const saved = localStorage.getItem('metadatagen_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        
        // Ensure it's strictly a non-null object
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
          
          // MIGRATION LOGIC: Handle legacy single string keys
          const migratedApiKeys = { ...defaultSettings.apiKeys };
          
          if (parsed.apiKeys) {
            // Check Gemini
            if (typeof parsed.apiKeys.gemini === 'string') {
               migratedApiKeys.gemini = parsed.apiKeys.gemini ? [parsed.apiKeys.gemini] : [];
            } else if (Array.isArray(parsed.apiKeys.gemini)) {
               migratedApiKeys.gemini = parsed.apiKeys.gemini;
            }

            // Check OpenAI
            if (typeof parsed.apiKeys.openai === 'string') {
               migratedApiKeys.openai = parsed.apiKeys.openai ? [parsed.apiKeys.openai] : [];
            } else if (Array.isArray(parsed.apiKeys.openai)) {
               migratedApiKeys.openai = parsed.apiKeys.openai;
            }

            // Check Grok
            if (typeof parsed.apiKeys.grok === 'string') {
               migratedApiKeys.grok = parsed.apiKeys.grok ? [parsed.apiKeys.grok] : [];
            } else if (Array.isArray(parsed.apiKeys.grok)) {
               migratedApiKeys.grok = parsed.apiKeys.grok;
            }
          }

          return {
            ...defaultSettings,
            ...parsed,
            apiKeys: migratedApiKeys
          };
        }
      }
    } catch (error) {
      console.error('Error loading settings from localStorage:', error);
    }
    return defaultSettings;
  });

  // Save settings to localStorage whenever they change
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem('metadatagen_settings_v1', JSON.stringify(settings));
    }, 500);

    // Cleanup function cancels the timeout if settings change again before 500ms
    return () => clearTimeout(timeoutId);
  }, [settings]);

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

  return { settings, setSettings, toggleExportOption };
};