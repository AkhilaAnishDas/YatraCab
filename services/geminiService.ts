
import { GoogleGenAI, Chat, Modality } from "@google/genai";

class GeminiService {
  private ai: GoogleGenAI;
  private chatSession: Chat | null = null;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  public initializeChat() {
    this.chatSession = this.ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        // Updated instruction: Allowed to answer ANY topic, enforced brevity for speed
        systemInstruction: "You are SaathiAI, a personal assistant for the 'YatraCab' ride booking app. You are female, helpful, sweet, and use simple layman terms. Start every conversation with 'Namaste'. You must answer ANY question the user asks, whether it is about general knowledge, life, advice, or cabs. Do not restrict yourself. Keep responses VERY SHORT (maximum 2 sentences) to ensure you can speak them instantly without delay. Be a helpful friend.",
      },
    });
  }

  public async sendMessage(message: string): Promise<string> {
    if (!this.chatSession) {
      this.initializeChat();
    }
    try {
      const result = await this.chatSession!.sendMessage({ message });
      return result.text || "I am having trouble connecting right now.";
    } catch (error) {
      console.error("Chat Error:", error);
      return "Namaste, I am currently offline. Please check your connection.";
    }
  }

  public async generateSpeech(text: string): Promise<string | null> {
    try {
      console.log("Generating speech for:", text);
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO], 
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, 
            },
          },
        },
      });
      
      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioData) {
        console.warn("No audio data received from Gemini TTS");
      }
      return audioData || null;
    } catch (error) {
      console.error("TTS Error:", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();
