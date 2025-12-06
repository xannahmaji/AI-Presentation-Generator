
import { GoogleGenAI } from "@google/genai";
import { Presentation, Source, ImageResolution } from '../types';

const extractJsonFromText = (text: string): any => {
  // Try to find JSON inside markdown code blocks first
  const jsonRegex = /```json\s*([\s\S]*?)\s*```/;
  const match = text.match(jsonRegex);
  
  if (match) {
      try {
          return JSON.parse(match[1]);
      } catch (e) {
          console.warn("Failed to parse JSON from code block, trying full text cleanup");
      }
  }

  // Fallback: Try to parse the text directly, removing potential markdown wrapping if regex missed it
  // or if the model returned raw JSON.
  const cleanupRegex = /```json|```/g;
  const cleanText = text.replace(cleanupRegex, '').trim();

  try {
    return JSON.parse(cleanText);
  } catch (e) {
    console.error("Failed to parse JSON from text:", text);
    throw new Error("The AI returned a response in an unexpected format. Please try again.");
  }
};

export const generatePresentationContent = async (
  promptText: string,
  documentText?: string
): Promise<{ presentation: Presentation, sources: Source[] }> => {
  
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
      throw new Error("API Key not found. Please select a project.");
  }
  // Initialize AI client with the latest API key from the environment
  const ai = new GoogleGenAI({ apiKey });

  const jsonSchemaString = `
    [
      {
        "title": "string (The main title of the slide)",
        "content": ["string (A key point for the slide)", "string (Another key point)"],
        "imagePrompt": "string (A descriptive, visual prompt for an AI image generator to create a relevant background image for this slide. Describe the scene, mood, and style. e.g., 'A modern office building with solar panels, photorealistic, 4k')",
        "layout": "string (Choose the best layout: 'default' (standard), 'intro' (for first slide), 'image_left' (visual focus), 'image_right' (visual focus), 'centered' (impactful/quotes))"
      }
    ]
  `;
  
  let finalPrompt = '';
  
  if (documentText) {
    finalPrompt = `Analyze the following document and create a 7-slide presentation based on it. 
    User Instructions: "${promptText || 'Summarize the key points.'}"
    
    Assign a 'layout' to each slide that best fits its content:
    - Use 'intro' for the first slide.
    - Use 'image_left' or 'image_right' for slides with strong visual concepts.
    - Use 'centered' for the conclusion or slides with very few, impactful words.
    - Use 'default' for lists and detailed info.
    
    You MUST respond with ONLY a valid JSON array that conforms to the following structure, without any surrounding text or markdown formatting:
    ${jsonSchemaString}

    DOCUMENT CONTENT:
    ---
    ${documentText.substring(0, 30000)} 
    ---
    `; // Truncate doc text safety limit if extremely large, though 2.5 Flash has huge context.
  } else {
     finalPrompt = `Generate a 7-slide presentation about "${promptText}". The presentation should have a clear structure: an introduction, several main points, and a conclusion. 
    
    Assign a 'layout' to each slide that best fits its content:
    - Use 'intro' for the first slide.
    - Use 'image_left' or 'image_right' for slides with strong visual concepts.
    - Use 'centered' for the conclusion or slides with very few, impactful words.
    - Use 'default' for lists and detailed info.

    You MUST respond with ONLY a valid JSON array that conforms to the following structure, without any surrounding text or markdown formatting:
    ${jsonSchemaString}`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: finalPrompt,
      config: {
        tools: [{googleSearch: {}}],
        temperature: 0.5,
      },
    });

    if (!response.text) {
         throw new Error("No content generated.");
    }

    const presentation = extractJsonFromText(response.text) as Presentation;
    
    if (!Array.isArray(presentation) || presentation.length === 0 || !presentation[0].title) {
        throw new Error("AI returned an invalid or empty presentation structure.");
    }
    
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: Source[] = groundingChunks
      .map((chunk: any) => chunk.web)
      .filter(Boolean)
      .map((web: any) => ({ title: web.title, uri: web.uri }))
      .filter((source: Source, index: number, self: Source[]) => 
        index === self.findIndex((s) => s.uri === source.uri)
      );

    return { presentation, sources };

  } catch (error) {
    console.error("Error generating presentation content:", error);
    if (error instanceof Error) {
        throw error;
    }
    throw new Error("Could not generate presentation. The model may be unavailable. Please try again.");
  }
};

export const generateSlideImage = async (prompt: string, resolution: ImageResolution = '1K'): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
         // Silently fail for image generation if key is missing, or return empty
         return "";
    }
    // Initialize AI client with the latest API key from the environment
    const ai = new GoogleGenAI({ apiKey });
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: resolution,
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return "";
  } catch (error) {
    console.error("Image generation error:", error);
    return "";
  }
};
