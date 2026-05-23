export enum UserRole {
  ADMIN = 'admin',
  MODERATOR = 'moderator',
  USER = 'user'
}

export interface WatchHistoryRecord {
  animeId: string;
  episodeId: string;
  episodeNumber: string;
  episodeTitle: string;
  progress: number; // in seconds
  duration: number; // in seconds
  watchedAt: string;
}

export interface ContinueWatchingRecord {
  animeId: string;
  episodeId: string;
  episodeNumber: string;
  progress: number; // percentage or seconds
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  favorites: string[]; // animeIds
  watchHistory: WatchHistoryRecord[];
  continueWatching: ContinueWatchingRecord[];
  createdAt: string;
  isBanned?: boolean;
}

export interface Anime {
  animeId: string;
  title: string;
  description: string;
  poster: string;
  banner: string;
  genres: string[];
  rating: string; // e.g. "4.8"
  year: string; // e.g. "2024"
  studio: string;
  status: 'Ongoing' | 'Completed' | 'Upcoming';
  trailer: string; // YouTube video ID or full URL
  views: number;
  ratingCount?: number;
  ratingSum?: number;
  createdAt: string;
}

export interface Episode {
  episodeId: string;
  animeId: string;
  episodeNumber: string; // e.g. "1"
  title: string;
  videoUrl: string; // video stream link, embedded player or youtube link
  thumbnail: string;
  duration: string; // e.g. "24:00"
  createdAt: string;
}

export interface Comment {
  commentId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  animeId: string;
  message: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  type?: 'info' | 'warning' | 'success';
  createdAt: string;
}
