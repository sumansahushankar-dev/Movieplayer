import React, { useState } from 'react';
import { Search, Bell, User, Film, LogOut, LayoutDashboard, Compass, Heart, History, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface HeaderProps {
  onNavigate: (view: string, extra?: any) => void;
  activeView: string;
  onSearch: (query: string) => void;
  animeList: any[];
}

export const Header: React.FC<HeaderProps> = ({ onNavigate, activeView, onSearch, animeList }) => {
  const { user, logout, isFirebaseDemoMode, mockLoginAs } = useAuth() as any;
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showDemoSelector, setShowDemoSelector] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    onSearch(val);
    setShowSearchSuggestions(val.length > 0);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('search', { query: searchQuery });
      setShowSearchSuggestions(false);
    }
  };

  const filteredSuggestions = searchQuery.trim() 
    ? animeList.filter(a => (a.title || '').toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5)
    : [];

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/5 px-4 md:px-8 py-3 flex items-center justify-between">
      {/* Logo */}
      <div 
        onClick={() => onNavigate('home')} 
        className="flex items-center gap-2 cursor-pointer group"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-anime-accent to-anime-pink flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
          <Film className="w-5 h-5 text-white" />
        </div>
        <div>
          <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-white via-violet-300 to-anime-neon-blue bg-clip-text text-transparent">
            AnimeVerse
          </span>
          <span className="block text-[9px] font-mono tracking-widest text-anime-neon-blue uppercase">STREAMING PREMIUM</span>
        </div>
      </div>

      {/* Navigation Desk */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-white/70">
        <button 
          onClick={() => onNavigate('home')} 
          className={`hover:text-white transition-colors cursor-pointer ${activeView === 'home' ? 'text-white font-semibold' : ''}`}
        >
          Home
        </button>
        <button 
          onClick={() => onNavigate('search', { genre: 'Fantasy' })} 
          className="hover:text-white transition-colors cursor-pointer"
        >
          Fantasy
        </button>
        <button 
          onClick={() => onNavigate('search', { genre: 'Action' })} 
          className="hover:text-white transition-colors cursor-pointer"
        >
          Action
        </button>
        {user?.role === UserRole.ADMIN && (
          <button 
            onClick={() => onNavigate('admin')} 
            className={`flex items-center gap-1 text-anime-neon-blue font-semibold hover:text-white transition-colors cursor-pointer ${activeView === 'admin' ? 'border-b-2 border-anime-neon-blue' : ''}`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Admin Panel
          </button>
        )}
      </nav>

      {/* Outer Controls */}
      <div className="flex items-center gap-4">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative hidden sm:block w-48 md:w-64">
          <input
            type="text"
            placeholder="Search anime..."
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => setShowSearchSuggestions(searchQuery.length > 0)}
            onBlur={() => setTimeout(() => setShowSearchSuggestions(false), 200)}
            className="w-full bg-white/5 border border-white/10 rounded-full py-1.5 pl-4 pr-10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-anime-accent focus:ring-1 focus:ring-anime-accent bg-opacity-40 transition-all font-sans"
          />
          <Search className="absolute right-3.5 top-2 w-4 h-4 text-white/40" />
          
          {/* Suggestions Dropdown */}
          {showSearchSuggestions && filteredSuggestions.length > 0 && (
            <div className="absolute top-11 right-0 w-72 glass-panel border border-white/10 rounded-xl p-2 shadow-2xl z-50 animate-fade-in">
              <span className="block px-3 py-1 text-[10px] uppercase tracking-wider text-white/40 font-semibold font-sans">Live Results</span>
              {filteredSuggestions.map(anime => (
                <div
                  key={anime.animeId}
                  onClick={() => {
                    onNavigate('details', { animeId: anime.animeId });
                    setSearchQuery('');
                  }}
                  className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer transition-colors"
                >
                  <img src={anime.poster} alt={anime.title} className="w-10 h-14 object-cover rounded" />
                  <div>
                    <span className="block text-xs font-semibold text-white line-clamp-1">{anime.title}</span>
                    <span className="text-[10px] text-white/50">{anime.studio} • ⭐ {anime.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </form>

        {/* Demo Mode Role Switcher */}
        {isFirebaseDemoMode && (
          <div className="relative">
            <button 
              onClick={() => setShowDemoSelector(!showDemoSelector)}
              className="flex items-center gap-1.5 px-3 py-1 bg-violet-950/40 border border-violet-500/20 text-violet-300 rounded-full text-[11px] font-mono hover:bg-violet-900/30 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-anime-pink animate-pulse" />
              Demo Roles
            </button>
            {showDemoSelector && (
              <div className="absolute right-0 mt-2 w-44 glass-panel border border-violet-500/20 rounded-xl p-2 shadow-2xl z-50 font-mono text-xs">
                <span className="block px-2.5 py-1 text-[9px] text-white/40 uppercase">Select Profile</span>
                <button 
                  onClick={() => { mockLoginAs(UserRole.ADMIN, 'sumansahushankar@gmail.com'); setShowDemoSelector(false); }}
                  className="w-full text-left p-1.5 hover:bg-white/5 rounded text-anime-neon-blue flex items-center justify-between"
                >
                  <span>Admin</span>
                  <span className="text-[8px] bg-cyan-950 px-1 rounded text-cyan-300">Default</span>
                </button>
                <button 
                  onClick={() => { mockLoginAs(UserRole.USER, 'fan@gmail.com'); setShowDemoSelector(false); }}
                  className="w-full text-left p-1.5 hover:bg-white/5 rounded text-white"
                >
                  Standard User
                </button>
                <button 
                  onClick={() => { logout(); setShowDemoSelector(false); }}
                  className="w-full text-left p-1.5 hover:bg-red-950/30 rounded text-red-400"
                >
                  Reset Guest
                </button>
              </div>
            )}
          </div>
        )}

        {/* User profile details */}
        {user ? (
          <div className="relative">
            <div 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <img 
                src={user.avatar} 
                alt={user.name} 
                className="w-8 h-8 rounded-full border border-anime-accent/30 object-cover group-hover:scale-105 transition-transform" 
              />
              <span className="hidden sm:inline text-xs font-medium text-white/90 group-hover:text-white line-clamp-1 max-w-[100px]">{user.name}</span>
            </div>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-52 glass-panel border border-white/10 rounded-xl p-2 shadow-2xl z-50">
                <div className="px-3 py-2 border-b border-white/5 mb-1.5">
                  <span className="block text-xs font-semibold text-white truncate">{user.name}</span>
                  <span className="block text-[10px] text-white/40 truncate">{user.email}</span>
                  <span className="inline-block mt-1 text-[9px] bg-anime-accent/20 text-anime-accent px-1.5 py-0.5 rounded uppercase font-semibold">
                    {user.role}
                  </span>
                </div>
                
                <button 
                  onClick={() => { onNavigate('profile'); setShowProfileMenu(false); }}
                  className="w-full flex items-center gap-2 p-2 hover:bg-white/5 rounded-lg text-xs text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-anime-neon-blue" />
                  Account Settings
                </button>
                <button 
                  onClick={() => { onNavigate('profile', { tab: 'favorites' }); setShowProfileMenu(false); }}
                  className="w-full flex items-center gap-2 p-2 hover:bg-white/5 rounded-lg text-xs text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-anime-pink" />
                  Favorites List
                </button>
                <button 
                  onClick={() => { onNavigate('profile', { tab: 'history' }); setShowProfileMenu(false); }}
                  className="w-full flex items-center gap-2 p-2 hover:bg-white/5 rounded-lg text-xs text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <History className="w-4 h-4 text-violet-400" />
                  Watch History
                </button>
                
                <div className="h-[1px] bg-white/5 my-1" />
                
                <button 
                  onClick={async () => { await logout(); setShowProfileMenu(false); onNavigate('home'); }}
                  className="w-full flex items-center gap-2 p-2 hover:bg-red-950/20 text-red-400 rounded-lg text-xs transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        ) : (
          <button 
            onClick={() => onNavigate('login')}
            className="px-4 py-1.5 bg-gradient-to-r from-anime-accent to-violet-700 hover:from-anime-accent hover:to-violet-600 font-sans hover:grow font-semibold text-xs rounded-full text-white shadow-lg shadow-violet-950/30 active:scale-95 transition-all cursor-pointer"
          >
            Access / Join
          </button>
        )}
      </div>
    </header>
  );
};
export default Header;
