import { GoogleGenAI, Type, Schema, ChatSession } from "@google/genai";
import { Suggestion, Message } from "../types";

// We use a singleton pattern for the AI client but instantiate fresh for calls to ensure latest config
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema for structured advice
const adviceSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "A catchy title for the strategy (e.g., 'The Sincere Apology')" },
      emoji: { type: Type.STRING, description: "A single relevant emoji" },
      summary: { type: Type.STRING, description: "One sentence summary of the approach" },
      detailed_plan: { type: Type.STRING, description: "A step-by-step paragraph on how to execute this." },
      recommended_gift_search_query: { type: Type.STRING, description: "If a gift is helpful, provide a search query (e.g. 'florist nearby', 'cute plushie'). If not, return null.", nullable: true },
    },
    required: ["title", "emoji", "summary", "detailed_plan"],
  },
};

export async function generateSuggestions(
  text: string,
  mediaFiles: { base64: string; mimeType: string }[]
): Promise<Suggestion[]> {
  const ai = getAiClient();
  
  const parts: any[] = [];
  
  // Add media parts
  mediaFiles.forEach(file => {
    parts.push({
      inlineData: {
        data: file.base64,
        mimeType: file.mimeType
      }
    });
  });

  // Add text prompt
  const prompt = `
    You are an empathetic, world-class relationship coach specializing in helping boyfriends make up with their girlfriends.
    Analyze the following situation described by the user (text and potential audio/images).
    
    User Context: "${text}"

    Provide 3 distinct, actionable strategies to resolve the conflict.
    The strategies should vary in tone (e.g., one sincere/deep, one grand gesture, one lighthearted/humorous if appropriate).
    Be supportive but realistic.
    
    Return the result strictly as a JSON array matching the schema.
  `;
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: adviceSchema,
        systemInstruction: "You are a helpful, brotherhood-focused relationship advisor. You don't judge. You solve problems.",
      }
    });

    const jsonText = response.text || "[]";
    return JSON.parse(jsonText) as Suggestion[];
  } catch (error) {
    console.error("Gemini Error:", error);
    throw new Error("Failed to generate advice. Please try again.");
  }
}

// Global chat session variable (simple state for this demo)
let chatSession: ChatSession | null = null;

export async function startChat(initialContext: string, suggestion: Suggestion): Promise<string> {
  const ai = getAiClient();
  
  chatSession = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: `You are a relationship coach. The user is asking for help with his girlfriend. 
      Context of the fight: ${initialContext}. 
      Current chosen strategy: ${suggestion.title}. 
      Plan: ${suggestion.detailed_plan}.
      Help the user execute this plan. If they ask for shopping links, USE THE GOOGLE SEARCH TOOL.
      If they ask for a message draft, write a great one.`,
      tools: [{ googleSearch: {} }] // Enable search for the follow-up chat
    }
  });

  return "I'm ready to help you with this plan. Do you need help writing a message, finding a gift, or planning the details?";
}

export async function sendMessage(message: string): Promise<Message> {
  if (!chatSession) {
    throw new Error("Chat session not initialized");
  }

  try {
    const response = await chatSession.sendMessage({ message });
    
    // Extract grounding links if available
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const groundingLinks = groundingChunks
      .map((chunk: any) => chunk.web?.uri ? { title: chunk.web.title || 'Link', url: chunk.web.uri } : null)
      .filter((item: any) => item !== null);

    return {
      id: Date.now().toString(),
      role: 'model',
      text: response.text || "I'm sorry, I couldn't generate a response.",
      groundingLinks: groundingLinks
    };
  } catch (error) {
    console.error("Chat Error:", error);
    return {
      id: Date.now().toString(),
      role: 'model',
      text: "I encountered an error. Please try again."
    };
  }
}

export async function quickSearch(query: string): Promise<Message> {
    const ai = getAiClient();
    // One-off search using a fresh chat or generateContent with tools
    // We'll use a chat approach to keep it conversational if needed, but here a direct call works.
    // Actually, reusing the chat session is better to keep context.
    if(chatSession) {
        return sendMessage(`Can you find links for: ${query}?`);
    }
    
    // Fallback if no session (shouldn't happen in this flow)
     const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Find links to buy: ${query}`,
      config: { tools: [{ googleSearch: {} }] }
    });
    
     const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const groundingLinks = groundingChunks
      .map((chunk: any) => chunk.web?.uri ? { title: chunk.web.title || 'Product Link', url: chunk.web.uri } : null)
      .filter((item: any) => item !== null);

    return {
         id: Date.now().toString(),
         role: 'model',
         text: response.text || "Here are some results I found.",
         groundingLinks
    };
}