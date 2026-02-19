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
      exportOptions: ['Adobe Stock'],
      includeSvg: false,
      apiKeys: { gemini: '', openai: '', grok: '' }
    };

    try {
      const saved = localStorage.getItem('metadatagen_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        
        // Ensure it's strictly a non-null object and not an array
        if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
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