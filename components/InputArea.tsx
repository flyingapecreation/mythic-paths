import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, Zap } from 'lucide-react';

interface InputAreaProps {
  onSendMessage: (message: string, type: 'story' | 'oracle') => void;
  isLoading: boolean;
  suggestedActions: string[];
}

const InputArea: React.FC<InputAreaProps> = ({ onSendMessage, isLoading, suggestedActions }) => {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'story' | 'oracle'>('story');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input, mode);
    setInput('');
    // Switch back to story mode default after oracle use if desired, or stay. Let's stay.
  };

  return (
    <div className="p-4 md:p-6 bg-gradient-to-t from-black via-zinc-950 to-transparent fixed bottom-0 left-0 right-0 md:right-80 z-10">
      <div className="max-w-4xl mx-auto space-y-4">
        
        {/* Suggested Actions (Chips) */}
        {!isLoading && mode === 'story' && suggestedActions.length > 0 && (
          <div className="flex flex-wrap gap-2 justify-center mb-2 animate-fade-in">
            {suggestedActions.map((action, idx) => (
              <button
                key={idx}
                onClick={() => {
                  onSendMessage(action, 'story');
                }}
                className="px-4 py-1.5 bg-zinc-900/80 hover:bg-amber-900/50 border border-zinc-700 hover:border-amber-500/50 text-zinc-300 hover:text-amber-200 text-sm rounded-full transition-all backdrop-blur-sm shadow-lg"
              >
                {action}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="relative flex items-center gap-2">
          {/* Mode Toggle */}
          <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800 shrink-0">
            <button
              onClick={() => setMode('story')}
              className={`p-2 rounded transition-colors ${mode === 'story' ? 'bg-zinc-700 text-amber-400' : 'text-zinc-500 hover:text-zinc-300'}`}
              title="Story Mode (Gemini Pro)"
            >
              <Sparkles size={18} />
            </button>
            <button
              onClick={() => setMode('oracle')}
              className={`p-2 rounded transition-colors ${mode === 'oracle' ? 'bg-zinc-700 text-cyan-400' : 'text-zinc-500 hover:text-zinc-300'}`}
              title="Oracle Mode (Fast Response)"
            >
              <Zap size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
              placeholder={mode === 'story' ? "What do you want to do?" : "Ask the Oracle specifically..."}
              className={`
                w-full bg-zinc-900/90 border border-zinc-700 text-zinc-100 rounded-xl py-3.5 pl-5 pr-12
                focus:outline-none focus:ring-2 focus:border-transparent transition-all shadow-xl backdrop-blur-md
                disabled:opacity-50 disabled:cursor-not-allowed
                ${mode === 'story' ? 'focus:ring-amber-600/50 placeholder-zinc-600' : 'focus:ring-cyan-600/50 placeholder-cyan-900/50'}
              `}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className={`
                absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all
                ${isLoading 
                  ? 'text-zinc-600' 
                  : mode === 'story' 
                    ? 'text-amber-500 hover:bg-amber-500/20' 
                    : 'text-cyan-500 hover:bg-cyan-500/20'}
              `}
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InputArea;
