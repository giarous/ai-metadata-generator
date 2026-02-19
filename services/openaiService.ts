import { ImageMetadata, AppSettings } from "../types";

export const generateMetadataOpenAI = async (
  base64Data: string,
  mimeType: string,
  settings: AppSettings
): Promise<ImageMetadata> => {
  const keysToTry = settings.apiKeys.openai;
  if (!keysToTry || keysToTry.length === 0) throw new Error("No OpenAI API Key provided.");

  const model = settings.selectedModel.includes('gpt') ? settings.selectedModel : 'gpt-4o';
  
  const themeContext = settings.theme ? `The visual theme/style is: "${settings.theme}".` : '';
  const defaultPrompt = "Analyze the image composition, lighting, and subject matter to create metadata optimized for stock photography sales.";
  const customPromptPart = `Additional specific instructions: ${settings.customPrompt || defaultPrompt}`;
  
  const includeInstruction = settings.includeKeywords
    ? `Must include keywords: ${settings.includeKeywords}.`
    : '';
  const excludeInstruction = settings.excludeKeywords
    ? `Do NOT use: ${settings.excludeKeywords}.`
    : '';
  const formatInstruction = settings.keywordFormat !== 'auto'
    ? `Keyword Format: ${settings.keywordFormat} words.`
    : '';

  const systemPrompt = `Act as an expert SEO Stock Photographer and Curator. Analyze this image and generate highly searchable, commercial metadata.
  ${themeContext}
  ${customPromptPart}
  
  Instructions:
  1. Title: Create a catchy, factual, and SEO-optimized title around ${settings.titleLength} characters.${settings.theme ? ` Ensure it reflects the "${settings.theme}" style.` : ''}
  2. Description: Provide a brief summary of the scene around ${settings.descriptionLength} characters.${settings.theme ? ` Mention the "${settings.theme}" aesthetic.` : ''}
  3. Keywords: Provide exactly ${settings.keywordCount} keywords. Focus on a mix of descriptive and conceptual terms.
  ${formatInstruction}
  ${includeInstruction}
  ${excludeInstruction}
  
  Return ONLY valid JSON with keys: "title", "description", "keywords" (array of strings). Do not wrap in markdown code blocks.`;

  let lastError: Error | null = null;

  for (const apiKey of keysToTry) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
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
          max_tokens: 1000
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "OpenAI API failed");
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedContent) as ImageMetadata;

    } catch (error: any) {
      console.warn(`OpenAI key ending in ...${apiKey.slice(-4)} failed:`, error.message);
      lastError = error;
    }
  }

  throw lastError || new Error("All OpenAI API keys failed.");
};