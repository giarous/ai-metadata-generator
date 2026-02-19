import { ImageMetadata, AppSettings } from "../types";

export const generateMetadataGrok = async (
  base64Data: string,
  mimeType: string,
  settings: AppSettings
): Promise<ImageMetadata> => {
  const apiKey = settings.apiKeys.grok;
  if (!apiKey) throw new Error("No Grok API Key provided.");

  // Use Grok's vision-capable model
  const model = settings.selectedModel || 'grok-2-vision-1212';
  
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
      // Grok might not support response_format: json_object strictly yet, but we try standard openai param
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
  
  // Clean up potential markdown wrappers if Grok adds them
  const cleanedContent = content.replace(/```json\n|\n```/g, '');
  return JSON.parse(cleanedContent) as ImageMetadata;
};