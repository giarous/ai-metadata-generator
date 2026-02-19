import { ImageMetadata, AppSettings } from "../types";

export const generateMetadataGrok = async (
  base64Data: string,
  mimeType: string,
  settings: AppSettings
): Promise<ImageMetadata> => {
  const keysToTry = settings.apiKeys.grok;
  if (!keysToTry || keysToTry.length === 0) throw new Error("No Grok API Key provided.");

  const model = settings.selectedModel.includes('grok') ? settings.selectedModel : 'grok-2-vision-1212';
  
  const themeContext = settings.theme ? `The visual theme/style is: "${settings.theme}".` : '';
  const defaultPrompt = "Analyze the image composition, lighting, and subject matter to create metadata optimized for stock photography sales.";
  const customPromptPart = `Additional specific instructions: ${settings.customPrompt || defaultPrompt}`;
  
  const includeInstruction = settings.includeKeywords
    ? `Must include keywords: ${settings.includeKeywords}.`
    : '';
  const excludeInstruction = settings.excludeKeywords
    ? `Do NOT use: ${settings.excludeKeywords}.`
    : '';

  const systemPrompt = `Act as an expert SEO Stock Photographer. Analyze this image and generate metadata.
  ${themeContext}
  ${customPromptPart}
  
  Instructions:
  1. Title: around ${settings.titleLength} chars.${settings.theme ? ` Reflect "${settings.theme}" style.` : ''}
  2. Description: around ${settings.descriptionLength} chars.${settings.theme ? ` Mention "${settings.theme}" style.` : ''}
  3. Keywords: exactly ${settings.keywordCount} keywords.
  ${includeInstruction}
  ${excludeInstruction}
  
  Return valid JSON object with keys: title, description, keywords.`;

  let lastError: Error | null = null;

  for (const apiKey of keysToTry) {
    try {
      const response = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: "system",
              content: systemPrompt
            },
            {
              role: "user",
              content: [
                { type: "text", text: "Generate metadata for this image." },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Data}`
                  }
                }
              ]
            }
          ],
          response_format: { type: "json_object" }, 
          stream: false
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "Grok API failed");
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      const cleanedContent = content.replace(/```json\n|\n```/g, '');
      return JSON.parse(cleanedContent) as ImageMetadata;

    } catch (error: any) {
      console.warn(`Grok key ending in ...${apiKey.slice(-4)} failed:`, error.message);
      lastError = error;
    }
  }

  throw lastError || new Error("All Grok API keys failed.");
};