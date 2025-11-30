

import { GoogleGenAI } from "@google/genai";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  return new GoogleGenAI({ apiKey });
};

const getMimeType = (base64String: string) => {
  const match = base64String.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,/);
  return match ? match[1] : 'image/png';
};

/**
 * Uses Gemini to edit the image.
 * Since we want to "Change Background", we provide the image and a text prompt.
 */
export const editImageBackground = async (
  imageBase64: string,
  prompt: string
): Promise<string> => {
  const ai = getAiClient();
  
  // Clean base64 string if it contains metadata
  const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
  const mimeType = getMimeType(imageBase64);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: cleanBase64
            }
          },
          {
            text: `Edit this image: ${prompt}. Maintain the main subject's integrity as much as possible.`
          }
        ]
      }
    });

    // Extract image from response
    const parts = response.candidates?.[0]?.content?.parts;
    let textOutput = '';

    if (parts) {
        for (const part of parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
            if (part.text) {
                textOutput += part.text;
            }
        }
    }
    
    if (textOutput) {
        throw new Error(`AI Output: ${textOutput}`);
    }
    
    throw new Error("No image generated. The response might have been filtered.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

/**
 * Uses Gemini to remove the background (make transparent).
 */
export const removeBackground = async (
  imageBase64: string
): Promise<string> => {
  const ai = getAiClient();
  const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
  const mimeType = getMimeType(imageBase64);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: cleanBase64
            }
          },
          {
            text: "Remove the background from this image. Return the image with a transparent background (alpha channel). Ensure the edges are clean and the subject is not cropped."
          }
        ]
      }
    });

    const parts = response.candidates?.[0]?.content?.parts;
    let textOutput = '';

    if (parts) {
        for (const part of parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
            if (part.text) {
                textOutput += part.text;
            }
        }
    }
    
    if (textOutput) {
        throw new Error(`AI Output: ${textOutput}`);
    }
    
    throw new Error("No image generated. The response might have been filtered.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

/**
 * Uses Gemini to generate an filter/stylized version.
 */
export const applyAiFilter = async (
    imageBase64: string,
    stylePrompt: string
  ): Promise<string> => {
    const ai = getAiClient();
    const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
    const mimeType = getMimeType(imageBase64);
  
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image', // Using the image specialized model
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: cleanBase64
              }
            },
            {
              text: `${stylePrompt}. High quality, detailed.`
            }
          ]
        }
      });
  
      const parts = response.candidates?.[0]?.content?.parts;
      let textOutput = '';

      if (parts) {
          for (const part of parts) {
              if (part.inlineData && part.inlineData.data) {
                  return `data:image/png;base64,${part.inlineData.data}`;
              }
              if (part.text) {
                  textOutput += part.text;
              }
          }
      }
      
      if (textOutput) {
          throw new Error(`AI Output: ${textOutput}`);
      }
      
      throw new Error("No filter generated. The response might have been filtered.");
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  };

/**
 * Uses Veo to generate a video from an image and prompt.
 */
export const generateVideoFromImage = async (
  imageBase64: string,
  prompt: string
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");

  // Create a fresh client to ensure we pick up the latest key if it changed
  const ai = new GoogleGenAI({ apiKey });
  
  const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
  const mimeType = getMimeType(imageBase64);

  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: {
        imageBytes: cleanBase64,
        mimeType: mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    console.log("Video generation started...");

    // Poll until done
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
      operation = await ai.operations.getVideosOperation({ operation: operation });
      console.log("Polling video status...");
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) {
      throw new Error("Video generation completed but no URI returned.");
    }

    // Fetch the actual video content
    const response = await fetch(`${videoUri}&key=${apiKey}`);
    if (!response.ok) throw new Error("Failed to download video content");
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);

  } catch (error) {
    console.error("Gemini Video Gen Error:", error);
    throw error;
  }
};