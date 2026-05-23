import React from 'react';
import { Star, Play, Heart, Film } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Anime } from '../types';

interface AnimeCardProps {
  anime: Anime;
  episodeCount?: number;
  onNavigate: (view: string, extra?: any) => void;
  onWatchNow: (animeId: string) => void;
}

export const AnimeCard: React.FC<AnimeCardProps> = ({ anime, episodeCount = 12, onNavigate, onWatchNow }) => {
  const { user, toggleFavorite } = useAuth() as any;
  const isFavorited = user?.favorites?.includes(anime.animeId);

  return (
    <div 
      className="group relative flex flex-col bg-anime-purple-light/40 border border-white/5 rounded-xl overflow-hidden shadow-md hover:shadow-anime-accent/10 duration-300 hover:scale-[1.03] transition-all font-sans"
    >
      {/* Glow Effect Element inside card */}
      <div className="absolute inset-0 border border-anime-accent/0 group-hover:border-anime-accent/30 rounded-xl transition-all duration-300 pointer-events-none z-30" />

      {/* Image Wrap */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
        <img 
          src={anime.poster} 
          alt={anime.title} 
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 duration-500 filter brightness-95" 
        />
        {/* Rating Floating Tag */}
        <div className="absolute top-2.5 left-2.5 z-10 bg-black/75 backdrop-blur-sm border border-white/10 rounded px-1.5 py-0.5 text-[10px] font-bold text-amber-400 flex items-center gap-1">
          <Star className="w-3 h-3 fill-amber-400" />
          {anime.rating}
        </div>

        {/* Studio Float Tag */}
        <div className="absolute bottom-2.5 left-2.5 z-10 bg-anime-purple-dark/80 backdrop-blur-sm border border-white/5 rounded px-2 py-0.5 text-[9px] font-mono text-white/80">
          {anime.studio}
        </div>

        {/* Hover Hover Panel overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2.5 z-20">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onWatchNow(anime.animeId);
            }}
            className="w-10 h-10 rounded-full bg-anime-accent text-white flex items-center justify-center hover:bg-anime-accent/80 active:scale-90 transition-transform cursor-pointer shadow-lg shadow-anime-accent/45"
            title="Watch Now"
          >
            <Play className="w-4 h-4 fill-white translate-x-0.5" />
          </button>
          {user && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(anime.animeId);
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
                isFavorited 
                  ? 'bg-anime-pink border-anime-pink text-white hover:bg-anime-pink/80' 
                  : 'bg-black/40 border-white/10 text-white/80 hover:bg-white/10'
              }`}
              title={isFavorited ? "Remove Favorite" : "Add Favorite"}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? "fill-white" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* Anime Info details */}
      <div 
        onClick={() => onNavigate('details', { animeId: anime.animeId })}
        className="p-3.5 flex-1 flex flex-col cursor-pointer"
      >
        <span className="text-[10px] font-mono text-anime-neon-blue font-semibold uppercase tracking-wider mb-1">
          {anime.genres.slice(0, 2).join(' • ')}
        </span>
        <h3 className="font-semibold text-white text-xs md:text-sm tracking-tight line-clamp-1 mb-1 group-hover:text-anime-accent transition-colors">
          {anime.title}
        </h3>
        
        <div className="flex items-center justify-between text-[11px] text-white/40 mt-auto pt-1 font-mono">
          <span>{anime.year}</span>
          <span className="flex items-center gap-1 text-white/50">
            <Film className="w-3.5 h-3.5 text-anime-accent" />
            {episodeCount} Episodes
          </span>
        </div>
      </div>
    </div>
  );
};
export default AnimeCard;
