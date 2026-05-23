import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2, 
  Settings, RotateCcw, FastForward, Server, Subtitles, 
  Tv, Eye, CheckCircle2, Sliders, ListRestart, AlertCircle
} from 'lucide-react';
import { Episode, Anime } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface VideoPlayerConsoleProps {
  anime: Anime;
  episode: Episode;
  allEpisodes: Episode[];
  onPlayEpisode: (animeId: string, episodeId: string) => void;
  onNextEpisode?: () => void;
}

const isIframeUrl = (url: string) => {
  if (!url) return false;
  const lowercase = url.toLowerCase();
  return (
    lowercase.includes('mediadelivery.net') ||
    lowercase.includes('iframe.mediadelivery.net') ||
    lowercase.includes('youtube.com/embed/') ||
    lowercase.includes('youtube-nocookie.com/embed/') ||
    lowercase.includes('vimeo.com/video/') ||
    lowercase.includes('/embed/') ||
    (lowercase.includes('/play/') && !lowercase.endsWith('.mp4') && !lowercase.endsWith('.m3u8') && !lowercase.endsWith('.webm'))
  );
};

const getEmbedUrl = (url: string) => {
  if (!url) return '';
  let cleanUrl = url.trim();

  // Convert player.mediadelivery.net/play/ to standard embed link: iframe.mediadelivery.net/embed/
  if (cleanUrl.includes('mediadelivery.net')) {
    cleanUrl = cleanUrl
      .replace('player.mediadelivery.net/play/', 'iframe.mediadelivery.net/embed/')
      .replace('iframe.mediadelivery.net/play/', 'iframe.mediadelivery.net/embed/')
      .replace('player.mediadelivery.net/embed/', 'iframe.mediadelivery.net/embed/');
    return cleanUrl;
  }
  
  // Convert YouTube links to embed format
  if (cleanUrl.includes('youtube.com/watch?v=')) {
    const videoId = new URL(cleanUrl).searchParams.get('v');
    if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  } else if (cleanUrl.includes('youtu.be/')) {
    const parts = cleanUrl.split('/');
    const videoId = parts[parts.length - 1]?.split('?')[0];
    if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  }
  
  return cleanUrl;
};

export const VideoPlayerConsole: React.FC<VideoPlayerConsoleProps> = ({ 
  anime, 
  episode, 
  allEpisodes, 
  onPlayEpisode,
  onNextEpisode
}) => {
  const { addToWatchHistory, updateContinueWatching } = useAuth() as any;
  const videoRef = useRef<HTMLVideoElement>(null);

  // Check if link is an iframe embed player
  const isEmbed = isIframeUrl(episode.videoUrl);
  const embedSrc = getEmbedUrl(episode.videoUrl);

  // States
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [quality, setQuality] = useState('1080p FHD');
  const [subtitle, setSubtitle] = useState('English SUB');
  const [selectedServer, setSelectedServer] = useState('Multiplex Server (CDN)');
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [showFinishedOverlay, setShowFinishedOverlay] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  // Controls dropdown states
  const [activeMenu, setActiveMenu] = useState<'none' | 'speed' | 'quality' | 'subtitle' | 'server'>('none');

  // Load new episode handler for embeds (Auto register Watch History in app backend)
  useEffect(() => {
    if (isEmbed) {
      addToWatchHistory({
        animeId: anime.animeId,
        episodeId: episode.episodeId,
        episodeNumber: episode.episodeNumber,
        episodeTitle: episode.title,
        progress: 0,
        duration: 1440
      });
      // Initializing progress indicators so standard layouts are kept
      updateContinueWatching(anime.animeId, episode.episodeId, episode.episodeNumber, 15);
    }
  }, [episode.episodeId, isEmbed]);

  // Load new episode handler
  useEffect(() => {
    if (videoRef.current) {
      setVideoError(null);
      videoRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
      setShowSkipIntro(false);
      setShowFinishedOverlay(false);

      // Attempt autoplay
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          setIsPlaying(true);
        }).catch(err => {
          console.log("Autoplay blocked or required manual interaction", err);
          setIsPlaying(false);
        });
      }
    }
  }, [episode.episodeId, episode.videoUrl]);

  // Handle Skip Intro detection (Show between 10s and 45s)
  useEffect(() => {
    if (currentTime >= 10 && currentTime <= 50) {
      setShowSkipIntro(true);
    } else {
      setShowSkipIntro(false);
    }

    // Periodically save progress to Continue Watching (every 10 seconds or progress changes)
    if (currentTime > 5 && duration > 0) {
      const percentage = (currentTime / duration) * 100;
      updateContinueWatching(anime.animeId, episode.episodeId, episode.episodeNumber, percentage);
    }
  }, [currentTime, duration]);

  // Playback handlers
  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsPlaying(true);
        // Save to watch history on first play
        addToWatchHistory({
          animeId: anime.animeId,
          episodeId: episode.episodeId,
          episodeNumber: episode.episodeNumber,
          episodeTitle: episode.title,
          progress: Math.floor(videoRef.current?.currentTime || 0),
          duration: Math.floor(videoRef.current?.duration || 1440)
        });
      }).catch(err => console.warn(err));
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
    setShowFinishedOverlay(true);
    // Automatic Next Action after 5 seconds if multiple episodes exist
    const nextIdx = allEpisodes.findIndex(e => e.episodeId === episode.episodeId) + 1;
    if (nextIdx < allEpisodes.length && onNextEpisode) {
      setTimeout(() => {
        onPlayEpisode(anime.animeId, allEpisodes[nextIdx].episodeId);
      }, 5000);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const val = parseFloat(e.target.value);
      videoRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const state = !isMuted;
      videoRef.current.muted = state;
      setIsMuted(state);
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setActiveMenu('none');
  };

  const handleSkipIntroAction = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 90; // jump to 1m 30s
      setCurrentTime(90);
      setShowSkipIntro(false);
    }
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const toggleFullscreen = () => {
    const playerEl = videoRef.current;
    if (playerEl) {
      if (!document.fullscreenElement) {
        playerEl.requestFullscreen().catch(err => console.error(err));
      } else {
        document.exitFullscreen().catch(err => console.error(err));
      }
    }
  };

  return (
    <div className={`flex flex-col gap-6 ${theaterMode ? 'w-full max-w-none' : 'w-full'}`}>
      
      {/* Dynamic Player Screen Container */}
      <div 
        className={`relative aspect-[16/9] rounded-2xl overflow-hidden bg-black border border-white/5 shadow-2xl transition-all duration-300 ${
          theaterMode ? 'w-full max-h-[85vh]' : ''
        }`}
      >
        {isEmbed ? (
          <iframe
            src={embedSrc}
            className="w-full h-full border-0 rounded-2xl overflow-hidden bg-black"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="no-referrer"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              src={episode.videoUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={handleVideoEnded}
              onClick={handlePlayPause}
              playsInline
              autoPlay={false}
              preload="auto"
              className="w-full h-full object-contain cursor-pointer"
              onError={(e) => {
                const err = videoRef.current?.error;
                console.error("HTML Video Element Error:", err);
                if (err) {
                  if (err.code === 1) setVideoError("Playback aborted by administrative resource or user interaction.");
                  else if (err.code === 2) setVideoError("Network error: The streaming source could not be resolved. Please verify your connection or CDN links.");
                  else if (err.code === 3) setVideoError("Decode error: The video streaming format is corrupted or unsupported by your system.");
                  else if (err.code === 4) setVideoError("The video file could not be loaded. Please ensure this is a direct valid streamable file link (like .mp4, .mov, or .webm).");
                  else setVideoError(`Streaming failed (Code ${err.code})`);
                } else {
                  setVideoError("An unexpected system issue prevented this video from playing.");
                }
              }}
            />

            {/* Play Overlay if paused and no errors */}
            {!isPlaying && !videoError && !showFinishedOverlay && (
              <div 
                onClick={handlePlayPause}
                className="absolute inset-0 bg-black/40 hover:bg-black/50 transition-colors z-20 flex items-center justify-center cursor-pointer group animate-fade-in"
              >
                <div className="w-16 h-16 rounded-full bg-anime-pink/95 hover:bg-anime-pink text-white flex items-center justify-center shadow-[0_0_25px_rgba(253,30,121,0.5)] transform group-hover:scale-110 transition-all duration-300">
                  <Play className="w-7 h-7 fill-white translate-x-0.5" />
                </div>
                <div className="absolute bottom-16 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-widest text-white/80 bg-black/60 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/5 font-sans">
                  Click to Start Streaming
                </div>
              </div>
            )}

            {/* Error Overlay */}
            {videoError && (
              <div className="absolute inset-0 bg-neutral-950/95 z-40 flex flex-col items-center justify-center p-6 text-center text-white animate-fade-in">
                <AlertCircle className="w-12 h-12 text-anime-pink animate-pulse mb-3" />
                <h4 className="text-sm font-bold uppercase tracking-wider text-anime-pink font-display">Video Streaming Unresolved</h4>
                <p className="text-xs text-white/75 mt-2 max-w-sm font-sans leading-relaxed">
                  {videoError}
                </p>
                <div className="mt-4 flex flex-col gap-2 font-mono text-[9px] text-white/40">
                  <span className="break-all max-w-md bg-white/5 p-2 rounded-lg border border-white/5">
                    Target URL: {episode.videoUrl}
                  </span>
                  <span>Please ensure the link is a working URL. You can also paste another stream in Admin and try again.</span>
                </div>
                <button 
                  onClick={() => {
                    setVideoError(null);
                    if (videoRef.current) {
                      videoRef.current.load();
                      setTimeout(() => {
                        videoRef.current?.play().then(() => setIsPlaying(true)).catch(err => console.log(err));
                      }, 100);
                    }
                  }}
                  className="mt-6 px-4 py-2 bg-gradient-to-r from-anime-pink to-pink-600 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer font-sans text-white shadow-lg shadow-pink-900/30 active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5 animate-spin-reverse" />
                  <span>Retry Stream</span>
                </button>
              </div>
            )}

            {/* Skip Intro Floating Widget Indicator */}
            {showSkipIntro && (
              <button 
                onClick={handleSkipIntroAction}
                className="absolute bottom-16 right-6 z-30 bg-anime-accent hover:bg-anime-accent/90 text-white font-sans text-xs md:text-sm font-bold py-2.5 px-5 rounded-full shadow-2xl border border-white/10 flex items-center gap-2 animate-bounce cursor-pointer"
              >
                <FastForward className="w-4 h-4 fill-white animate-pulse" />
                Skip Opening (OTC)
              </button>
            )}

            {/* Finished / Auto Next Overlay */}
            {showFinishedOverlay && (
              <div className="absolute inset-0 bg-black/90 z-40 flex flex-col items-center justify-center text-white font-sans animate-fade-in p-6 text-center">
                <CheckCircle2 className="w-16 h-16 text-anime-neon-blue animate-bounce mb-4" />
                <h3 className="text-xl font-bold font-display">Completed Episode {episode.episodeNumber}</h3>
                <p className="text-white/60 text-xs mt-1.5 max-w-md">Streaming next episode automatically in 5 seconds...</p>
                <div className="mt-6 flex gap-3 h-10">
                  <button 
                    onClick={() => {
                      if (videoRef.current) {
                        videoRef.current.currentTime = 0;
                        videoRef.current.play();
                        setIsPlaying(true);
                        setShowFinishedOverlay(false);
                      }
                    }}
                    className="px-5 bg-white/10 hover:bg-white/15 rounded-full text-xs font-semibold cursor-pointer border border-white/10"
                  >
                    Replay Episode
                  </button>
                  {allEpisodes.findIndex(e => e.episodeId === episode.episodeId) + 1 < allEpisodes.length && (
                    <button 
                      onClick={() => {
                        const idx = allEpisodes.findIndex(e => e.episodeId === episode.episodeId) + 1;
                        onPlayEpisode(anime.animeId, allEpisodes[idx].episodeId);
                      }}
                      className="px-6 bg-anime-pink hover:bg-anime-pink/90 text-white font-bold rounded-full text-xs flex items-center gap-1 cursor-pointer"
                    >
                      Stream Next Now
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Customized HUD Video Control UI */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black via-black/60 to-transparent z-30 opacity-100 flex flex-col gap-2 font-mono text-xs">
              
              {/* Progress Timeline Scrubber slider */}
              <div className="flex items-center gap-3">
                <span className="text-white/80">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 accent-anime-accent bg-white/20 h-1.5 rounded-lg cursor-pointer"
                />
                <span className="text-white/80">{formatTime(duration)}</span>
              </div>

              {/* Buttons Row */}
              <div className="flex items-center justify-between mt-1">
                <div className="flex items-center gap-4">
                  {/* Play Pause */}
                  <button 
                    onClick={handlePlayPause}
                    className="p-1.5 text-white hover:text-anime-accent transition-colors"
                  >
                    {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
                  </button>

                  {/* Volume */}
                  <div className="flex items-center gap-2 group/volume">
                    <button onClick={toggleMute} className="text-white hover:text-anime-accent">
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-16 accent-white bg-white/30 h-1 rounded cursor-pointer group-hover/volume:w-20 transition-all"
                    />
                  </div>

                  {/* Stream Details */}
                  <div className="hidden md:flex items-center gap-1.5 text-white/50 text-[10px]">
                    <Eye className="w-3.5 h-3.5 text-anime-accent" />
                    <span>Streaming {anime.title} — EP {episode.episodeNumber}</span>
                  </div>
                </div>

                {/* Quick Actions selector panels */}
                <div className="flex items-center gap-3 relative text-white">
                  {/* Server selector */}
                  <button 
                    onClick={() => setActiveMenu(activeMenu === 'server' ? 'none' : 'server')}
                    className={`p-1.5 rounded hover:bg-white/10 flex items-center gap-1 text-[11px] cursor-pointer ${activeMenu === 'server' ? 'bg-anime-accent/30' : ''}`}
                    title="Select Stream Server"
                  >
                    <Server className="w-4 h-4 text-anime-neon-blue" />
                    <span className="hidden sm:inline">{selectedServer.split(' ')[0]}</span>
                  </button>

                  {/* Subtitles selector */}
                  <button 
                    onClick={() => setActiveMenu(activeMenu === 'subtitle' ? 'none' : 'subtitle')}
                    className={`p-1.5 rounded hover:bg-white/10 flex items-center gap-1 text-[11px] cursor-pointer ${activeMenu === 'subtitle' ? 'bg-anime-accent/30' : ''}`}
                    title="Select Subtitle track"
                  >
                    <Subtitles className="w-4 h-4 text-anime-pink" />
                    <span className="hidden sm:inline">{subtitle}</span>
                  </button>

                  {/* Quality selector */}
                  <button 
                    onClick={() => setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality')}
                    className={`p-1.5 rounded hover:bg-white/10 flex items-center gap-1 text-[11px] cursor-pointer ${activeMenu === 'quality' ? 'bg-anime-accent/30' : ''}`}
                    title="Adjust Video quality"
                  >
                    <Sliders className="w-4 h-4 text-violet-400" />
                    <span className="hidden sm:inline">{quality}</span>
                  </button>

                  {/* Speed rate */}
                  <button 
                    onClick={() => setActiveMenu(activeMenu === 'speed' ? 'none' : 'speed')}
                    className={`p-1.5 rounded hover:bg-white/10 text-[11px] cursor-pointer ${activeMenu === 'speed' ? 'bg-anime-accent/30' : ''}`}
                    title="Playback Rate"
                  >
                    {playbackSpeed}x
                  </button>

                  {/* Theater Mode */}
                  <button 
                    onClick={() => setTheaterMode(!theaterMode)}
                    className={`p-1.5 rounded hover:bg-white/10 hidden md:block cursor-pointer ${theaterMode ? 'text-anime-accent' : ''}`}
                    title="Toggle Theater Mode"
                  >
                    <Tv className="w-4 h-4" />
                  </button>

                  {/* Fullscreen */}
                  <button 
                    onClick={toggleFullscreen}
                    className="p-1.5 rounded hover:bg-white/10 cursor-pointer"
                    title="Toggle Fullscreen"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  {/* FLOATING OPTIONS POPUP MENU PANEL */}
                  {activeMenu !== 'none' && (
                    <div className="absolute bottom-10 right-0 w-52 glass-panel border border-white/10 rounded-xl p-2 shadow-2xl z-50 text-xs font-sans">
                      {/* SPEED */}
                      {activeMenu === 'speed' && (
                        <>
                          <span className="block px-2 py-1 text-[10px] uppercase tracking-wider text-white/40">Speed Rate</span>
                          {[0.5, 1, 1.25, 1.5, 2].map(rate => (
                            <button
                              key={rate}
                              onClick={() => handleSpeedChange(rate)}
                              className={`w-full text-left px-2 py-1.5 hover:bg-white/5 rounded text-xs flex items-center justify-between ${playbackSpeed === rate ? 'text-anime-accent font-bold' : ''}`}
                            >
                              <span>{rate}x</span>
                              {playbackSpeed === rate && <div className="w-1.5 h-1.5 rounded-full bg-anime-accent" />}
                            </button>
                          ))}
                        </>
                      )}

                      {/* QUALITY */}
                      {activeMenu === 'quality' && (
                        <>
                          <span className="block px-2 py-1 text-[10px] uppercase tracking-wider text-white/40">Adjust Quality</span>
                          {['1080p FHD', '720p HD', '480p SD', '360p Mobile', 'Auto Stream'].map(q => (
                            <button
                              key={q}
                              onClick={() => { setQuality(q); setActiveMenu('none'); }}
                              className={`w-full text-left px-2 py-1.5 hover:bg-white/5 rounded text-xs flex items-center justify-between ${quality === q ? 'text-anime-accent font-bold' : ''}`}
                            >
                              <span>{q}</span>
                              {quality === q && <div className="w-1.5 h-1.5 rounded-full bg-anime-accent" />}
                            </button>
                          ))}
                        </>
                      )}

                      {/* SUBTITLE */}
                      {activeMenu === 'subtitle' && (
                        <>
                          <span className="block px-2 py-1 text-[10px] uppercase tracking-wider text-white/40">Audio / Translation</span>
                          {['English SUB', 'Japanese RAW', 'Spanish SUB', 'French SUB', 'English DUB (Audio)'].map(sub => (
                            <button
                              key={sub}
                              onClick={() => { setSubtitle(sub); setActiveMenu('none'); }}
                              className={`w-full text-left px-2 py-1.5 hover:bg-white/5 rounded text-xs flex items-center justify-between ${subtitle === sub ? 'text-anime-pink font-bold' : ''}`}
                            >
                              <span>{sub}</span>
                              {subtitle === sub && <div className="w-1.5 h-1.5 rounded-full bg-anime-pink" />}
                            </button>
                          ))}
                        </>
                      )}

                      {/* SERVERS */}
                      {activeMenu === 'server' && (
                        <>
                          <span className="block px-2 py-1 text-[10px] uppercase tracking-wider text-white/40">Switch Cloud Server</span>
                          {['Multiplex Server (CDN)', 'HyperX Cloud', 'FiraCloud Premium', 'Direct Mirror secure', 'Backup Link v2'].map(srv => (
                            <button
                              key={srv}
                              onClick={() => { setSelectedServer(srv); setActiveMenu('none'); }}
                              className={`w-full text-left text-white px-2 py-1.5 hover:bg-white/5 rounded text-xs flex items-center justify-between ${selectedServer === srv ? 'text-anime-neon-blue font-bold' : ''}`}
                            >
                              <span>{srv}</span>
                              {selectedServer === srv && <div className="w-1.5 h-1.5 rounded-full bg-anime-neon-blue" />}
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </>
        )}
      </div>

    </div>
  );
};
export default VideoPlayerConsole;
