import { GoogleGenAI } from "@google/genai";

// Helper to get a fresh instance (important for Veo key selection updates)
const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const removeImageWatermark = async (base64Image: string, mimeType: string): Promise<string> => {
  const ai = getAIClient();
  
  // Using gemini-2.5-flash-image for image editing/generation
  // We prompt it to act as an editor removing the watermark.
  const model = 'gemini-2.5-flash-image';
  
  const prompt = "Remove any watermarks, logos, text overlays, or copyright symbols from this image. Fill in the missing areas seamlessly to match the surrounding background texture and lighting. Return ONLY the cleaned image.";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    // Extract image from response
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image data received from the model.");
  } catch (error) {
    console.error("Gemini Image API Error:", error);
    throw error;
  }
};

export const reconstructVideo = async (
  base64ImageFrame: string, 
  mimeType: string,
  promptDescription: string
): Promise<string> => {
  const ai = getAIClient();
  
  // We use Veo to generate a NEW video based on the reference image (first frame) 
  // and a prompt, effectively creating a clean version.
  // We strictly use 'veo-3.1-generate-preview' or 'veo-3.1-fast-generate-preview'
  const model = 'veo-3.1-fast-generate-preview';

  try {
    let operation = await ai.models.generateVideos({
      model,
      prompt: `Cinematic video based on this image. ${promptDescription}. High quality, clean, no watermarks.`,
      image: {
        imageBytes: base64ImageFrame,
        mimeType: mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9' // Defaulting to landscape for compatibility
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    if (operation.error) {
      throw new Error(operation.error.message || "Video generation failed");
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    
    if (!videoUri) {
      throw new Error("No video URI returned.");
    }

    // Fetch the actual video blob
    const downloadUrl = `${videoUri}&key=${process.env.API_KEY}`;
    const videoResponse = await fetch(downloadUrl);
    const videoBlob = await videoResponse.blob();
    
    return URL.createObjectURL(videoBlob);

  } catch (error) {
    console.error("Veo Video API Error:", error);
    throw error;
  }
};

// Helper to check Veo API key status
export const checkVeoKeySelection = async (): Promise<boolean> => {
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    return await window.aistudio.hasSelectedApiKey();
  }
  return true; // Fallback if not running in specific environment
};

export const promptVeoKeySelection = async (): Promise<void> => {
  if (window.aistudio && window.aistudio.openSelectKey) {
    await window.aistudio.openSelectKey();
  }
};