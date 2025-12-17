import React from 'react';
import { Backpack, Scroll, Settings, Image as ImageIcon } from 'lucide-react';
import { ImageSize } from '../types';

interface SidebarProps {
  inventory: string[];
  quest: string;
  imageSize: ImageSize;
  onImageSizeChange: (size: ImageSize) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ inventory, quest, imageSize, onImageSizeChange }) => {
  return (
    <div className="w-full md:w-80 bg-zinc-900 border-b md:border-b-0 md:border-l border-zinc-800 p-6 flex flex-col gap-8 h-auto md:h-full overflow-y-auto shadow-2xl z-20">
      
      {/* Header */}
      <div className="text-center pb-4 border-b border-zinc-800">
        <h2 className="text-2xl fantasy-font text-amber-500 mb-1">MythicPaths</h2>
        <p className="text-xs text-zinc-500 uppercase tracking-widest">Adventure Engine</p>
      </div>

      {/* Current Quest */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-amber-400">
          <Scroll size={20} />
          <h3 className="font-bold uppercase tracking-wide text-sm">Current Quest</h3>
        </div>
        <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-300 italic text-sm leading-relaxed">
          "{quest || "Your journey begins..."}"
        </div>
      </div>

      {/* Inventory */}
      <div className="space-y-3 flex-1">
        <div className="flex items-center gap-2 text-amber-400">
          <Backpack size={20} />
          <h3 className="font-bold uppercase tracking-wide text-sm">Inventory</h3>
        </div>
        <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2 min-h-[150px]">
          {inventory.length === 0 ? (
            <p className="text-zinc-600 text-center py-8 text-sm">Empty...</p>
          ) : (
            <ul className="space-y-1">
              {inventory.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2 p-2 rounded hover:bg-zinc-900 text-zinc-300 text-sm transition-colors border-b border-zinc-900 last:border-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Settings */}
      <div className="space-y-3 mt-auto pt-6 border-t border-zinc-800">
        <div className="flex items-center gap-2 text-zinc-400">
          <Settings size={18} />
          <h3 className="font-bold uppercase tracking-wide text-xs">Visual Settings</h3>
        </div>
        
        <div className="bg-zinc-950 p-4 rounded-lg border border-zinc-800">
          <label className="block text-xs text-zinc-500 mb-2 flex items-center gap-1">
            <ImageIcon size={12} />
            GENERATION QUALITY
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.values(ImageSize) as ImageSize[]).map((size) => (
              <button
                key={size}
                onClick={() => onImageSizeChange(size)}
                className={`
                  px-2 py-1.5 text-xs font-bold rounded border transition-all
                  ${imageSize === size 
                    ? 'bg-amber-600 text-white border-amber-500 shadow-[0_0_10px_rgba(217,119,6,0.3)]' 
                    : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-300'}
                `}
              >
                {size}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 mt-2 leading-tight">
            Higher resolution (4K) may take longer to manifest from the void.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
