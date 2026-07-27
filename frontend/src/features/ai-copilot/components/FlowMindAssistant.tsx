import React, { useState, useRef, useEffect } from 'react';
import { flowmindService } from '../../../services/flowmind.service';
import type { AIBlueprint } from '../../../services/flowmind.service';
import { PromptLibrary } from './PromptLibrary';
import { Button } from '../../../components/ui/button';
import { Sparkles, Mic, X, Send } from 'lucide-react';
import { useToastStore } from '../../../store/useToastStore';

interface FlowMindAssistantProps {
  onBlueprintGenerated: (blueprint: AIBlueprint, blueprintId: number) => void;
}

export const FlowMindAssistant: React.FC<FlowMindAssistantProps> = ({ onBlueprintGenerated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const { addToast } = useToastStore();

  const recognitionRef = useRef<any>(null);

  // Initialize browser speech recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsRecording(true);
        setTranscript(null);
      };

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        setPrompt(text); // populate prompt text area with speech transcript
      };

      rec.onerror = (e: any) => {
        console.error('Speech recognition error', e);
        addToast({ type: 'error', title: 'Voice Recording Error', description: 'Failed to recognize speech.' });
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
  }, [addToast]);

  const handleToggleVoice = () => {
    if (!recognitionRef.current) {
      addToast({ type: 'error', title: 'Speech Recognition Unsupported', description: 'Your browser does not support Speech Recognition. Please enter text prompt instead.' });
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const res = await flowmindService.generateBlueprint(
        prompt,
        transcript ? 'voice' : 'text',
        transcript || undefined
      );
      addToast({ type: 'success', title: 'Blueprint generated successfully!', description: `AI Confidence: ${res.ai_confidence}%` });
      onBlueprintGenerated(res.blueprint, res.blueprint_id);
      setIsOpen(false);
      setPrompt('');
      setTranscript(null);
    } catch (e: any) {
      console.error(e);
      addToast({ type: 'error', title: 'AI Generation Failed', description: e.response?.data?.message || 'Error occurred.' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      {/* CSS Styles for voice waveform animation */}
      <style>{`
        @keyframes bounce {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1.0); }
        }
        .voice-bar {
          animation: bounce 0.8s ease-in-out infinite;
          transform-origin: bottom;
        }
        .voice-bar:nth-child(2) { animation-delay: 0.15s; }
        .voice-bar:nth-child(3) { animation-delay: 0.3s; }
        .voice-bar:nth-child(4) { animation-delay: 0.45s; }
        .voice-bar:nth-child(5) { animation-delay: 0.6s; }
      `}</style>

      {/* Floating AI Button in bottom right corner */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="h-14 w-14 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 focus:outline-none ring-4 ring-slate-950/20"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6 text-indigo-400" />}
        </button>
      </div>

      {/* Slide-out Glassmorphic Drawer Panel */}
      {isOpen && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-[450px] bg-white/70 border-l border-slate-200/80 backdrop-blur-xl shadow-2xl z-40 flex flex-col text-slate-900 transition-all duration-300">
          {/* Header */}
          <div className="h-16 px-6 border-b border-slate-250/60 flex items-center justify-between text-left">
            <div className="flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-indigo-650" />
              <span className="text-base font-bold tracking-tight">FlowMind AI Assistant</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main workspace */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            {/* Starter Prompts Grid */}
            <PromptLibrary onSelect={(val) => setPrompt(val)} />

            {/* Input prompts Area */}
            <div className="space-y-3 text-left">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Custom Instructions Prompt
              </label>
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your approval workflow process here..."
                  rows={4}
                  className="w-full px-3.5 py-3 bg-white/50 border border-slate-300 rounded-2xl text-xs placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
                />
                
                {/* Voice microphone button */}
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`absolute bottom-3 right-3 p-2 rounded-xl border transition-all ${
                    isRecording
                      ? 'bg-rose-50 border-rose-200 text-rose-600 ring-2 ring-rose-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
                  }`}
                  title={isRecording ? 'Stop listening' : 'Start speaking'}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Speach Voice Waveform Bouncer */}
            {isRecording && (
              <div className="flex flex-col items-center justify-center p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                <div className="flex items-end justify-center space-x-1 h-8">
                  <div className="voice-bar w-1.5 bg-indigo-500 rounded-full" />
                  <div className="voice-bar w-1.5 bg-indigo-700 rounded-full" />
                  <div className="voice-bar w-1.5 bg-indigo-600 rounded-full" />
                  <div className="voice-bar w-1.5 bg-indigo-700 rounded-full" />
                  <div className="voice-bar w-1.5 bg-indigo-500 rounded-full" />
                </div>
                <span className="text-[10px] text-slate-500 mt-2 font-semibold">Listening to speech... Speak clearly</span>
              </div>
            )}

            {/* Editable transcript notification */}
            {transcript && (
              <div className="p-3.5 bg-indigo-50/40 border border-indigo-200/60 rounded-xl text-indigo-900 text-[11px] text-left">
                <p className="font-bold text-indigo-700">Speech transcript loaded:</p>
                <p className="mt-1 font-medium italic text-indigo-850">"{transcript}"</p>
                <p className="mt-2 text-[9px] text-indigo-500">You can edit the transcript inside the prompt box above before submitting.</p>
              </div>
            )}
          </div>

          {/* Footer Controls */}
          <div className="p-6 border-t border-slate-250/60 bg-slate-50/50">
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center space-x-2 shrink-0 transition-transform active:scale-98"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                  <span>Generating Blueprint...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-1.5" />
                  <span>Generate Blueprint</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
};
export default FlowMindAssistant;
