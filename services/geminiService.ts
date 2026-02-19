import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { ImageMetadata, AppSettings } from "../types";

export const generateMetadata = async (
  base64Data: string,
  mimeType: string,
  settings: AppSettings
): Promise<ImageMetadata> => {
  
  // Prioritize the user's custom keys
  // Safe access to process.env for browser environments (Fallback)
  const systemKey = (typeof process !== 'undefined' && process.env && process.env.API_KEY) 
    ? process.env.API_KEY 
    : undefined;

  let keysToTry = [...settings.apiKeys.gemini];
  
  // If no user keys, try system key
  if (keysToTry.length === 0 && systemKey) {
    keysToTry.push(systemKey);
  }

  if (keysToTry.length === 0) {
    throw new Error("No Gemini API Key provided.");
  }

  // Use the user's selected model or fallback to Flash
  const modelName = settings.selectedModel.includes('gemini') 
    ? settings.selectedModel 
    : 'gemini-3-flash-preview';

  const themeContext = settings.theme 
    ? `The visual theme/style is: "${settings.theme}".` 
    : '';

  const defaultPrompt = "Analyze the image composition, lighting, and subject matter to create metadata optimized for stock photography sales.";
  const customPromptPart = `Additional specific instructions: ${settings.customPrompt || defaultPrompt}`;

  const includeInstruction = settings.includeKeywords
    ? `IMPORTANT: You MUST include these keywords in the list: ${settings.includeKeywords}.`
    : '';

  const excludeInstruction = settings.excludeKeywords
    ? `IMPORTANT: Do NOT use these words: ${settings.excludeKeywords}.`
    : '';

  const formatInstruction = settings.keywordFormat !== 'auto'
    ? `Keyword Format: Use ${settings.keywordFormat}-word phrases where appropriate.`
    : '';

  const prompt = `Act as an expert SEO Stock Photographer and Curator. Analyze this image and generate highly searchable, commercial metadata.
  ${themeContext}
  ${customPromptPart}
  
  Instructions:
  1. Title: Create a catchy, factual, and SEO-optimized title around ${settings.titleLength} characters.${settings.theme ? ` Ensure it reflects the "${settings.theme}" style/mood.` : ''}
  2. Description: Provide a brief summary of the scene around ${settings.descriptionLength} characters.${settings.theme ? ` Mention the "${settings.theme}" aesthetic or how it applies to the subject.` : ''}
  3. Keywords: Provide exactly ${settings.keywordCount} relevant keywords. Focus on a mix of descriptive (what is there) and conceptual (mood, idea, style) terms.
  
  ${formatInstruction}
  ${includeInstruction}
  ${excludeInstruction}
  
  Format the output as structured JSON.`;

  let lastError: Error | null = null;

  // KEY RETRY LOOP
  for (const apiKey of keysToTry) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: modelName,
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data,
                },
              },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'SEO Optimized Title',
              },
              description: {
                type: Type.STRING,
                description: 'Short factual description',
              },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of relevant keywords',
              },
            },
            required: ["title", "description", "keywords"],
          },
        },
      });

      const candidate = response.candidates?.[0];
      
      if (candidate?.finishReason === 'SAFETY') {
        throw new Error("Gemini blocked this image due to safety filters.");
      }

      const text = response.text;
      if (!text) throw new Error("AI engine returned an empty response.");
      
      return JSON.parse(text) as ImageMetadata;

    } catch (error: any) {
      console.warn(`Gemini key ending in ...${apiKey.slice(-4)} failed:`, error.message);
      lastError = error;
      // Continue to next key
    }
  }

  // If we get here, all keys failed
  throw lastError || new Error("All Gemini API keys failed.");
};