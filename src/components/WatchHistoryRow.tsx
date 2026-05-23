import React from 'react';
import { Play, Trash2, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Anime } from '../types';

interface WatchHistoryRowProps {
  animeList: Anime[];
  onPlayEpisode: (animeId: string, episodeId: string) => void;
}

export const WatchHistoryRow: React.FC<WatchHistoryRowProps> = ({ animeList, onPlayEpisode }) => {
  const { user, updateContinueWatching } = useAuth() as any;

  if (!user || !user.continueWatching || user.continueWatching.length === 0) return null;

  const removeRecord = async (animeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Setting progress to 0 or removing from user array by writing update
    if (confirm("Remove this entry from your Continue Watching feed?")) {
      const filtered = user.continueWatching.filter((c: any) => c.animeId !== animeId);
      user.continueWatching = filtered;
      // Triggers context save
      await updateContinueWatching(animeId, '', '', -1);
    }
  };

  return (
    <div className="mb-10 font-sans">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-anime-pink animate-pulse" />
        <h2 className="text-lg font-bold tracking-tight text-white font-display">Continue Watching</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {user.continueWatching.map((record: any) => {
          const anime = animeList.find(a => a.animeId === record.animeId);
          if (!anime || record.progress < 0) return null;

          return (
            <div 
              key={record.animeId}
              onClick={() => onPlayEpisode(record.animeId, record.episodeId)}
              className="group relative bg-anime-purple-light/20 border border-white/5 rounded-xl p-2.5 hover:bg-anime-purple-light/50 transition-all cursor-pointer shadow-lg hover:border-anime-pink/20 overflow-hidden"
            >
              {/* Thumbnail Container */}
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-zinc-950">
                <img 
                  src={anime.banner} 
                  alt={anime.title} 
                  className="w-full h-full object-cover filter brightness-85 group-hover:scale-103 duration-300" 
                />
                
                {/* Play Button Icon Overlay */}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-9 h-9 rounded-full bg-anime-pink text-white flex items-center justify-center shadow-lg">
                    <Play className="w-4 h-4 fill-white translate-x-0.5" />
                  </div>
                </div>

                {/* Progress Bar Overlay */}
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/20">
                  <div 
                    className="h-full bg-anime-pink" 
                    style={{ width: `${record.progress}%` }} 
                  />
                </div>
              </div>

              {/* Text Fields */}
              <div className="mt-2.5">
                <span className="block text-[10px] font-semibold text-anime-neon-blue uppercase tracking-wider font-mono">
                  Episode {record.episodeNumber}
                </span>
                <span className="block text-xs font-bold text-white leading-snug line-clamp-1 mt-0.5 group-hover:text-anime-pink transition-colors">
                  {anime.title}
                </span>
                <div className="flex items-center justify-between text-[10px] text-white/40 mt-1">
                  <span>Progress: {Math.round(record.progress)}%</span>
                  <button 
                    onClick={(e) => removeRecord(record.animeId, e)}
                    className="p-1 text-white/30 hover:text-red-400 hover:bg-white/5 rounded transition-all"
                    title="Remove Entry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default WatchHistoryRow;
