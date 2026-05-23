import React, { useState, useEffect } from 'react';
import { 
  Play, Heart, Star, Compass, Clock, RotateCcw, 
  MessageSquare, LayoutDashboard, Search, Bell, X, 
  User, Check, ChevronRight, History, Settings, ExternalLink, Bookmark, Film
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { dbService } from './dbService';
import { Anime, Episode, Announcement, UserRole } from './types';
import Header from './components/Header';
import HeroSlider from './components/HeroSlider';
import AnimeCard from './components/AnimeCard';
import WatchHistoryRow from './components/WatchHistoryRow';
import VideoPlayerConsole from './components/VideoPlayerConsole';
import CommentsSection from './components/CommentsSection';
import AdminPanelComponent from './components/AdminPanelComponent';
import AuthScreen from './components/AuthModals';

// Standard Genre categories
const GENRES = ['All Shows', 'Action', 'Adventure', 'Fantasy', 'Drama', 'Suspense', 'Comedy'];

export function AppContent() {
  const { user, loginWithGoogle, toggleFavorite, isFirebaseDemoMode } = useAuth() as any;

  // View Router state
  const [activeView, setActiveView] = useState<string>('home');
  const [selectedAnimeId, setSelectedAnimeId] = useState<string>('');
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>('');
  
  // Custom queries
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All Shows');
  const [profileActiveTab, setProfileActiveTab] = useState<'favorites' | 'history' | 'settings'>('favorites');

  // Core datasets
  const [animeList, setAnimeList] = useState<Anime[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // States inside views
  const [activeAnime, setActiveAnime] = useState<Anime | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(null);
  const [animeEpisodes, setAnimeEpisodes] = useState<Episode[]>([]);

  // Profile Form States
  const [profileNameInput, setProfileNameInput] = useState('');
  const [profileAvatarInput, setProfileAvatarInput] = useState('');

  // Initial Loads
  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileNameInput(user.name);
      setProfileAvatarInput(user.avatar);
    }
  }, [user]);

  // Load details whenever active ID changes
  useEffect(() => {
    if (selectedAnimeId) {
      const found = animeList.find(a => a.animeId === selectedAnimeId);
      if (found) {
        setActiveAnime(found);
        loadEpisodesOfAnime(found.animeId);
      }
    }
  }, [selectedAnimeId, animeList]);

  // Load episodes of catalog
  const loadEpisodesOfAnime = async (animeId: string) => {
    try {
      const eps = await dbService.getEpisodes(animeId);
      setAnimeEpisodes(eps);
      if (eps.length > 0 && !selectedEpisodeId) {
        setSelectedEpisodeId(eps[0].episodeId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedEpisodeId && animeEpisodes.length > 0) {
      const foundEp = animeEpisodes.find(ep => ep.episodeId === selectedEpisodeId);
      if (foundEp) {
        setActiveEpisode(foundEp);
      }
    }
  }, [selectedEpisodeId, animeEpisodes]);

  const loadCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const list = await dbService.getAnimeList();
      const annList = await dbService.getAnnouncements();
      
      setAnimeList(list);
      setAnnouncements(annList);
      
      // Auto trigger first live announcement as banner popup
      if (annList.length > 0) {
        setActiveAnnouncement(annList[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingCatalog(false);
    }
  };

  const handleNavigate = (view: string, extra?: any) => {
    setActiveView(view);
    window.scrollTo(0, 0);

    if (view === 'details' && extra?.animeId) {
      setSelectedAnimeId(extra.animeId);
      setSelectedEpisodeId('');
    } else if (view === 'watch' && extra?.animeId) {
      setSelectedAnimeId(extra.animeId);
      if (extra.episodeId) {
        setSelectedEpisodeId(extra.episodeId);
      } else {
        setSelectedEpisodeId('');
      }
    } else if (view === 'search') {
      if (extra?.genre) {
        setSelectedGenre(extra.genre);
      } else {
        setSelectedGenre('All Shows');
      }
      if (extra?.query) {
        setSearchQuery(extra.query);
      }
    } else if (view === 'profile') {
      if (extra?.tab) {
        setProfileActiveTab(extra.tab);
      }
    }
  };

  const handleSaveProfileSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await dbService.saveUserProfile({
        ...user,
        name: profileNameInput,
        avatar: profileAvatarInput
      });
      alert('Profile configurations updated successfully!');
    } catch (err) {
      console.error(err);
    }
  };

  // Filter systems
  const filteredCatalog = animeList.filter(anime => {
    const title = anime.title || '';
    const description = anime.description || '';
    const studio = anime.studio || '';
    const matchesSearch = searchQuery.trim() === '' || 
      title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      description.toLowerCase().includes(searchQuery.toLowerCase()) || 
      studio.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesGenre = selectedGenre === 'All Shows' || anime.genres.includes(selectedGenre);
    
    return matchesSearch && matchesGenre;
  });

  const trendingAnime = [...animeList].sort((a, b) => b.views - a.views).slice(0, 4);
  const latestEpisodesList = [...animeList].slice(0, 4);

  return (
    <div className="min-h-screen bg-anime-purple-dark text-white selection:bg-anime-pink selection:text-white flex flex-col font-sans">
      
      {/* Persistant Top Alert Announcement bulletin badge */}
      {activeAnnouncement && (
        <div className="bg-gradient-to-r from-anime-accent via-violet-950 to-anime-pink border-b border-violet-500/20 px-4 py-2.5 text-center text-xs text-white/90 flex items-center justify-center gap-3 relative animate-fade-in font-sans font-medium">
          <Bell className="w-4 h-4 text-anime-neon-blue animate-bounce shrink-0" />
          <span>
            <strong className="text-anime-neon-blue font-bold tracking-wide mr-1.5 uppercase font-mono bg-cyan-950 px-1.5 py-0.5 rounded text-[9px] border border-cyan-500/10">ALERT:</strong> 
            {activeAnnouncement.title} — {activeAnnouncement.message}
          </span>
          <button 
            onClick={() => setActiveAnnouncement(null)}
            className="p-1 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            title="Dismiss Announcement"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Persistent Navigation header HUD */}
      <Header 
        onNavigate={handleNavigate} 
        activeView={activeView} 
        onSearch={(q) => { setSearchQuery(q); handleNavigate('search'); }}
        animeList={animeList}
      />

      {/* Main Container Layout */}
      <main className="flex-1 px-4 md:px-8 py-6 max-w-7xl mx-auto w-full">

        {/* --- 1. HOME VIEW DISPLAY --- */}
        {activeView === 'home' && (
          <div className="flex flex-col gap-10">
            {/* Featured Slider */}
            <HeroSlider 
              slides={animeList.slice(0, 3)} 
              onWatchNow={(animeId) => handleNavigate('watch', { animeId })}
              onNavigate={handleNavigate}
            />

            {/* Continue Watching List Row */}
            <WatchHistoryRow 
              animeList={animeList} 
              onPlayEpisode={(animeId, episodeId) => handleNavigate('watch', { animeId, episodeId })}
            />

            {/* Category / Genre Filter pills */}
            <div className="flex flex-col gap-4 font-sans border-b border-white/5 pb-6">
              <span className="text-xs uppercase font-mono tracking-widest text-anime-neon-blue font-bold">EXPLORE BY CATEGORIES</span>
              <div className="flex flex-wrap items-center gap-2">
                {GENRES.map(genre => (
                  <button
                    key={genre}
                    onClick={() => { setSelectedGenre(genre); handleNavigate('search', { genre }); }}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                      selectedGenre === genre 
                        ? 'bg-anime-accent text-white shadow-lg' 
                        : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid display modules */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              
              {/* Left Column: Anime grid lists */}
              <div className="lg:col-span-3">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold tracking-tight text-white font-display flex items-center gap-2">
                    <Compass className="w-5 h-5 text-anime-accent" />
                    Latest Releases
                  </h2>
                </div>

                {loadingCatalog ? (
                  <div className="py-20 text-center text-white/30 font-mono text-xs animate-pulse">
                    Streaming active catalog feeds... Please wait...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-6">
                    {animeList.map(anime => (
                      <AnimeCard 
                        key={anime.animeId} 
                        anime={anime} 
                        onNavigate={handleNavigate}
                        onWatchNow={(id) => handleNavigate('watch', { animeId: id })}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Sidebar Top-Rankings details */}
              <div className="lg:col-span-1 flex flex-col gap-6">
                <div>
                  <h3 className="text-sm uppercase tracking-widest text-anime-pink font-bold font-mono mb-4 flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-anime-pink text-anime-pink" />
                    Trending Hits
                  </h3>
                  
                  <div className="space-y-4">
                    {trendingAnime.map((item, index) => (
                      <div 
                        key={item.animeId}
                        onClick={() => handleNavigate('details', { animeId: item.animeId })}
                        className="flex gap-3 bg-white/2 hover:bg-white/5 border border-white/5 p-2 rounded-xl cursor-pointer group transition-colors"
                      >
                        {/* Static counter */}
                        <div className="w-7 flex items-center justify-center font-display font-black text-xl text-white/20 italic group-hover:text-anime-pink transition-colors">
                          0{index + 1}
                        </div>
                        <img src={item.poster} alt={item.title} className="w-12 h-16 object-cover rounded shadow" />
                        <div className="flex-1">
                          <span className="block text-xs font-bold text-white line-clamp-1 group-hover:text-anime-pink transition-colors">{item.title}</span>
                          <span className="block text-[10px] text-white/40 mt-1">{item.studio}</span>
                          <span className="inline-block text-[9px] font-mono text-anime-neon-blue mt-0.5">⭐ {item.rating} • {item.views.toLocaleString()} views</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-anime-purple-light/20 to-pink-950/10 border border-white/5 rounded-2xl p-4 text-xs">
                  <span className="block font-bold text-white font-display mb-1">🎁 VIP Streams Activated</span>
                  <p className="text-white/50 leading-relaxed mb-3">Claim and authenticate your account to unlock personalized recommendations, track histories, and custom discussion comment threads immediately!</p>
                  <button 
                    onClick={() => handleNavigate('login')}
                    className="w-full py-1.5 bg-gradient-to-r from-anime-pink to-pink-600 font-sans tracking-wide text-[10px] font-bold uppercase rounded-lg text-center"
                  >
                    Set Up Profile
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* --- 2. ANIME DETAILS VIEW DISPLAY --- */}
        {activeView === 'details' && activeAnime && (
          <div className="flex flex-col gap-10 font-sans text-white animate-fade-in">
            {/* Banner Layout */}
            <div className="relative w-full h-[240px] md:h-[350px] overflow-hidden rounded-2xl border border-white/5 shadow-xl bg-zinc-950">
              <div className="absolute inset-0 bg-gradient-to-t from-anime-purple-dark via-anime-purple-dark/30 to-transparent z-10" />
              <img 
                src={activeAnime.banner} 
                alt={activeAnime.title} 
                className="w-full h-full object-cover object-top filter brightness-75 scale-102" 
              />
              <div className="absolute bottom-6 left-6 md:left-12 z-20">
                <span className="block text-[11px] font-mono uppercase tracking-widest text-anime-neon-blue font-bold">SHOW SPECIFICATIONS</span>
                <h1 className="font-display font-extrabold text-2xl md:text-4xl tracking-tight leading-tight mt-1">{activeAnime.title}</h1>
              </div>
            </div>

            {/* Split specifications */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              
              {/* Left Side: Poster and Key Properties */}
              <div className="lg:col-span-1 flex flex-col gap-5">
                <img src={activeAnime.poster} alt={activeAnime.title} className="w-full aspect-[3/4] object-cover rounded-2xl shadow-xl border border-white/5" />
                
                <div className="glass-card border border-white/5 rounded-2xl p-4.5 flex flex-col gap-3 font-mono text-xs text-white/70">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-white/40">Studio</span>
                    <span className="font-bold text-white">{activeAnime.studio}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-white/40">Status</span>
                    <span className="font-bold text-anime-neon-blue">{activeAnime.status}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-white/40">Year Released</span>
                    <span className="font-medium text-white">{activeAnime.year}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-white/40">Audit Score</span>
                    <span className="font-bold text-amber-400">⭐ {activeAnime.rating}</span>
                  </div>
                </div>
              </div>

              {/* Right Side: Synopsis, Actions, Episodes, and Related */}
              <div className="lg:col-span-3 flex flex-col gap-8 leading-relaxed font-sans">
                <div>
                  <h3 className="text-lg font-bold font-display tracking-tight text-white mb-2">Synopsis</h3>
                  <p className="text-white/70 text-sm leading-relaxed pr-4 font-sans">{activeAnime.description}</p>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {user && (
                    <button
                      onClick={() => toggleFavorite(activeAnime.animeId)}
                      className={`px-5 py-2 border rounded-full text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                        user.favorites.includes(activeAnime.animeId)
                          ? 'bg-anime-pink border-anime-pink text-white'
                          : 'bg-white/5 border-white/10 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-white" />
                      {user.favorites.includes(activeAnime.animeId) ? 'Favorited' : 'Bookmark to My List'}
                    </button>
                  )}
                  {animeEpisodes.length > 0 && (
                    <button
                      onClick={() => handleNavigate('watch', { animeId: activeAnime.animeId, episodeId: animeEpisodes[0].episodeId })}
                      className="px-6 py-2 bg-gradient-to-r from-anime-accent to-pink-600 hover:from-anime-accent hover:to-pink-500 font-bold text-xs rounded-full flex items-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all text-white"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      Watch Episode 1 Now
                    </button>
                  )}
                </div>

                {/* Episode Records list */}
                <div>
                  <h3 className="text-lg font-bold font-display tracking-tight text-white mb-4">Episode Guide ({animeEpisodes.length} Episodes)</h3>
                  
                  {animeEpisodes.length === 0 ? (
                    <div className="bg-white/2 rounded-2xl p-8 border border-white/5 text-center text-white/40 text-xs">
                      Episodes currently indexing. This anime catalog may be an upcoming release!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {animeEpisodes.map(ep => (
                        <div 
                          key={ep.episodeId}
                          onClick={() => handleNavigate('watch', { animeId: activeAnime.animeId, episodeId: ep.episodeId })}
                          className="flex gap-4 p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 hover:border-anime-accent/25 transition-all cursor-pointer items-center"
                        >
                          <img src={ep.thumbnail} alt={ep.title} className="w-20 aspect-[16/9] object-cover rounded-lg shadow-md" />
                          <div className="flex-1">
                            <span className="block text-[9px] font-mono text-anime-accent font-semibold tracking-wider">EPISODE {ep.episodeNumber}</span>
                            <span className="block text-xs font-bold text-white line-clamp-1 mt-0.5">{ep.title}</span>
                            <span className="block text-[10px] text-white/40 mt-1 font-mono">Duration: {ep.duration}</span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-white/30" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sub-trailer wrapper code */}
                {activeAnime.trailer && (() => {
                  const trailerStr = activeAnime.trailer.trim();
                  const isUrl = trailerStr.includes('://') || trailerStr.startsWith('//');
                  
                  if (!isUrl) {
                    return (
                      <div>
                        <h3 className="text-lg font-bold font-display tracking-tight text-white mb-4">Promotional Trailer Video</h3>
                        <div className="relative aspect-[16/9] w-full max-w-xl rounded-2xl overflow-hidden shadow-lg border border-white/5 bg-black">
                          <iframe
                            title="Anime trailer"
                            src={`https://www.youtube.com/embed/${trailerStr}?autoplay=0`}
                            className="w-full h-full border-0 absolute top-0 left-0"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    );
                  }

                  const lowercase = trailerStr.toLowerCase();
                  const isDirectVideo = (
                    lowercase.endsWith('.mp4') ||
                    lowercase.endsWith('.webm') ||
                    lowercase.endsWith('.ogg') ||
                    lowercase.endsWith('.mov') ||
                    lowercase.endsWith('.m3u8')
                  );

                  if (isDirectVideo) {
                    return (
                      <div>
                        <h3 className="text-lg font-bold font-display tracking-tight text-white mb-4">Promotional Trailer Video</h3>
                        <div className="relative aspect-[16/9] w-full max-w-xl rounded-2xl overflow-hidden shadow-lg border border-white/5 bg-black">
                          <video
                            src={trailerStr}
                            controls
                            playsInline
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                    );
                  }

                  let embedSrc = trailerStr;
                  if (lowercase.includes('mediadelivery.net')) {
                    embedSrc = trailerStr
                      .replace('player.mediadelivery.net/play/', 'iframe.mediadelivery.net/embed/')
                      .replace('iframe.mediadelivery.net/play/', 'iframe.mediadelivery.net/embed/')
                      .replace('player.mediadelivery.net/embed/', 'iframe.mediadelivery.net/embed/');
                  } else if (lowercase.includes('youtube.com/watch?v=')) {
                    try {
                      const videoId = new URL(trailerStr).searchParams.get('v');
                      if (videoId) embedSrc = `https://www.youtube.com/embed/${videoId}?autoplay=0`;
                    } catch(e){}
                  } else if (lowercase.includes('youtu.be/')) {
                    const parts = trailerStr.split('/');
                    const videoId = parts[parts.length - 1]?.split('?')[0];
                    if (videoId) embedSrc = `https://www.youtube.com/embed/${videoId}?autoplay=0`;
                  }

                  return (
                    <div>
                      <h3 className="text-lg font-bold font-display tracking-tight text-white mb-4">Promotional Trailer Video</h3>
                      <div className="relative aspect-[16/9] w-full max-w-xl rounded-2xl overflow-hidden shadow-lg border border-white/5 bg-black">
                        <iframe
                          title="Anime trailer"
                          src={embedSrc}
                          className="w-full h-full border-0 absolute top-0 left-0"
                          allowFullScreen
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>

            </div>
          </div>
        )}

        {/* --- 3. WATCH EPISODE VIEW --- */}
        {activeView === 'watch' && activeAnime && activeEpisode && (
          <div className="flex flex-col gap-8 animate-fade-in font-sans text-white pb-12">
            
            {/* Main Video Deck */}
            <VideoPlayerConsole 
              anime={activeAnime} 
              episode={activeEpisode} 
              allEpisodes={animeEpisodes} 
              onPlayEpisode={(animeId, epId) => handleNavigate('watch', { animeId, episodeId: epId })}
              onNextEpisode={() => {
                const idx = animeEpisodes.findIndex(e => e.episodeId === activeEpisode.episodeId) + 1;
                if (idx < animeEpisodes.length) {
                  handleNavigate('watch', { animeId: activeAnime.animeId, episodeId: animeEpisodes[idx].episodeId });
                }
              }}
            />

            {/* Title / Description area */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b border-white/5 pb-6">
              <div className="flex-1 leading-snug">
                <span className="block text-xs font-mono font-bold text-anime-pink uppercase tracking-widest">
                  Episode {activeEpisode.episodeNumber}
                </span>
                <h2 className="text-lg md:text-2xl font-black font-display tracking-tight text-white mt-1">
                  {activeEpisode.title}
                </h2>
                <p className="text-white/50 text-xs mt-2 font-sans font-medium hover:text-white transition-colors cursor-pointer" onClick={() => handleNavigate('details', { animeId: activeAnime.animeId })}>
                  Series: {activeAnime.title} (Show Catalog • {activeAnime.studio})
                </p>
              </div>

              {/* Episode selector sidebar block */}
              <div className="w-full md:w-80 shrink-0">
                <span className="block text-[10px] font-mono uppercase tracking-widest text-white/40 mb-2.5">EPISODE MARATHON</span>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {animeEpisodes.map(ep => (
                    <div
                      key={ep.episodeId}
                      onClick={() => handleNavigate('watch', { animeId: activeAnime.animeId, episodeId: ep.episodeId })}
                      className={`flex gap-3 p-2 border rounded-xl cursor-pointer transition-all ${
                        ep.episodeId === activeEpisode.episodeId
                          ? 'bg-anime-pink/20 border-anime-pink text-white'
                          : 'bg-white/2 border-white/5 hover:bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      <img src={ep.thumbnail} alt={ep.title} className="w-14 aspect-[16/9] object-cover rounded-lg" />
                      <div className="flex-1">
                        <span className="block text-[9px] font-mono">EP {ep.episodeNumber}</span>
                        <span className="block text-[11px] font-bold line-clamp-1 leading-tight">{ep.title}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Comments block thread below */}
            <CommentsSection animeId={activeAnime.animeId} />
          </div>
        )}

        {/* --- 4. ADMIN PANEL TAB VIEW --- */}
        {activeView === 'admin' && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-black font-display text-white tracking-tight mb-6">Central Controls Operations Dashboard</h2>
            <AdminPanelComponent 
              onRefreshCatalog={loadCatalog} 
              animeList={animeList} 
            />
          </div>
        )}

        {/* --- 5. SEARCH SYSTEM HUD VIEW --- */}
        {activeView === 'search' && (
          <div className="flex flex-col gap-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white font-display">Search / Category catalog filter</h2>
                <span className="text-xs text-white/40 font-mono">Active matches: {filteredCatalog.length} records</span>
              </div>

              {/* Live search input inside page */}
              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  placeholder="Type anything to query shows..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-4 pr-10 text-xs text-white focus:outline-none focus:border-anime-accent placeholder-white/20"
                />
                <Search className="absolute right-3.5 top-2.5 w-4 h-4 text-white/40" />
              </div>
            </div>

            {/* Inline dynamic filter select */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-white/40 mr-2 font-mono">Genre filter:</span>
              {GENRES.map(genre => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1 rounded-full border text-[11px] cursor-pointer font-semibold transition-all ${
                    selectedGenre === genre 
                      ? 'bg-anime-accent border-anime-accent text-white shadow-md' 
                      : 'bg-white/2 border-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            {/* Results cards */}
            {filteredCatalog.length === 0 ? (
              <div className="py-20 text-center border border-white/5 rounded-2xl bg-white/2 text-white/40 font-mono text-xs">
                No streaming anime records match your active query " {searchQuery || selectedGenre} " parameter.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {filteredCatalog.map(anime => (
                  <AnimeCard 
                    key={anime.animeId} 
                    anime={anime} 
                    onNavigate={handleNavigate}
                    onWatchNow={(id) => handleNavigate('watch', { animeId: id })}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- 6. USER PROFILE MANAGER VIEW --- */}
        {activeView === 'profile' && (
          !user ? (
            <div className="flex flex-col items-center justify-center py-20 text-center font-sans">
              <div className="w-16 h-16 rounded-full bg-violet-950/40 border border-violet-500/20 flex items-center justify-center mb-4">
                <User className="w-8 h-8 text-anime-pink animate-pulse" />
              </div>
              <h3 className="text-lg font-bold">Access Profile Page</h3>
              <p className="text-white/50 text-xs max-w-xs mt-2 mb-6">You must be logged in to view your personalized profile attributes, favorites queue, and watch history records.</p>
              <button
                onClick={() => handleNavigate('login')}
                className="px-6 py-2 bg-gradient-to-r from-anime-accent to-pink-600 font-bold text-xs rounded-full cursor-pointer shadow-lg hover:scale-102 active:scale-95 transition-all text-white"
              >
                Log In Now
              </button>
            </div>
          ) : (
            <div className="font-sans text-white animate-fade-in max-w-4xl mx-auto pb-16">
              <div className="flex items-center gap-6 mb-8 bg-white/2 border border-white/5 rounded-2xl p-6 shadow-xl">
                <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full border-2 border-anime-accent object-cover shrink-0" />
                
                <div>
                  <span className="text-xs bg-anime-pink/20 text-anime-pink font-semibold px-2 py-0.5 rounded font-mono uppercase tracking-wide">
                    Member profile
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold font-display tracking-tight text-white mt-1">{user.name}</h2>
                  <span className="block text-[11px] text-white/30 font-mono mt-0.5">{user.email} • Assigned Role: {user.role}</span>
                </div>
              </div>

              {/* Internal Tabs */}
              <div className="flex border-b border-white/5 mb-6 text-xs text-center font-bold text-white/55">
                {[
                  { id: 'favorites', label: 'Bookmarked list', icon: Heart },
                  { id: 'history', label: 'Watch Logs history', icon: History },
                  { id: 'settings', label: 'Change user settings', icon: Settings }
                ].map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setProfileActiveTab(tab.id as any)}
                      className={`flex-1 pb-3 text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                        profileActiveTab === tab.id 
                          ? 'text-white border-b-2 border-anime-accent font-bold' 
                          : 'hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Tab content renders */}
              {profileActiveTab === 'favorites' && (
                <div>
                  {user.favorites.length === 0 ? (
                    <div className="py-16 text-center text-white/30 border border-white/5 rounded-2xl bg-white/2 font-mono text-xs">
                      Your collection bookmarks queue is blank. Navigate to shows cards and click the heart icon.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      {animeList
                        .filter(a => user.favorites.includes(a.animeId))
                        .map(anime => (
                          <AnimeCard 
                            key={anime.animeId} 
                            anime={anime} 
                            onNavigate={handleNavigate}
                            onWatchNow={(id) => handleNavigate('watch', { animeId: id })}
                          />
                        ))}
                    </div>
                  )}
                </div>
              )}

              {profileActiveTab === 'history' && (
                <div className="space-y-3">
                  {user.watchHistory.length === 0 ? (
                    <div className="py-16 text-center text-white/30 border border-white/5 rounded-2xl bg-white/2 font-mono text-xs">
                      No historic viewing logs tracked yet. Start watching anime episodes to start recording playback histories.
                    </div>
                  ) : (
                    user.watchHistory.map((item: any, i: number) => {
                      const matchedAnime = animeList.find(a => a.animeId === item.animeId);
                      return (
                        <div 
                          key={i} 
                          onClick={() => handleNavigate('watch', { animeId: item.animeId, episodeId: item.episodeId })}
                          className="p-3.5 bg-white/2 hover:bg-white/5 border border-white/5 rounded-xl flex items-center gap-4 justify-between cursor-pointer transition-all hover:scale-[1.01]"
                        >
                          <div className="flex items-center gap-3">
                            <Bookmark className="w-4 h-4 text-anime-pink" />
                            <div>
                              <span className="block text-xs font-bold text-white tracking-tight line-clamp-1">{item.episodeTitle}</span>
                              <span className="block text-[10px] text-white/40 mt-0.5">Series: {matchedAnime?.title || 'Unknown'} — EP {item.episodeNumber}</span>
                            </div>
                          </div>

                          <span className="text-[9px] font-mono text-white/30">{new Date(item.watchedAt).toLocaleDateString()}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {profileActiveTab === 'settings' && (
                <form onSubmit={handleSaveProfileSettings} className="glass-card border border-white/5 rounded-2xl p-6 flex flex-col gap-4 text-xs font-sans">
                  <span className="block text-[10px] uppercase tracking-wider font-bold text-anime-accent font-mono">User Attributes Editor</span>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-white/40 uppercase">Display User Name</label>
                      <input
                        type="text"
                        required
                        value={profileNameInput}
                        onChange={(e) => setProfileNameInput(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-accent"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-white/40 uppercase">Avatar Image link</label>
                      <input
                        type="text"
                        value={profileAvatarInput}
                        onChange={(e) => setProfileAvatarInput(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-accent font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-fit py-2 px-6 self-start bg-anime-accent font-bold text-white rounded-full shadow-lg active:scale-95 transition-all cursor-pointer mt-2"
                  >
                    Save Account Configurations
                  </button>
                </form>
              )}
            </div>
          )
        )}

        {/* --- 7. AUTH / REGISTER VIEW DISPLAY --- */}
        {activeView === 'login' && (
          <div className="animate-fade-in py-8">
            <AuthScreen 
              onSuccess={() => handleNavigate('profile')} 
              onNavigateHome={() => handleNavigate('home')} 
            />
          </div>
        )}

      </main>

      {/* Structured Dark Footer */}
      <footer className="bg-anime-purple-dark border-t border-white/5 mt-20 py-10 px-4 md:px-8 text-xs text-white/40 font-sans tracking-wide">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-anime-accent to-anime-pink flex items-center justify-center">
                <Film className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-display font-black text-white text-md tracking-tight">AnimeVerse</span>
            </div>
            <p className="leading-relaxed max-w-xs text-xs text-slate-400">Stream high-definition anime programs. Configured with a Zero-Trust client-first security posture.</p>
          </div>

          <div>
            <span className="block font-bold text-white/70 uppercase tracking-widest text-[10px] font-mono mb-3">SITEMAP LINKS</span>
            <div className="space-y-1.5 flex flex-col">
              <button onClick={() => handleNavigate('home')} className="hover:text-white text-left transition-colors">Go Home Index</button>
              <button onClick={() => handleNavigate('search')} className="hover:text-white text-left transition-colors">Category search grid</button>
              {user?.role === UserRole.ADMIN && (
                <button onClick={() => handleNavigate('admin')} className="hover:text-white text-left text-anime-neon-blue transition-colors">Central Operations Dashboard</button>
              )}
            </div>
          </div>

          <div>
            <span className="block font-bold text-white/70 uppercase tracking-widest text-[10px] font-mono mb-3">ENVIRONMENT SPEC</span>
            <p className="leading-relaxed text-slate-400">
              Active Sync Engine: {isFirebaseDemoMode ? 'Client Sandbox Storage (Demo Mode)' : 'Cloud Sync FireStore db'} <br />
              Secure Rules: Deployed v2 Fortress Policy <br />
              Time: 2026-05-23
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-white/30 font-mono">
          <span>© 1999 - 2026 AnimeVerse Streaming. All Rights Reserved.</span>
          <span className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer">
            Google Workspace OAuth Ready
            <ExternalLink className="w-3 h-3 text-anime-neon-blue" />
          </span>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
