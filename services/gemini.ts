import { GoogleGenAI, Type, Schema } from "@google/genai";
import { StoryNode, ImageSize } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Schema for the story engine response
const storySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    narrative: {
      type: Type.STRING,
      description: "The main story text for the current scene. Be descriptive and engaging.",
    },
    choices: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-4 distinct choices the user can make to advance the plot.",
    },
    inventory: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "The updated list of items in the user's inventory. MUST include previous items unless lost/used.",
    },
    quest: {
      type: Type.STRING,
      description: "The current active quest or objective.",
    },
    visualDescription: {
      type: Type.STRING,
      description: "A detailed visual description of the current scene for image generation. Focus on environment, lighting, and key characters.",
    },
  },
  required: ["narrative", "choices", "inventory", "quest", "visualDescription"],
};

/**
 * Main Story Engine
 * Uses gemini-2.5-flash for robust JSON generation and stability.
 */
export const generateStorySegment = async (
  previousHistory: string,
  userAction: string,
  currentInventory: string[],
  currentQuest: string
): Promise<StoryNode> => {
  try {
    // Switched to gemini-2.5-flash to resolve RPC/500 errors with preview models
    const model = "gemini-2.5-flash";
    const systemInstruction = `
      You are the Dungeon Master of an immersive, infinite choose-your-own-adventure game.
      
      Rules:
      1. The story must be dynamic. User choices MUST genuinely alter the plot.
      2. Maintain a consistent dark fantasy tone.
      3. Track the user's Inventory and Current Quest meticulously.
      4. If the user picks up an item, add it to inventory. If they use it, remove it.
      5. Always provide a 'visualDescription' that is purely descriptive (no text instructions) for an image generator.
         The visual style should be: "Oil painting style, dark fantasy, detailed, dramatic lighting."
      
      Current State:
      Inventory: ${JSON.stringify(currentInventory)}
      Quest: ${currentQuest}
    `;

    const prompt = `
      History Summary: ${previousHistory.slice(-4000)}
      
      User Action: ${userAction}
      
      Generate the next story segment in JSON format.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: storySchema,
        temperature: 0.7,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini Story Engine");
    return JSON.parse(text) as StoryNode;

  } catch (error) {
    console.error("Story generation failed:", error);
    throw error;
  }
};

/**
 * Image Generation using gemini-3-pro-image-preview (Nano Banana Pro)
 * Supports 1K, 2K, 4K sizes.
 */
export const generateSceneImage = async (
  visualDescription: string,
  size: ImageSize
): Promise<string> => {
  try {
    const model = "gemini-3-pro-image-preview";
    
    // Enforce consistent style in the prompt
    const styledPrompt = `Create a scene: ${visualDescription}. Art style: Detailed oil painting, fantasy concept art, atmospheric, cinematic lighting.`;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: styledPrompt }],
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "16:9", // Cinematic look
        },
      },
    });

    // Extract base64 image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image data found in response");

  } catch (error) {
    console.error("Image generation failed:", error);
    // Return a placeholder on failure to not crash the UI
    return "https://picsum.photos/seed/error/800/450"; 
  }
};

/**
 * Oracle Service using gemini-flash-lite-latest
 * Provides quick context or hints without advancing the main plot.
 */
export const consultOracle = async (
  query: string,
  context: string
): Promise<string> => {
  try {
    // Using the specific lite model requested for low latency
    const model = "gemini-flash-lite-latest"; 
    
    const response = await ai.models.generateContent({
      model,
      contents: `
        Context: ${context}
        
        User Question: ${query}
        
        Answer the user's question briefly and mysteriously as an ancient Oracle. Do not advance the plot.
      `,
    });

    return response.text || "The mists obscure my vision...";
  } catch (error) {
    console.error("Oracle failed:", error);
    // Fallback to a generic message if the Oracle fails
    return "The stars are silent. Ask again later.";
  }
};