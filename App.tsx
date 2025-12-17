import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import Sidebar from './components/Sidebar';
import InputArea from './components/InputArea';
import { generateStorySegment, generateSceneImage, consultOracle } from './services/gemini';
import { GameState, ImageSize, ChatMessage } from './types';
import { Bot, User, Sparkles, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    history: [],
    inventory: [],
    currentQuest: "Begin your journey...",
    isLoading: false,
    imageSize: ImageSize.OneK,
  });
  
  const [suggestedActions, setSuggestedActions] = useState<string[]>([
    "Enter the dark forest",
    "Visit the local tavern",
    "Check my equipment"
  ]);

  const scrollBottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameState.history, gameState.isLoading]);

  const handleSendMessage = async (message: string, type: 'story' | 'oracle') => {
    if (gameState.isLoading) return;

    // 1. Add User Message
    const userMsg: ChatMessage = { role: 'user', text: message, type };
    setGameState(prev => ({
      ...prev,
      history: [...prev.history, userMsg],
      isLoading: true,
    }));

    try {
      if (type === 'oracle') {
        // --- Oracle Mode (Fast) ---
        // Uses context from the last few story turns
        const storyContext = gameState.history
          .filter(m => m.type === 'story')
          .slice(-3)
          .map(m => m.text)
          .join('\n');
          
        const oracleResponse = await consultOracle(message, storyContext);
        
        setGameState(prev => ({
          ...prev,
          history: [...prev.history, { role: 'model', text: oracleResponse, type: 'oracle' }],
          isLoading: false,
        }));

      } else {
        // --- Story Mode (Main Engine) ---
        // 1. Add placeholder for AI response + Image loading state
        const loadingMsgId = Date.now();
        setGameState(prev => ({ ...prev, isLoading: true }));

        // Prepare context for Gemini
        const historyText = gameState.history
          .filter(m => m.type === 'story') // Only use story context
          .map(m => `${m.role}: ${m.text}`)
          .join('\n');

        // Call Story Engine
        const storyNode = await generateStorySegment(
          historyText,
          message,
          gameState.inventory,
          gameState.currentQuest
        );

        // 2. Update state with text immediately (keep image loading)
        const aiMsg: ChatMessage = {
          role: 'model',
          text: storyNode.narrative,
          type: 'story',
          isImageLoading: true, // Flag to show image skeleton
        };

        setGameState(prev => ({
          ...prev,
          history: [...prev.history, aiMsg],
          inventory: storyNode.inventory,
          currentQuest: storyNode.quest || prev.currentQuest,
        }));
        
        setSuggestedActions(storyNode.choices);

        // 3. Generate Image (Parallel-ish, effectively after text is ready)
        // We update the last message when image arrives
        const imageUrl = await generateSceneImage(storyNode.visualDescription, gameState.imageSize);
        
        setGameState(prev => {
          const newHistory = [...prev.history];
          const lastIdx = newHistory.length - 1;
          if (lastIdx >= 0) {
            newHistory[lastIdx] = {
              ...newHistory[lastIdx],
              image: imageUrl,
              isImageLoading: false,
            };
          }
          return {
            ...prev,
            history: newHistory,
            isLoading: false,
          };
        });
      }
    } catch (error) {
      console.error(error);
      setGameState(prev => ({
        ...prev,
        isLoading: false,
        history: [...prev.history, { role: 'system', text: "The mists of time have severed the connection. Please try again.", type: 'story' }]
      }));
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen overflow-hidden bg-black text-zinc-300 font-sans">
      
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full relative">
        
        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 scroll-smooth">
          <div className="max-w-4xl mx-auto space-y-8">
            
            {/* Intro / Welcome */}
            {gameState.history.length === 0 && (
              <div className="text-center space-y-6 py-20 animate-fade-in-up">
                <div className="inline-block p-4 rounded-full bg-zinc-900 border border-zinc-800 shadow-2xl mb-4">
                   <Sparkles size={48} className="text-amber-500" />
                </div>
                <h1 className="text-4xl md:text-6xl fantasy-font text-transparent bg-clip-text bg-gradient-to-b from-amber-300 to-amber-700">
                  MythicPaths
                </h1>
                <p className="text-xl text-zinc-400 max-w-lg mx-auto leading-relaxed">
                  An infinite adventure awaits. Your choices shape the world. 
                  What do you seek in the shadows?
                </p>
              </div>
            )}

            {/* Messages */}
            {gameState.history.map((msg, idx) => (
              <div 
                key={idx} 
                className={`flex gap-4 md:gap-6 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div className={`
                  shrink-0 w-10 h-10 rounded-full flex items-center justify-center border shadow-lg mt-1
                  ${msg.role === 'user' 
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-300' 
                    : msg.type === 'oracle' 
                      ? 'bg-cyan-950 border-cyan-800 text-cyan-400'
                      : 'bg-amber-950 border-amber-900 text-amber-500'}
                `}>
                  {msg.role === 'user' ? <User size={20} /> : msg.type === 'oracle' ? <Sparkles size={20} /> : <Bot size={20} />}
                </div>

                {/* Content Bubble */}
                <div className={`flex flex-col gap-3 max-w-[85%] md:max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  
                  {/* Text */}
                  <div className={`
                    px-5 py-3.5 rounded-2xl shadow-md text-base leading-relaxed whitespace-pre-wrap
                    ${msg.role === 'user' 
                      ? 'bg-zinc-800 text-zinc-100 rounded-tr-sm' 
                      : msg.type === 'oracle'
                        ? 'bg-cyan-900/20 border border-cyan-800/30 text-cyan-100 rounded-tl-sm'
                        : 'bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-tl-sm'}
                  `}>
                    {msg.text}
                  </div>

                  {/* Image Attachment (Only Model Story messages) */}
                  {msg.role === 'model' && msg.type === 'story' && (
                    <div className="w-full max-w-md mt-1">
                      {msg.isImageLoading ? (
                         /* Skeleton Loader */
                        <div className="w-full aspect-video bg-zinc-900/50 rounded-lg border border-zinc-800 animate-pulse flex items-center justify-center flex-col gap-2">
                           <Sparkles className="text-zinc-700 animate-spin-slow" />
                           <span className="text-xs text-zinc-600 uppercase tracking-widest font-bold">Manifesting Vision...</span>
                        </div>
                      ) : msg.image ? (
                        <div className="relative group rounded-lg overflow-hidden border-4 border-zinc-900 shadow-2xl">
                          <img 
                            src={msg.image} 
                            alt="Scene visualization" 
                            className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                             <p className="text-xs text-white/80 font-mono">Generated by Nano Banana Pro ({gameState.imageSize})</p>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {/* Loading Indicator (Thinking) */}
            {gameState.isLoading && (
              <div className="flex gap-4 animate-pulse">
                 <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <Bot size={20} className="text-zinc-600" />
                 </div>
                 <div className="flex items-center gap-1 h-10">
                    <div className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-zinc-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                 </div>
              </div>
            )}

            <div ref={scrollBottomRef} />
          </div>
        </div>

        {/* Input Area */}
        <InputArea 
          onSendMessage={handleSendMessage} 
          isLoading={gameState.isLoading} 
          suggestedActions={suggestedActions}
        />
      </main>

      {/* Sidebar (Right on desktop, hidden/bottom on mobile ideally, but fixed right for now as per "sidebar") */}
      <Sidebar 
        inventory={gameState.inventory}
        quest={gameState.currentQuest}
        imageSize={gameState.imageSize}
        onImageSizeChange={(size) => setGameState(prev => ({ ...prev, imageSize: size }))}
      />
      
    </div>
  );
};

export default App;
