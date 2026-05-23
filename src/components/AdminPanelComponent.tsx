import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Users, Film, Video, Eye, Plus, Trash2, Edit, AlertTriangle, 
  Sparkles, Megaphone, Shield, ShieldCheck, UserMinus, Search, ClipboardList,
  Cloud, Copy, ExternalLink, RefreshCw, FileText, Check, Upload, Folder, Key, Settings as SettingsIcon
} from 'lucide-react';
import { dbService } from '../dbService';
import { Anime, Episode, Announcement, UserProfile, UserRole } from '../types';

// Mock charts analytics data
const USER_GROWTH_DATA = [
  { month: 'Jan', users: 120 },
  { month: 'Feb', users: 240 },
  { month: 'Mar', users: 480 },
  { month: 'Apr', users: 810 },
  { month: 'May', users: 1430 }
];

const ANIME_VIEWS_DATA = [
  { name: 'AoT', views: 1250 },
  { name: 'Demon Slayer', views: 954 },
  { name: 'Jujutsu Kaisen', views: 1104 },
  { name: 'Frieren', views: 843 },
  { name: 'Solo Leveling', views: 654 }
];

const DAILY_TRAFFIC_DATA = [
  { day: 'Mon', hits: 3200 },
  { day: 'Tue', hits: 4500 },
  { day: 'Wed', hits: 3800 },
  { day: 'Thu', hits: 5100 },
  { day: 'Fri', hits: 6300 },
  { day: 'Sat', hits: 8200 },
  { day: 'Sun', hits: 7900 }
];

interface AdminProps {
  onRefreshCatalog: () => void;
  animeList: Anime[];
}

export const AdminPanelComponent: React.FC<AdminProps> = ({ onRefreshCatalog, animeList }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'anime' | 'episodes' | 'users' | 'broadcast' | 'media'>('dashboard');
  
  // Bunny.net states
  const [bunnyStorageZone, setBunnyStorageZone] = useState(() => 
    localStorage.getItem('bunny_storage_zone') || (import.meta as any).env.VITE_BUNNY_STORAGE_ZONE || 'anime-world'
  );
  const [bunnyApiKey, setBunnyApiKey] = useState(() => 
    localStorage.getItem('bunny_api_key') || (import.meta as any).env.VITE_BUNNY_API_KEY || 'd63cebf8-6f67-460a-97a9436bb576-a374-4733'
  );
  const [bunnyCdnUrl, setBunnyCdnUrl] = useState(() => 
    localStorage.getItem('bunny_cdn_url') || (import.meta as any).env.VITE_BUNNY_CDN_URL || 'https://anime-world.b-cdn.net'
  );

  const [bunnyFiles, setBunnyFiles] = useState<any[]>([]);
  const [loadingBunny, setLoadingBunny] = useState(false);
  const [bunnyError, setBunnyError] = useState<string | null>(null);
  const [bunnyUploadStatus, setBunnyUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [bunnyUploadPercent, setBunnyUploadPercent] = useState(0);
  const [uploadMessage, setUploadMessage] = useState('');
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);
  const [bunnyFileSearchTerm, setBunnyFileSearchTerm] = useState('');

  // State to track individual field upload status
  const [uploadingFields, setUploadingFields] = useState<Record<string, { uploading: boolean; error: string | null; success: boolean }>>({});

  // Helper method to upload a file on behalf of an active form field
  const handleFormItemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldKey: 'poster' | 'banner' | 'videoUrl' | 'thumbnail' | 'trailer') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFields(prev => ({ ...prev, [fieldKey]: { uploading: true, error: null, success: false } }));

    try {
      const cleanName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
      const uploadUrl = `https://storage.bunnycdn.com/${bunnyStorageZone}/${cleanName}`;

      const res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'AccessKey': bunnyApiKey,
          'Content-Type': file.type || 'application/octet-stream'
        },
        body: file
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Upload failed (401 Unauthorized). You might be using a Read-only access key. Please verify you registered your main Read/Write Access Key!");
        }
        throw new Error(`Upload failed with status: ${res.status}`);
      }

      const fileUrl = `${bunnyCdnUrl}/${cleanName}`;

      if (fieldKey === 'poster' || fieldKey === 'banner' || fieldKey === 'trailer') {
        setAnimeFormInput(prev => ({ ...prev, [fieldKey]: fileUrl }));
      } else {
        setEpisodeFormInput(prev => ({ ...prev, [fieldKey]: fileUrl }));
      }

      setUploadingFields(prev => ({ ...prev, [fieldKey]: { uploading: false, error: null, success: true } }));
      setTimeout(() => {
        setUploadingFields(prev => ({ ...prev, [fieldKey]: { uploading: false, error: null, success: false } }));
      }, 3000);
    } catch (err: any) {
      console.error("Individual form file upload failed:", err);
      setUploadingFields(prev => ({ ...prev, [fieldKey]: { uploading: false, error: err.message || 'File upload failed.', success: false } }));
    }
  };

  // States loaded from services
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);

  // Forms states
  const [showAnimeForm, setShowAnimeForm] = useState(false);
  const [editingAnime, setEditingAnime] = useState<Anime | null>(null);
  const [animeFormInput, setAnimeFormInput] = useState({
    title: '',
    description: '',
    poster: '',
    banner: '',
    genres: 'Action, Fantasy',
    year: '2024',
    studio: '',
    status: 'Ongoing' as 'Ongoing' | 'Completed' | 'Upcoming',
    trailer: ''
  });

  const [selectAnimeIdForEpisodes, setSelectAnimeIdForEpisodes] = useState('');
  const [episodeList, setEpisodeList] = useState<Episode[]>([]);
  const [showEpisodeForm, setShowEpisodeForm] = useState(false);
  const [episodeFormInput, setEpisodeFormInput] = useState({
    episodeNumber: '1',
    title: '',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&fit=crop&q=60',
    duration: '24:00'
  });

  const [announcementInput, setAnnouncementInput] = useState({
    title: '',
    message: '',
    type: 'info' as 'info' | 'warning' | 'success'
  });

  const [userSearchTerm, setUserSearchTerm] = useState('');

  // Initial loads
  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    if (selectAnimeIdForEpisodes) {
      loadAnimeEpisodes(selectAnimeIdForEpisodes);
    }
  }, [selectAnimeIdForEpisodes]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const u = await dbService.allUsers();
      const ann = await dbService.getAnnouncements();
      setUsers(u);
      setAnnouncements(ann);
      if (animeList.length > 0 && !selectAnimeIdForEpisodes) {
        setSelectAnimeIdForEpisodes(animeList[0].animeId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Bunny.net storage handlers
  useEffect(() => {
    if (activeTab === 'media') {
      loadBunnyFiles();
    }
  }, [activeTab, bunnyStorageZone, bunnyApiKey]);

  const loadBunnyFiles = async () => {
    if (!bunnyStorageZone || !bunnyApiKey) return;
    setLoadingBunny(true);
    setBunnyError(null);
    try {
      const res = await fetch(`https://storage.bunnycdn.com/${bunnyStorageZone}/`, {
        method: 'GET',
        headers: {
          'AccessKey': bunnyApiKey,
          'accept': 'application/json'
        }
      });
      if (!res.ok) {
        throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
      }
      const data = await res.json();
      setBunnyFiles(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error("Bunny storage fetch error:", err);
      setBunnyError(err.message || 'Failed to communicate with Bunny.net Storage Zone.');
    } finally {
      setLoadingBunny(false);
    }
  };

  const handleUploadBunnyFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBunnyUploadStatus('uploading');
    setBunnyUploadPercent(0);
    setUploadMessage(`Uploading "${file.name}"...`);

    try {
      const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uploadUrl = `https://storage.bunnycdn.com/${bunnyStorageZone}/${cleanName}`;

      const res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'AccessKey': bunnyApiKey,
          'Content-Type': file.type || 'application/octet-stream'
        },
        body: file
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Upload failed (401 Unauthorized). Check that you are utilizing your Read/Write Access Key (Main Password) instead of the Read-only Access Key!");
        }
        throw new Error(`Upload failed: status ${res.status}`);
      }

      setBunnyUploadStatus('success');
      setUploadMessage(`Successfully uploaded "${cleanName}"!`);
      loadBunnyFiles();
      setTimeout(() => {
        setBunnyUploadStatus('idle');
        setUploadMessage('');
      }, 4000);
    } catch (err: any) {
      console.error(err);
      setBunnyUploadStatus('error');
      setUploadMessage(err.message || 'File upload failed.');
    }
  };

  const handleDeleteBunnyFile = async (fileName: string) => {
    if (!confirm(`Are you sure you want to delete "${fileName}" from Bunny.net storage?`)) return;

    try {
      const res = await fetch(`https://storage.bunnycdn.com/${bunnyStorageZone}/${fileName}`, {
        method: 'DELETE',
        headers: {
          'AccessKey': bunnyApiKey
        }
      });

      if (!res.ok) {
        throw new Error(`Delete failed: status ${res.status}`);
      }

      alert(`Successfully deleted file: ${fileName}`);
      loadBunnyFiles();
    } catch (err: any) {
      alert(`Delete Error: ${err.message}`);
    }
  };

  const handleSaveBunnyCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('bunny_storage_zone', bunnyStorageZone);
    localStorage.setItem('bunny_api_key', bunnyApiKey);
    localStorage.setItem('bunny_cdn_url', bunnyCdnUrl);
    alert('Bunny.net Storage credentials saved successfully!');
    loadBunnyFiles();
  };

  const handleCopyCdnUrl = (fileName: string) => {
    const url = `${bunnyCdnUrl}/${fileName}`;
    navigator.clipboard.writeText(url);
    setCopiedFileId(fileName);
    setTimeout(() => setCopiedFileId(null), 2000);
  };

  const loadAnimeEpisodes = async (animeId: string) => {
    try {
      const list = await dbService.getEpisodes(animeId);
      setEpisodeList(list);
    } catch (err) {
      console.error(err);
    }
  };

  // --- ANIME CRUD ACTIONS ---
  const handleOpenAddAnime = () => {
    setEditingAnime(null);
    setAnimeFormInput({
      title: '',
      description: '',
      poster: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
      banner: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=1600&auto=format&fit=crop&q=80',
      genres: 'Action, Fantasy',
      year: new Date().getFullYear().toString(),
      studio: '',
      status: 'Ongoing',
      trailer: ''
    });
    setShowAnimeForm(true);
  };

  const handleOpenEditAnime = (anime: Anime) => {
    setEditingAnime(anime);
    setAnimeFormInput({
      title: anime.title,
      description: anime.description,
      poster: anime.poster,
      banner: anime.banner,
      genres: anime.genres.join(', '),
      year: anime.year,
      studio: anime.studio,
      status: anime.status,
      trailer: anime.trailer
    });
    setShowAnimeForm(true);
  };

  const handleAnimeFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedGenres = animeFormInput.genres.split(',').map(g => g.trim()).filter(Boolean);
    const id = editingAnime ? editingAnime.animeId : (animeFormInput.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const payload: Anime = {
      animeId: id,
      title: animeFormInput.title,
      description: animeFormInput.description,
      poster: animeFormInput.poster,
      banner: animeFormInput.banner,
      genres: parsedGenres,
      rating: editingAnime ? editingAnime.rating : '5.0',
      year: animeFormInput.year,
      studio: animeFormInput.studio || 'Studio MAPPA',
      status: animeFormInput.status,
      trailer: animeFormInput.trailer || 'VQGCKy_ZfR0',
      views: editingAnime ? editingAnime.views : 100,
      createdAt: editingAnime ? editingAnime.createdAt : new Date().toISOString()
    };

    try {
      if (editingAnime) {
        await dbService.updateAnime(payload);
      } else {
        await dbService.addAnime(payload);
      }
      setShowAnimeForm(false);
      onRefreshCatalog();
    } catch (err) {
      alert("Error saving study data");
    }
  };

  const handleDeleteAnime = async (id: string) => {
    if (confirm("Delete this anime? Delete operations are permanent and prune all listed episodes!")) {
      await dbService.deleteAnime(id);
      onRefreshCatalog();
    }
  };

  // --- EPISODE ACTIONS ---
  const handleAddEpisodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectAnimeIdForEpisodes) return;

    const payload: Episode = {
      episodeId: `ep-${selectAnimeIdForEpisodes}-${Math.random().toString(36).substr(2, 6)}`,
      animeId: selectAnimeIdForEpisodes,
      episodeNumber: episodeFormInput.episodeNumber,
      title: (episodeFormInput.title || `Episode ${episodeFormInput.episodeNumber}`).trim(),
      videoUrl: episodeFormInput.videoUrl.trim(),
      thumbnail: episodeFormInput.thumbnail.trim(),
      duration: episodeFormInput.duration.trim(),
      createdAt: new Date().toISOString()
    };

    await dbService.addEpisode(payload);
    setEpisodeFormInput(prev => ({ ...prev, episodeNumber: (parseInt(prev.episodeNumber) + 1).toString(), title: '' }));
    setShowEpisodeForm(false);
    loadAnimeEpisodes(selectAnimeIdForEpisodes);
  };

  const handleDeleteEpisode = async (epId: string) => {
    if (confirm("Remove this episode record?")) {
      await dbService.deleteEpisode(epId);
      loadAnimeEpisodes(selectAnimeIdForEpisodes);
    }
  };

  // --- USER ROLE & ACCESS MODERATION ---
  const handleToggleUserRole = async (targetUser: UserProfile) => {
    const nextRole = targetUser.role === UserRole.ADMIN ? UserRole.USER : UserRole.ADMIN;
    if (confirm(`Promote/demote ${targetUser.name} to ${nextRole.toUpperCase()} (RBAC Update)?`)) {
      const updated = { ...targetUser, role: nextRole };
      await dbService.saveUserProfile(updated);
      loadAdminData();
    }
  };

  const handleToggleBanUser = async (targetUser: UserProfile) => {
    const isBannedStr = targetUser.isBanned ? 'unban' : 'ban';
    if (confirm(`Strict Policy Enforcer: Are you absolutely sure you want to ${isBannedStr} ${targetUser.name}?`)) {
      const updated = { ...targetUser, isBanned: !targetUser.isBanned };
      await dbService.saveUserProfile(updated);
      loadAdminData();
    }
  };

  // --- ANNOUNCEMENT ANCHORS ---
  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementInput.title || !announcementInput.message) return;

    const payload: Announcement = {
      id: 'ann-' + Math.random().toString(36).substr(2, 9),
      title: announcementInput.title,
      message: announcementInput.message,
      type: announcementInput.type,
      createdAt: new Date().toISOString()
    };

    await dbService.addAnnouncement(payload);
    setAnnouncementInput({ title: '', message: '', type: 'info' });
    loadAdminData();
  };

  const handleDeleteAnnouncement = async (id: string) => {
    await dbService.deleteAnnouncement(id);
    loadAdminData();
  };

  // Filter users based on search
  const filteredUsers = users.filter(usr => 
    (usr.name || '').toLowerCase().includes(userSearchTerm.toLowerCase()) || 
    (usr.email || '').toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col lg:flex-row gap-8 text-white min-h-[600px] font-sans pb-16">
      
      {/* Sidebar Navigation Panel */}
      <div className="w-full lg:w-64 glass-card border border-white/5 rounded-2xl p-4 shrink-0 h-fit flex flex-col gap-1.5">
        <div className="p-3 border-b border-white/5 mb-3">
          <span className="block text-xs font-semibold text-anime-neon-blue uppercase tracking-widest font-mono">Administrative Engine</span>
          <span className="block text-[10px] text-white/40 mt-0.5">Role: Global Operations</span>
        </div>

        {[
          { tab: 'dashboard', label: 'Overview Analytics', icon: ClipboardList },
          { tab: 'anime', label: 'Anime Catalog', icon: Film },
          { tab: 'episodes', label: 'Episode Library', icon: Video },
          { tab: 'media', label: 'Bunny Media Library', icon: Cloud },
          { tab: 'users', label: 'User Governance', icon: Users },
          { tab: 'broadcast', label: 'Broadcaster Ticker', icon: Megaphone }
        ].map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                activeTab === item.tab 
                  ? 'bg-anime-accent text-white shadow-lg shadow-anime-accent/25' 
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Section Canvas */}
      <div className="flex-1 flex flex-col gap-6">

        {/* --- DASHBOARD TAB VIEW --- */}
        {activeTab === 'dashboard' && (
          <div className="flex flex-col gap-8">
            {/* Stats Deck */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { title: 'Operational Users', value: users.length, icon: Users, color: 'text-anime-neon-blue' },
                { title: 'Anime Shows', value: animeList.length, icon: Film, color: 'text-anime-accent' },
                { title: 'Total Playlists', value: 9, icon: Video, color: 'text-anime-pink' },
                { title: 'Estimated Views', value: '47,204', icon: Eye, color: 'text-violet-400' }
              ].map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <div key={i} className="glass-card border border-white/5 rounded-2xl p-4 flex flex-col gap-1.5 shadow-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-white/40 uppercase tracking-widest font-mono">{stat.title}</span>
                      <Icon className={`w-4 h-4 ${stat.color}`} />
                    </div>
                    <span className="text-xl md:text-2xl font-extrabold text-white tracking-tight">{stat.value}</span>
                  </div>
                );
              })}
            </div>

            {/* Recharts Analytics Charts Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* User growth - Area Chart */}
              <div className="glass-card border border-white/5 rounded-2xl p-5 flex flex-col gap-4">
                <span className="text-xs font-bold text-white tracking-tight">User Registrations Growth</span>
                <div className="h-60 w-full text-[10px] font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={USER_GROWTH_DATA}>
                      <defs>
                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a1e4d" />
                      <XAxis dataKey="month" stroke="#ffffff30" />
                      <YAxis stroke="#ffffff30" />
                      <Tooltip contentStyle={{ backgroundColor: '#180f30', border: 'none', borderRadius: '8px' }} />
                      <Area type="monotone" dataKey="users" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorUsers)" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Anime Views - Bar Chart */}
              <div className="glass-card border border-white/5 rounded-2xl p-5 flex flex-col gap-4">
                <span className="text-xs font-bold text-white tracking-tight">Popular Shows (Views in K)</span>
                <div className="h-60 w-full text-[10px] font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ANIME_VIEWS_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a1e4d" />
                      <XAxis dataKey="name" stroke="#ffffff30" />
                      <YAxis stroke="#ffffff30" />
                      <Tooltip contentStyle={{ backgroundColor: '#180f30', border: 'none', borderRadius: '8px' }} />
                      <Bar dataKey="views" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Daily Traffic - Area Chart */}
              <div className="glass-card border border-white/5 rounded-2xl p-5 md:col-span-2 flex flex-col gap-4">
                <span className="text-xs font-bold text-white tracking-tight">Active Traffic Hits Tracker</span>
                <div className="h-56 w-full text-[10px] font-mono">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={DAILY_TRAFFIC_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a1e4d" />
                      <XAxis dataKey="day" stroke="#ffffff30" />
                      <YAxis stroke="#ffffff30" />
                      <Tooltip contentStyle={{ backgroundColor: '#180f30', border: 'none', borderRadius: '8px' }} />
                      <Line type="monotone" dataKey="hits" stroke="#ec4899" strokeWidth={3} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- ANIME CATALOG MANAGER TAB --- */}
        {activeTab === 'anime' && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-display tracking-tight text-white flex items-center gap-2">
                Catalog Management
                <span className="text-xs text-white/40 font-sans">({animeList.length} shows)</span>
              </h3>
              <button 
                onClick={handleOpenAddAnime}
                className="flex items-center gap-1.5 px-4 py-2 bg-anime-neon-blue font-bold rounded-xl text-xs hover:bg-anime-neon-blue/90 cursor-pointer shadow-lg active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Show Record
              </button>
            </div>

            {/* Form Drawer (Inline Overlays) */}
            {showAnimeForm && (
              <form onSubmit={handleAnimeFormSubmit} className="glass-panel border border-white/10 rounded-2xl p-6 flex flex-col gap-4 animate-fade-in text-xs font-sans">
                <h4 className="font-bold text-sm text-anime-neon-blue font-display">{editingAnime ? `Edit ${editingAnime.title} (Properties)` : 'Add New Catalog record'}</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Show Title</label>
                    <input 
                      type="text" 
                      required
                      value={animeFormInput.title}
                      onChange={(e) => setAnimeFormInput({ ...animeFormInput, title: e.target.value })}
                      placeholder="e.g. Naruto"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Studio</label>
                    <input 
                      type="text" 
                      value={animeFormInput.studio}
                      onChange={(e) => setAnimeFormInput({ ...animeFormInput, studio: e.target.value })}
                      placeholder="e.g. MAPPA or ufotable"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-[10px] text-white/50 uppercase">Synopsis / description</label>
                    <textarea 
                      required 
                      rows={3} 
                      value={animeFormInput.description}
                      onChange={(e) => setAnimeFormInput({ ...animeFormInput, description: e.target.value })}
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-white/50 uppercase">Poster Image Link</label>
                      <label className="text-[10px] text-anime-neon-blue font-bold cursor-pointer flex items-center gap-1 hover:underline">
                        <Upload className="w-3 h-3" />
                        Upload
                        <input 
                          type="file" 
                          accept="image/*"
                          className="hidden" 
                          onChange={(e) => handleFormItemFileUpload(e, 'poster')}
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={animeFormInput.poster}
                        onChange={(e) => setAnimeFormInput({ ...animeFormInput, poster: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-20 focus:outline-none focus:border-anime-neon-blue w-full"
                      />
                      {uploadingFields['poster']?.uploading && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-anime-neon-blue font-mono">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Uploading...
                        </div>
                      )}
                      {uploadingFields['poster']?.success && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                          <Check className="w-3 h-3" />
                          Done!
                        </div>
                      )}
                    </div>
                    {uploadingFields['poster']?.error && (
                      <span className="text-[9px] text-red-500">{uploadingFields['poster']?.error}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-white/50 uppercase">Banner Image Link</label>
                      <label className="text-[10px] text-anime-neon-blue font-bold cursor-pointer flex items-center gap-1 hover:underline">
                        <Upload className="w-3 h-3" />
                        Upload
                        <input 
                          type="file" 
                          accept="image/*"
                          className="hidden" 
                          onChange={(e) => handleFormItemFileUpload(e, 'banner')}
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={animeFormInput.banner}
                        onChange={(e) => setAnimeFormInput({ ...animeFormInput, banner: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-20 focus:outline-none focus:border-anime-neon-blue w-full"
                      />
                      {uploadingFields['banner']?.uploading && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-anime-neon-blue font-mono">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Uploading...
                        </div>
                      )}
                      {uploadingFields['banner']?.success && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                          <Check className="w-3 h-3" />
                          Done!
                        </div>
                      )}
                    </div>
                    {uploadingFields['banner']?.error && (
                      <span className="text-[9px] text-red-500">{uploadingFields['banner']?.error}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Genres (comma separated)</label>
                    <input 
                      type="text" 
                      value={animeFormInput.genres}
                      onChange={(e) => setAnimeFormInput({ ...animeFormInput, genres: e.target.value })}
                      placeholder="e.g. Action, Drama, Fantasy"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-white/50 uppercase">Release Year</label>
                      <input 
                        type="text" 
                        value={animeFormInput.year}
                        onChange={(e) => setAnimeFormInput({ ...animeFormInput, year: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-white/50 uppercase">Status</label>
                      <select 
                        value={animeFormInput.status}
                        onChange={(e: any) => setAnimeFormInput({ ...animeFormInput, status: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-neon-blue"
                      >
                        <option value="Ongoing" className="bg-anime-purple-dark text-white">Ongoing</option>
                        <option value="Completed" className="bg-anime-purple-dark text-white">Completed</option>
                        <option value="Upcoming" className="bg-anime-purple-dark text-white">Upcoming</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5 justify-end">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] text-white/50 uppercase font-semibold">Video URL / CDN Trailer Link / YouTube ID</label>
                        <label className="text-[10px] text-anime-neon-blue font-bold cursor-pointer flex items-center gap-1 hover:underline">
                          <Upload className="w-3 h-3" />
                          Upload Promo
                          <input 
                            type="file" 
                            accept="video/*"
                            className="hidden" 
                            onChange={(e) => handleFormItemFileUpload(e, 'trailer')}
                          />
                        </label>
                      </div>
                      <div className="relative">
                        <input 
                          type="text" 
                          value={animeFormInput.trailer}
                          onChange={(e) => setAnimeFormInput({ ...animeFormInput, trailer: e.target.value })}
                          placeholder="e.g. LHtdkW7Z_vc or https://..."
                          className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-20 focus:outline-none focus:border-anime-neon-blue w-full font-mono text-[10px]"
                        />
                        {uploadingFields['trailer']?.uploading && (
                          <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-anime-neon-blue font-mono">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Uploading...
                          </div>
                        )}
                        {uploadingFields['trailer']?.success && (
                          <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                            <Check className="w-3 h-3" />
                            Done!
                          </div>
                        )}
                      </div>
                      {uploadingFields['trailer']?.error && (
                        <span className="text-[9px] text-red-500">{uploadingFields['trailer']?.error}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 mt-4">
                  <button 
                    type="button" 
                    onClick={() => setShowAnimeForm(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-white font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-6 py-2 bg-anime-neon-blue font-bold rounded-xl text-white shadow-lg active:scale-95 transition-all cursor-pointer"
                  >
                    Save Show Properties
                  </button>
                </div>
              </form>
            )}

            {/* List Table */}
            <div className="glass-card border border-white/5 rounded-2xl overflow-hidden shadow-xl truncate text-xs">
              <table className="w-full text-left font-sans">
                <thead className="bg-white/5 border-b border-white/5 font-bold uppercase tracking-widest text-[10px] text-white/50 font-mono">
                  <tr>
                    <th className="p-4">Cover</th>
                    <th className="p-4">Anime Details</th>
                    <th className="p-4">Genres</th>
                    <th className="p-4">Views</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {animeList.map(item => (
                    <tr key={item.animeId} className="hover:bg-white/2">
                      <td className="p-4">
                        <img src={item.poster} alt={item.title} className="w-10 h-14 object-cover rounded shadow" />
                      </td>
                      <td className="p-4">
                        <span className="block font-bold text-white text-sm">{item.title}</span>
                        <span className="block text-[10px] text-white/40 mt-0.5">{item.studio} • {item.year} • ⭐ {item.rating}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {item.genres.map(g => (
                            <span key={g} className="text-[9px] bg-white/5 border border-white/10 text-white/60 px-1.5 py-0.5 rounded">
                              {g}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 font-mono font-semibold text-white/75">{item.views.toLocaleString()}</td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-2 text-white/70">
                          <button 
                            onClick={() => handleOpenEditAnime(item)}
                            className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded hover:text-anime-neon-blue cursor-pointer"
                            title="Edit properties"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteAnime(item.animeId)}
                            className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded hover:text-red-400 cursor-pointer"
                            title="Prune card record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- EPISODES MANAGEMENT --- */}
        {activeTab === 'episodes' && (
          <div className="flex flex-col gap-5 text-xs font-sans">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-white/50 text-xs font-sans">Select Anime Show</span>
                <select
                  value={selectAnimeIdForEpisodes}
                  onChange={(e) => setSelectAnimeIdForEpisodes(e.target.value)}
                  className="bg-white/5 border border-white/10 rounded-xl py-2 px-4 focus:outline-none focus:border-anime-pink focus:ring-1 focus:ring-anime-pink bg-opacity-40 text-xs text-white"
                >
                  {animeList.map(a => (
                    <option key={a.animeId} value={a.animeId} className="bg-anime-purple-dark text-white">
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <button 
                onClick={() => setShowEpisodeForm(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-anime-pink font-bold rounded-xl text-xs hover:bg-anime-pink/90 cursor-pointer shadow-lg active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4" />
                Add Episode Record
              </button>
            </div>

            {/* Episode creation block */}
            {showEpisodeForm && (
              <form onSubmit={handleAddEpisodeSubmit} className="glass-panel border border-white/10 rounded-2xl p-6 flex flex-col gap-4 animate-fade-in">
                <h4 className="font-bold text-sm text-anime-pink font-display">Add Episode to {animeList.find(a => a.animeId === selectAnimeIdForEpisodes)?.title}</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Episode Number</label>
                    <input 
                      type="number" 
                      required
                      value={episodeFormInput.episodeNumber}
                      onChange={(e) => setEpisodeFormInput({ ...episodeFormInput, episodeNumber: e.target.value })}
                      placeholder="e.g. 1"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-pink"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Episode Title</label>
                    <input 
                      type="text" 
                      required
                      value={episodeFormInput.title}
                      onChange={(e) => setEpisodeFormInput({ ...episodeFormInput, title: e.target.value })}
                      placeholder="e.g. The Call of Duty"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-pink"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-white/50 uppercase">Video URL CDN Link</label>
                      <label className="text-[10px] text-anime-pink font-bold cursor-pointer flex items-center gap-1 hover:underline">
                        <Upload className="w-3 h-3" />
                        Upload Video (.mp4)
                        <input 
                          type="file" 
                          accept="video/*"
                          className="hidden" 
                          onChange={(e) => handleFormItemFileUpload(e, 'videoUrl')}
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        required
                        value={episodeFormInput.videoUrl}
                        onChange={(e) => setEpisodeFormInput({ ...episodeFormInput, videoUrl: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-24 focus:outline-none focus:border-anime-pink font-mono text-[10px] w-full"
                      />
                      {uploadingFields['videoUrl']?.uploading && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-anime-pink font-mono">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Uploading...
                        </div>
                      )}
                      {uploadingFields['videoUrl']?.success && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                          <Check className="w-3 h-3" />
                          Done!
                        </div>
                      )}
                    </div>
                    {uploadingFields['videoUrl']?.error && (
                      <span className="text-[9px] text-red-500">{uploadingFields['videoUrl']?.error}</span>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/50 uppercase">Duration Tag</label>
                    <input 
                      type="text" 
                      value={episodeFormInput.duration}
                      onChange={(e) => setEpisodeFormInput({ ...episodeFormInput, duration: e.target.value })}
                      placeholder="e.g. 23:45"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 focus:outline-none focus:border-anime-pink w-full"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-white/50 uppercase">Thumbnail Display Link</label>
                      <label className="text-[10px] text-anime-pink font-bold cursor-pointer flex items-center gap-1 hover:underline">
                        <Upload className="w-3 h-3" />
                        Upload Photo
                        <input 
                          type="file" 
                          accept="image/*"
                          className="hidden" 
                          onChange={(e) => handleFormItemFileUpload(e, 'thumbnail')}
                        />
                      </label>
                    </div>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={episodeFormInput.thumbnail}
                        onChange={(e) => setEpisodeFormInput({ ...episodeFormInput, thumbnail: e.target.value })}
                        className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 pr-20 focus:outline-none focus:border-anime-pink w-full"
                      />
                      {uploadingFields['thumbnail']?.uploading && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-anime-pink font-mono">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Uploading...
                        </div>
                      )}
                      {uploadingFields['thumbnail']?.success && (
                        <div className="absolute inset-y-0 right-3 flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                          <Check className="w-3 h-3" />
                          Done!
                        </div>
                      )}
                    </div>
                    {uploadingFields['thumbnail']?.error && (
                      <span className="text-[9px] text-red-500">{uploadingFields['thumbnail']?.error}</span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 mt-2">
                  <button 
                    type="button" 
                    onClick={() => setShowEpisodeForm(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-white font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="px-6 py-2 bg-anime-pink font-bold rounded-xl text-white shadow-lg active:scale-95 transition-all cursor-pointer"
                  >
                    Publish Episode
                  </button>
                </div>
              </form>
            )}

            {/* List HUD */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {episodeList.length === 0 ? (
                <div className="col-span-2 py-12 text-center text-white/30 border border-white/5 rounded-2xl bg-white/2">
                  No episodes listed under this show catalog yet. Click Add to publish their links.
                </div>
              ) : (
                episodeList.map(ep => (
                  <div key={ep.episodeId} className="flex gap-4 p-3.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded-2xl group transition-all items-center">
                    <img src={ep.thumbnail} alt={ep.title} className="w-24 aspect-[16/9] object-cover rounded-lg shadow-md" />
                    
                    <div className="flex-1">
                      <span className="inline-block text-[9px] bg-anime-pink/20 text-anime-pink px-1.5 py-0.5 rounded uppercase font-bold tracking-wider font-mono">
                        EP {ep.episodeNumber}
                      </span>
                      <h4 className="font-bold text-white text-xs mt-1 leading-snug">{ep.title}</h4>
                      <span className="block text-[10px] text-white/40 mt-0.5 font-mono">Duration: {ep.duration}</span>
                    </div>

                    <button 
                      onClick={() => handleDeleteEpisode(ep.episodeId)}
                      className="p-1.5 hover:bg-red-950/20 text-white/30 hover:text-red-400 rounded transition-colors"
                      title="Prune Episode"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- USER GOVERNANCE ACCESS LAW --- */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-5 text-xs font-sans">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
              <h3 className="text-lg font-bold font-display tracking-tight text-white flex items-center gap-2">
                User Access Control & RBAC Rule Auditor
              </h3>
              
              <div className="relative w-full md:w-64">
                <input
                  type="text"
                  placeholder="Query users by name/email"
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-4 pr-10 text-xs text-white focus:outline-none focus:border-anime-neon-blue"
                />
                <Search className="absolute right-3.5 top-2.5 w-4 h-4 text-white/40" />
              </div>
            </div>

            {/* List Table */}
            <div className="glass-card border border-white/5 rounded-2xl overflow-hidden shadow-xl text-xs">
              <table className="w-full text-left font-sans">
                <thead className="bg-white/5 border-b border-white/5 font-bold uppercase tracking-widest text-[10px] text-white/50 font-mono">
                  <tr>
                    <th className="p-4">Profile Avatar</th>
                    <th className="p-4">Name / ID / Email</th>
                    <th className="p-4">Role Designation</th>
                    <th className="p-4">Access Status</th>
                    <th className="p-4 text-right font-mono">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-white/30">
                        No active users matching the search term " {userSearchTerm} " query.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(usr => (
                      <tr key={usr.uid} className={`hover:bg-white/2 ${usr.isBanned ? 'bg-red-950/10' : ''}`}>
                        <td className="p-4">
                          <img src={usr.avatar} alt={usr.name} className="w-8 h-8 rounded-full border border-white/10 object-cover" />
                        </td>
                        <td className="p-4">
                          <span className="block font-bold text-white text-sm">{usr.name}</span>
                          <span className="block text-[10px] text-white/40 mt-0.5">{usr.email}</span>
                          <span className="block text-[8px] text-[indigo-300] font-mono mt-0.5">UID: {usr.uid}</span>
                        </td>
                        <td className="p-4">
                          <span className={`inline-block text-[9px] uppercase font-bold px-2 py-0.5 rounded font-mono ${
                            usr.role === UserRole.ADMIN 
                              ? 'bg-anime-accent/20 border border-anime-accent/30 text-anime-accent' 
                              : 'bg-white/5 border border-white/10 text-white/50'
                          }`}>
                            {usr.role}
                          </span>
                        </td>
                        <td className="p-4">
                          {usr.isBanned ? (
                            <span className="text-red-400 font-bold flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Banned (Suspended)
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Active (Verified)
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2 text-[10px] font-mono">
                            <button 
                              onClick={() => handleToggleUserRole(usr)}
                              className="px-2.5 py-1 bg-white/5 border border-white/5 hover:bg-white/10 rounded hover:text-anime-neon-blue flex items-center gap-1 cursor-pointer"
                              title="Toggles between Admin and User profile role settings easily"
                            >
                              <Shield className="w-3.5 h-3.5" />
                              Toggle Role
                            </button>
                            <button 
                              onClick={() => handleToggleBanUser(usr)}
                              className={`px-3 py-1 font-bold rounded flex items-center gap-1 cursor-pointer ${
                                usr.isBanned 
                                  ? 'bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/30' 
                                  : 'bg-red-950/40 text-red-300 hover:bg-red-900/30'
                              }`}
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              {usr.isBanned ? 'Unban access' : 'Ban user'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- BROADCASTER TICKER WRAPPINGS --- */}
        {activeTab === 'broadcast' && (
          <div className="flex flex-col gap-5 text-xs font-sans">
            <h3 className="text-lg font-bold font-display tracking-tight text-white flex items-center gap-2">
              Website Updates & Alert Broadcaster
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Publication form panel */}
              <form onSubmit={handlePublishAnnouncement} className="glass-card border border-white/5 rounded-2xl p-5 flex flex-col gap-4 h-fit md:col-span-1">
                <span className="block text-[10px] uppercase tracking-wider text-anime-neon-blue font-bold font-mono">Create Website Bulletin</span>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-white/40 uppercase">Bulletin Title</label>
                  <input
                    type="text"
                    required
                    value={announcementInput.title}
                    onChange={(e) => setAnnouncementInput({ ...announcementInput, title: e.target.value })}
                    placeholder="🎉 System Upgraded!"
                    className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-neon-blue"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-white/40 uppercase">Bulletin Message</label>
                  <textarea
                    rows={4}
                    required
                    value={announcementInput.message}
                    onChange={(e) => setAnnouncementInput({ ...announcementInput, message: e.target.value })}
                    placeholder="We upgraded the cloud servers for faster, zero-buffer video feeds!"
                    className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-neon-blue"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-white/40 uppercase">Notice Severity Style</label>
                  <select
                    value={announcementInput.type}
                    onChange={(e: any) => setAnnouncementInput({ ...announcementInput, type: e.target.value })}
                    className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-neon-blue"
                  >
                    <option value="success" className="bg-anime-purple-dark text-white">Success notice (Green alert)</option>
                    <option value="info" className="bg-anime-purple-dark text-white">Information update (Blue alert)</option>
                    <option value="warning" className="bg-anime-purple-dark text-white">Maintenance warning (Orange alert)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 mt-2 bg-anime-neon-blue font-bold text-white rounded-xl shadow-lg active:scale-95 transition-all text-center cursor-pointer"
                >
                  Broadcast Notice
                </button>
              </form>

              {/* Active list board */}
              <div className="md:col-span-2 flex flex-col gap-4">
                <span className="block text-[10px] uppercase tracking-wider text-white/40 font-mono">Current Live Announcements</span>
                
                <div className="space-y-3.5">
                  {announcements.map(ann => {
                    const sevColor = ann.type === 'success' 
                      ? 'border-emerald-500/20 bg-emerald-950/10 text-emerald-300' 
                      : ann.type === 'warning' 
                        ? 'border-amber-500/20 bg-amber-950/10 text-amber-300' 
                        : 'border-cyan-500/20 bg-cyan-950/10 text-cyan-300';
                    return (
                      <div key={ann.id} className={`p-4 border rounded-xl flex items-start gap-4 justify-between animate-fade-in ${sevColor}`}>
                        <div className="flex-1">
                          <h4 className="font-bold text-sm leading-snug">{ann.title}</h4>
                          <p className="text-white/70 text-xs mt-1 leading-relaxed pr-6">{ann.message}</p>
                          <span className="block text-[9px] font-mono text-white/40 mt-2">Published: {new Date(ann.createdAt).toLocaleDateString()}</span>
                        </div>

                        <button
                          onClick={() => handleDeleteAnnouncement(ann.id)}
                          className="p-1.5 bg-black/10 hover:bg-black/30 text-white/50 hover:text-red-400 rounded transition-colors cursor-pointer"
                          title="Remove announcement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* --- 🎬 BUNNY.NET STORAGE & CDN MEDIA LIBRARY TAB --- */}
        {activeTab === 'media' && (
          <div className="flex flex-col gap-6 text-xs font-sans animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <h3 className="text-lg font-bold font-display tracking-tight text-white flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-anime-neon-blue" />
                  Bunny.net Media Sync Library
                </h3>
                <p className="text-[11px] text-white/40 mt-0.5">Stream videos and fetch visual assets from bunny storage zone <span className="font-mono text-anime-pink">"{bunnyStorageZone}"</span>.</p>
              </div>

              <button 
                onClick={loadBunnyFiles}
                disabled={loadingBunny}
                className="p-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                title="Refresh library files from CDN"
              >
                <RefreshCw className={`w-4 h-4 ${loadingBunny ? 'animate-spin text-anime-neon-blue' : ''}`} />
                <span className="text-[10px] uppercase font-mono tracking-wider font-semibold">Sync Storage</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Settings and File Upload block */}
              <div className="flex flex-col gap-6 lg:col-span-1">
                {/* File Upload Box */}
                <div className="glass-card border border-white/5 rounded-2xl p-5 flex flex-col gap-4 text-xs">
                  <span className="block text-[10px] uppercase tracking-wider text-anime-neon-blue font-bold font-mono">Upload to Edge CDN</span>
                  
                  <div className="border border-dashed border-white/15 hover:border-anime-neon-blue/40 rounded-xl p-6 text-center transition-all bg-white/2 relative flex flex-col items-center justify-center">
                    <input 
                      type="file" 
                      onChange={handleUploadBunnyFile}
                      disabled={bunnyUploadStatus === 'uploading'}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed" 
                    />
                    <Upload className="w-8 h-8 text-white/30 mb-2.5" />
                    <span className="block font-bold text-white text-[11px]">Select or Drop files here</span>
                    <span className="block text-[10px] text-white/30 mt-1">Videos (.mp4) or cover images (.jpg/png)</span>
                  </div>

                  {bunnyUploadStatus === 'uploading' && (
                    <div className="p-3 bg-blue-950/20 border border-blue-500/10 rounded-xl flex items-center gap-3 animate-pulse">
                      <RefreshCw className="w-4 h-4 text-anime-neon-blue animate-spin" />
                      <div>
                        <span className="block font-mono font-bold text-white/90 text-[10px]">{uploadMessage}</span>
                        <div className="w-32 h-1 bg-white/10 rounded-full mt-1 overflow-hidden">
                          <div className="h-full bg-anime-neon-blue animate-infinite-loading" style={{ width: '40%' }}></div>
                        </div>
                      </div>
                    </div>
                  )}

                  {bunnyUploadStatus === 'success' && (
                    <div className="p-3 bg-emerald-950/20 border border-emerald-500/10 rounded-xl text-emerald-300 flex items-center gap-2.5 font-bold">
                      <Check className="w-4 h-4" />
                      <span>{uploadMessage}</span>
                    </div>
                  )}

                  {bunnyUploadStatus === 'error' && (
                    <div className="p-3 bg-red-950/20 border border-red-500/10 rounded-xl text-red-400 flex items-center gap-2.5 font-bold">
                      <AlertTriangle className="w-4 h-4" />
                      <span>{uploadMessage}</span>
                    </div>
                  )}
                </div>

                {/* API Credentials Management */}
                <form onSubmit={handleSaveBunnyCredentials} className="glass-card border border-white/5 rounded-2xl p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                    <span className="text-[10px] uppercase tracking-wider text-white/40 font-mono font-bold flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-anime-pink" />
                      Storage credentials
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/30 px-1.5 py-0.5 rounded font-bold">Default Loaded</span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/40 uppercase font-mono">Storage Zone</label>
                    <input 
                      type="text"
                      required
                      value={bunnyStorageZone}
                      onChange={(e) => setBunnyStorageZone(e.target.value)}
                      placeholder="anime-world"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-pink font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/40 uppercase font-mono">Storage API Key (Access Key)</label>
                    <input 
                      type="password"
                      required
                      value={bunnyApiKey}
                      onChange={(e) => setBunnyApiKey(e.target.value)}
                      placeholder="e.g. d63cebf..."
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-pink font-mono text-xs"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-white/40 uppercase font-mono">Pull Zone CDN Base URL</label>
                    <input 
                      type="text"
                      required
                      value={bunnyCdnUrl}
                      onChange={(e) => setBunnyCdnUrl(e.target.value)}
                      placeholder="https://anime-world.b-cdn.net"
                      className="bg-white/5 border border-white/10 rounded-xl py-2 px-3 text-white focus:outline-none focus:border-anime-pink font-mono"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-2 bg-gradient-to-r from-anime-pink to-pink-600 font-bold text-white rounded-xl shadow-lg active:scale-95 transition-all text-center cursor-pointer text-xs"
                  >
                    Save & Test Integration
                  </button>
                </form>
              </div>

              {/* Server Files List Pane */}
              <div className="lg:col-span-2 flex flex-col gap-4">
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                  <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-white/40">Active Files Listing</span>
                  
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Filter files in anime-world..."
                      value={bunnyFileSearchTerm}
                      onChange={(e) => setBunnyFileSearchTerm(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-full py-2 pl-4 pr-10 text-xs text-white focus:outline-none focus:border-anime-neon-blue w-full md:w-56"
                    />
                    <Search className="absolute right-3.5 top-2.5 w-3.5 h-3.5 text-white/40" />
                  </div>
                </div>

                {bunnyError && (
                  <div className="p-4 bg-red-950/20 border border-red-500/10 text-red-300 rounded-2xl text-xs leading-relaxed">
                    <span className="font-bold block text-sm mb-1 uppercase">Connection Error</span>
                    {bunnyError}
                    <p className="mt-2 text-[11px] text-white/40">Ensure your API keys are correct, and CORS options allow requests in the Bunny.net storage configure dashboard.</p>
                  </div>
                )}

                {loadingBunny ? (
                  <div className="py-24 text-center text-white/30 border border-white/5 rounded-2xl bg-white/2 flex flex-col items-center justify-center gap-3">
                    <RefreshCw className="w-8 h-8 text-anime-neon-blue animate-spin" />
                    <span className="text-xs font-mono font-bold">Querying edge servers...</span>
                  </div>
                ) : (
                  (() => {
                    const filtered = bunnyFiles.filter(f => 
                      !f.IsDirectory && 
                      f.ObjectName.toLowerCase().includes(bunnyFileSearchTerm.toLowerCase())
                    );

                    if (filtered.length === 0) {
                      return (
                        <div className="py-20 text-center text-white/30 border border-white/5 rounded-2xl bg-white/2 flex flex-col items-center justify-center gap-2">
                          <Folder className="w-10 h-10 text-white/15" />
                          <span className="text-xs font-mono">No files found. Select files to upload them above!</span>
                        </div>
                      );
                    }

                    const formatBytes = (bytes: number) => {
                      if (bytes === 0) return '0 B';
                      const k = 1024;
                      const dm = 2;
                      const sizes = ['B', 'KB', 'MB', 'GB'];
                      const i = Math.floor(Math.log(bytes) / Math.log(k));
                      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
                    };

                    const isImg = (name: string) => /\.(jpg|jpeg|png|webp|gif|svg|bmp)$/i.test(name);
                    const isVid = (name: string) => /\.(mp4|webm|ogg|avi|mov|mkv)$/i.test(name);

                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filtered.map((file, idx) => {
                          const fileUrl = `${bunnyCdnUrl}/${file.ObjectName}`;
                          const isPhoto = isImg(file.ObjectName);
                          const isMovie = isVid(file.ObjectName);

                          return (
                            <div key={idx} className="glass-panel border border-white/5 hover:border-white/10 rounded-2xl p-4 flex gap-4 transition-all items-center group relative overflow-hidden">
                              {/* Thumbnail preview */}
                              <div className="w-16 h-16 shrink-0 rounded-xl bg-black/40 border border-white/5 overflow-hidden flex items-center justify-center">
                                {isPhoto ? (
                                  <img src={fileUrl} alt={file.ObjectName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                ) : isMovie ? (
                                  <Video className="w-6 h-6 text-anime-pink" />
                                ) : (
                                  <FileText className="w-6 h-6 text-white/30" />
                                )}
                              </div>

                              {/* Details */}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-white text-[11px] leading-snug break-all truncate group-hover:whitespace-normal transition-all" title={file.ObjectName}>
                                  {file.ObjectName}
                                </h4>
                                <span className="block text-[9px] font-mono text-white/40 mt-1">
                                  {formatBytes(file.Length)} • {new Date(file.LastChanged).toLocaleDateString()}
                                </span>

                                {/* Insert helpers into active Admin forms */}
                                <div className="flex flex-wrap gap-1 mt-2.5">
                                  {/* Copy Link */}
                                  <button 
                                    onClick={() => handleCopyCdnUrl(file.ObjectName)}
                                    className="px-2 py-1 bg-white/5 border border-white/5 hover:bg-white/10 rounded-lg text-[9px] font-bold text-white tracking-tight flex items-center gap-1 cursor-pointer"
                                  >
                                    {copiedFileId === file.ObjectName ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span className="text-emerald-400">Copied!</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy Link</span>
                                      </>
                                    )}
                                  </button>

                                  <a 
                                    href={fileUrl} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="px-2 py-1 bg-white/5 border border-white/5 hover:bg-white/10 rounded-lg text-[9px] font-bold text-white/70 hover:text-white flex items-center gap-1"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>Preview</span>
                                  </a>

                                  {/* Dynamic Insertion helpers */}
                                  {showAnimeForm && (
                                    <>
                                      <button 
                                        onClick={() => {
                                          setAnimeFormInput(prev => ({ ...prev, poster: fileUrl }));
                                          alert('Loaded in form: Poster image URL overwritten.');
                                        }}
                                        className="px-1.5 py-0.5 bg-anime-neon-blue/10 border border-anime-neon-blue/20 hover:bg-anime-neon-blue/20 rounded text-[9px] font-bold text-anime-neon-blue cursor-pointer"
                                      >
                                        Use Poster
                                      </button>
                                      <button 
                                        onClick={() => {
                                          setAnimeFormInput(prev => ({ ...prev, banner: fileUrl }));
                                          alert('Loaded in form: Banner image URL overwritten.');
                                        }}
                                        className="px-1.5 py-0.5 bg-anime-neon-blue/10 border border-anime-neon-blue/20 hover:bg-anime-neon-blue/20 rounded text-[9px] font-bold text-anime-neon-blue cursor-pointer"
                                      >
                                        Use Banner
                                      </button>
                                    </>
                                  )}

                                  {showEpisodeForm && (
                                    <>
                                      <button 
                                        onClick={() => {
                                          setEpisodeFormInput(prev => ({ ...prev, videoUrl: fileUrl }));
                                          alert('Loaded in form: Video sequence CDN target URL overwritten.');
                                        }}
                                        className="px-1.5 py-0.5 bg-anime-pink/10 border border-anime-pink/20 hover:bg-anime-pink/20 rounded text-[9px] font-bold text-anime-pink cursor-pointer"
                                      >
                                        Use Video
                                      </button>
                                      <button 
                                        onClick={() => {
                                          setEpisodeFormInput(prev => ({ ...prev, thumbnail: fileUrl }));
                                          alert('Loaded in form: Episode display thumbnail URL overwritten.');
                                        }}
                                        className="px-1.5 py-0.5 bg-anime-pink/10 border border-anime-pink/20 hover:bg-anime-pink/20 rounded text-[9px] font-bold text-anime-pink cursor-pointer"
                                      >
                                        Use Thumb
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              <button 
                                onClick={() => handleDeleteBunnyFile(file.ObjectName)}
                                className="p-1.5 hover:bg-red-950/20 text-white/30 hover:text-red-400 rounded transition-colors self-start cursor-pointer group-hover:opacity-100"
                                title="Delete file from Bunny.net"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()
                )}
              </div>

            </div>
          </div>
        )}

      </div>

    </div>
  );
};
export default AdminPanelComponent;
