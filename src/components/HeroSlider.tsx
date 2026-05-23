import React, { useState, useEffect } from 'react';
import { Play, Plus, ChevronRight, ChevronLeft, Star, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Anime } from '../types';

interface HeroSliderProps {
  slides: Anime[];
  onWatchNow: (animeId: string) => void;
  onNavigate: (view: string, extra?: any) => void;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({ slides, onWatchNow, onNavigate }) => {
  const { user, toggleFavorite } = useAuth() as any;
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(prev => (prev + 1) % slides.length);
    }, 8500);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const active = slides[current];
  const isFavorited = user?.favorites?.includes(active?.animeId);

  const nextSlide = () => setCurrent(prev => (prev + 1) % slides.length);
  const prevSlide = () => setCurrent(prev => (prev - 1 + slides.length) % slides.length);

  return (
    <div className="relative w-full h-[320px] md:h-[500px] overflow-hidden bg-anime-purple-dark text-white rounded-2xl border border-white/5 shadow-2xl">
      {/* Background Graphic */}
      <div className="absolute inset-0 transition-all duration-700 ease-in-out">
        <div className="absolute inset-0 bg-gradient-to-t from-anime-purple-dark via-anime-purple-dark/40 to-transparent z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-anime-purple-dark via-transparent to-transparent z-10" />
        <img 
          src={active?.banner} 
          alt={active?.title} 
          className="w-full h-full object-cover object-top scale-102 filter brightness-85 duration-500" 
        />
      </div>

      {/* Slide Navigation Trigger Arrows */}
      <button 
        onClick={prevSlide}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 border border-white/10 flex items-center justify-center hover:scale-105 transition-all cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button 
        onClick={nextSlide}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 border border-white/10 flex items-center justify-center hover:scale-105 transition-all cursor-pointer"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Info Card Details */}
      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12 z-20 max-w-2xl font-sans">
        <span className="inline-flex items-center gap-1 bg-anime-accent/30 text-anime-accent text-xs font-semibold px-2.5 py-1 rounded-full border border-anime-accent/20 mb-3 tracking-wide">
          <Star className="w-3 h-3 fill-anime-accent" />
          Featured Popular Block #{(current + 1)}
        </span>
        <h1 className="font-display font-extrabold text-2xl md:text-5xl tracking-tight leading-tight mb-3 drop-shadow-md">
          {active?.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-white/80 mb-4">
          <span className="text-anime-neon-blue font-bold">⭐ {active?.rating} Rating</span>
          <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
          <span>{active?.year}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
          <span>{active?.studio}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-white/20" />
          <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] uppercase font-semibold text-white">{active?.status}</span>
        </div>
        <p className="text-white/60 text-xs md:text-sm line-clamp-3 mb-6 leading-relaxed font-sans max-w-xl">
          {active?.description}
        </p>

        {/* Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => onWatchNow(active.animeId)}
            className="flex items-center gap-2 bg-gradient-to-r from-anime-accent to-violet-600 hover:from-anime-accent hover:to-violet-500 text-white text-xs md:text-sm font-semibold px-6 py-2.5 rounded-full shadow-lg shadow-anime-accent/20 active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            Watch Now
          </button>
          <button 
            onClick={() => onNavigate('details', { animeId: active.animeId })}
            className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs md:text-sm font-semibold px-6 py-2.5 rounded-full transition-all cursor-pointer"
          >
            Show Details
          </button>
          {user && (
            <button 
              onClick={() => toggleFavorite(active.animeId)}
              className={`p-2.5 rounded-full border cursor-pointer transition-colors ${
                isFavorited 
                  ? 'bg-anime-pink/20 border-anime-pink text-anime-pink hover:bg-anime-pink/30' 
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'
              }`}
              title={isFavorited ? "Remove from Favorites" : "Add to Favorites"}
            >
              <Plus className={`w-4 h-4 ${isFavorited ? "rotate-45 transition-transform" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {/* Slider Indicators dot indicators */}
      <div className="absolute right-12 bottom-12 z-20 space-x-1.5 hidden md:flex">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-2.5 h-2.5 rounded-full transition-all ${i === current ? 'bg-anime-accent w-6' : 'bg-white/20'}`}
          />
        ))}
      </div>
    </div>
  );
};
export default HeroSlider;
