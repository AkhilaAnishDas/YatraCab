import React, { useState, useEffect, useRef } from 'react';
import { geminiService } from '../services/geminiService';
import { audioService } from '../services/audioService';
import { Message } from '../types';

const WELCOME_TEXT = "Namaste! I am SaathiAI, your personal assistant for booking cabs. How can I help you today?";

const SaathiChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'bot', text: WELCOME_TEXT }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const welcomeAudioCache = useRef<string | null>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Pre-load welcome audio for instant playback
  useEffect(() => {
    const preloadWelcomeAudio = async () => {
      try {
        console.log("Pre-loading welcome audio...");
        const audio = await geminiService.generateSpeech(WELCOME_TEXT);
        if (audio) {
          welcomeAudioCache.current = audio;
        }
      } catch (e) {
        console.error("Failed to preload welcome audio", e);
      }
    };
    preloadWelcomeAudio();
  }, []);

  const toggleChat = async () => {
    audioService.playClick();
    const nextState = !isOpen;
    setIsOpen(nextState);

    if (nextState) {
      // --- CHAT OPENING LOGIC ---
      
      // 1. Reset Conversation History Visuals
      setMessages([{ id: Date.now().toString(), sender: 'bot', text: WELCOME_TEXT }]);
      setInput('');
      setIsTyping(false);

      // 2. Reset Gemini Backend Context (Start Fresh)
      geminiService.initializeChat();

      // 3. Play Welcome Audio Immediately
      audioService.stopSpeech();
      setIsSpeaking(true);

      if (welcomeAudioCache.current) {
        // Play cached audio
        await audioService.playPCMData(welcomeAudioCache.current, () => setIsSpeaking(false));
      } else {
        // Fallback if cache missed
        playMessageAudio(WELCOME_TEXT);
      }

    } else {
      // --- CHAT CLOSING LOGIC ---
      audioService.stopSpeech();
      setIsSpeaking(false);
    }
  };

  const playMessageAudio = async (text: string) => {
    setIsSpeaking(true);
    try {
      const audioData = await geminiService.generateSpeech(text);
      if (audioData) {
        await audioService.playPCMData(audioData, () => setIsSpeaking(false));
      } else {
        setIsSpeaking(false);
      }
    } catch (e) {
      console.error("Failed to play speech", e);
      setIsSpeaking(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    audioService.stopSpeech(); // Stop previous speech
    setIsSpeaking(false);
    
    const userMsg: Message = { id: Date.now().toString(), sender: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true); // Immediate visual feedback

    try {
      const responseText = await geminiService.sendMessage(userMsg.text);
      
      const botMsg: Message = { id: (Date.now() + 1).toString(), sender: 'bot', text: responseText };
      setMessages(prev => [...prev, botMsg]);
      setIsTyping(false); // Stop typing visual
      
      // Play TTS immediately
      await playMessageAudio(responseText);

    } catch (e) {
      console.error(e);
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 w-80 md:w-96 bg-slate-900 border border-gray-600 rounded-2xl shadow-[0_0_30px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col h-96 silver-glow transition-all animate-in slide-in-from-bottom-10 fade-in duration-300">
          <div className="bg-slate-800 p-4 border-b border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-blue-400 animate-ping' : 'bg-green-500'}`}></div>
              <h3 className="font-display font-bold text-gray-100">SaathiAI</h3>
              {isSpeaking ? (
                <span className="text-xs text-blue-400 font-bold animate-pulse ml-2"><i className="fas fa-volume-up"></i> Speaking...</span>
              ) : (
                <span className="text-xs text-green-500 ml-2">Online</span>
              )}
            </div>
            <button onClick={toggleChat} className="text-gray-400 hover:text-white">
              <i className="fas fa-times"></i>
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-900/90">
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${msg.sender === 'user' ? 'bg-blue-900 text-blue-100 rounded-br-none' : 'bg-slate-700 text-gray-200 rounded-bl-none'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-700 p-3 rounded-2xl rounded-bl-none flex gap-1 items-center">
                  <span className="text-xs text-gray-400 mr-2">Thinking</span>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-slate-800 border-t border-gray-700 flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              className="flex-1 bg-slate-900 border border-gray-600 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
            <button 
              onClick={handleSend}
              disabled={isTyping}
              className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <i className="fas fa-paper-plane text-xs"></i>
            </button>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <button 
        onClick={toggleChat}
        className={`group relative flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 shadow-[0_0_20px_rgba(79,70,229,0.5)] border-2 border-white/20 transition-all hover:scale-105 active:scale-95 ${isOpen ? 'rotate-90 scale-90 opacity-0 pointer-events-none absolute' : 'opacity-100'}`}
      >
        <i className="fas fa-robot text-2xl text-white drop-shadow-md"></i>
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-pink-500"></span>
        </span>
      </button>
    </div>
  );
};

export default SaathiChat;