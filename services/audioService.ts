class AudioService {
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private currentSource: AudioBufferSourceNode | null = null;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.audioContext.destination);
      this.gainNode.gain.value = 1.0; 
    }
    return this.audioContext;
  }

  public async resumeContext() {
    try {
      const ctx = this.getContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
        console.log("Audio Context Resumed via Interaction");
      }
    } catch (e) {
      console.error("Failed to resume audio context:", e);
    }
  }

  public playClick() {
    this.resumeContext(); // Try resume on every click
    try {
      const ctx = this.getContext();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, ctx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.1);
    } catch (e) {
      // Silent fail for clicks
    }
  }

  public stopSpeech() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
        this.currentSource.onended = null; // Clear callback to prevent duplicate calls
      } catch (e) {
        // Ignore
      }
      this.currentSource = null;
    }
  }

  public async playPCMData(base64Data: string, onEnded?: () => void) {
    try {
      await this.resumeContext();
      this.stopSpeech();

      const ctx = this.getContext();
      
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      
      if (len === 0) {
        console.warn("Received empty audio buffer");
        if (onEnded) onEnded();
        return;
      }

      // Ensure even length
      const bufferLen = len % 2 === 0 ? len : len - 1;
      const bytes = new Uint8Array(bufferLen);
      
      for (let i = 0; i < bufferLen; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      
      const dataInt16 = new Int16Array(bytes.buffer);
      const sampleRate = 24000;
      const numChannels = 1;
      const frameCount = dataInt16.length / numChannels;
      
      const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
      const channelData = buffer.getChannelData(0);
      
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      this.currentSource = source;
      source.onended = () => {
        if (this.currentSource === source) {
          this.currentSource = null;
        }
        if (onEnded) onEnded();
      };

      source.start();
      console.log("Playing speech audio...");
      
    } catch (e) {
      console.error("Error playing PCM data:", e);
      if (onEnded) onEnded();
    }
  }
}

export const audioService = new AudioService();