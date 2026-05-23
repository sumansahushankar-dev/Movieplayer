import { Anime, Episode, Announcement } from './types';

export const INITIAL_ANIME: Anime[] = [
  {
    animeId: 'attack-on-titan',
    title: 'Attack on Titan',
    description: 'Centuries ago, mankind was slaughtered to near extinction by monstrous humanoid creatures called Titans, forcing humans to hide in fear behind enormous concentric walls. What makes these giants truly terrifying is that their taste for human flesh is not born out of hunger but what seems to be out of pleasure. To ensure their survival, the remnants of humanity began living within defensive barriers, resulting in one hundred years without a single Titan encounter. However, that fragile calm is soon shattered when a colossal Titan manages to breach the supposedly impregnable outer wall, reigniting the fight for survival against the man-eating abominations.',
    poster: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=1600&auto=format&fit=crop&q=80',
    genres: ['Action', 'Drama', 'Fantasy', 'Suspense'],
    rating: '4.9',
    year: '2013',
    studio: 'Wit Studio / MAPPA',
    status: 'Completed',
    trailer: 'LHtdkW7Z_vc', // Attack on Titan YouTube ID
    views: 1250430,
    createdAt: new Date('2026-01-01').toISOString()
  },
  {
    animeId: 'demon-slayer',
    title: 'Demon Slayer: Kimetsu no Yaiba',
    description: 'Since ancient times, rumors have abounded of man-eating demons lurking in the woods. Because of this, the local townsfolk never venture outside at night. Legend has it that a demon slayer also roams the night, hunting down these bloodthirsty demons. For young Tanjiro, these rumors will soon become his harsh reality. Ever since the death of his father, Tanjiro has taken it upon himself to support his family. Although their lives may be hardened by tragedy, they found happiness. But that ephemeral warmth is shattered one day when Tanjiro finds his family slaughtered and his sister, Nezuko, turned into a demon.',
    poster: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=1600&auto=format&fit=crop&q=80',
    genres: ['Action', 'Fantasy', 'Adventure'],
    rating: '4.8',
    year: '2019',
    studio: 'Ufotable',
    status: 'Ongoing',
    trailer: 'VQGCKy_ZfR0', // Demon Slayer YouTube ID
    views: 954200,
    createdAt: new Date('2026-02-15').toISOString()
  },
  {
    animeId: 'jujutsu-kaisen',
    title: 'Jujutsu Kaisen',
    description: 'Idly indulging in baseless paranormal activities with the Occult Club, high schooler Yuji Itadori spends his days at either the clubroom or the hospital, where he visits his bedridden grandfather. However, this leisurely lifestyle soon takes a turn for the strange when he unknowingly encounters a cursed item. Triggering a chain of supernatural occurrences, Yuji finds himself suddenly thrust into the world of Curses—terrible beings formed from human malice and negativity—after swallowing the said item, revealed to be a finger belonging to the demon Ryomen Sukuna, the "King of Curses."',
    poster: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&auto=format&fit=crop&q=80',
    genres: ['Action', 'Fantasy', 'Drama'],
    rating: '4.7',
    year: '2020',
    studio: 'MAPPA',
    status: 'Ongoing',
    trailer: 'hD88X23Icrg', // Jujutsu Kaisen YouTube ID
    views: 1104300,
    createdAt: new Date('2026-03-10').toISOString()
  },
  {
    animeId: 'frieren',
    title: 'Frieren: Beyond Journey\'s End',
    description: 'The demon king has been defeated, and the victorious hero party returns home before disbanding. The four—mage Frieren, hero Himmel, priest Heiter, and warrior Eisen—recall their decade-long journey as the moment to bid each other farewell arrives. But the flow of time is different for elves, thus Frieren witnesses her companions slowly passing away one by one. Before his death, Heiter manages to foist a young human apprentice named Fern onto Frieren. Driven by her regret for not knowing her dead allies better, Frieren embarks on a journey to reach the lands in the far north, where souls of the dead are said to reside.',
    poster: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600&auto=format&fit=crop&q=80',
    genres: ['Adventure', 'Drama', 'Fantasy'],
    rating: '4.95',
    year: '2023',
    studio: 'Madhouse',
    status: 'Completed',
    trailer: 'qgQ_Z88t1lU', // Frieren YouTube ID
    views: 843210,
    createdAt: new Date('2026-04-05').toISOString()
  },
  {
    animeId: 'solo-leveling',
    title: 'Solo Leveling',
    description: 'In a world where hunters, humans who possess supernatural abilities, must battle deadly monsters to protect mankind from certain annihilation, a notoriously weak hunter named Sung Jinwoo finds himself in a struggle for absolute survival. After narrowly surviving an overwhelmingly powerful double dungeon that nearly wipes out his party, a mysterious program called the System selects him as its sole player, giving him the unique ability to level up infinitely, transforming him into Japan\'s ultimate savior.',
    poster: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=1600&auto=format&fit=crop&q=80',
    genres: ['Action', 'Fantasy', 'Adventure'],
    rating: '4.6',
    year: '2024',
    studio: 'A-1 Pictures',
    status: 'Ongoing',
    trailer: 'Pz7986H6Q8I', // Solo Leveling YouTube ID
    views: 654210,
    createdAt: new Date('2026-04-12').toISOString()
  },
  {
    animeId: 'one-piece',
    title: 'One Piece',
    description: 'Gol D. Roger was known as the "Pirate King," the strongest and most infamous being to have sailed the Grand Line. The capture and execution of Roger by the World Government brought a change throughout the world. His last words before his death revealed the existence of the greatest treasure in the world, One Piece. It was this revelation that brought about the Grand Age of Pirates, men who dreamed of finding One Piece—which promises an unlimited amount of riches and fame—and quite possibly the pinnacle of glory and the title of the Pirate King.',
    poster: 'https://images.unsplash.com/photo-1560169897-fc0cdbdfa4d5?w=600&auto=format&fit=crop&q=80',
    banner: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&auto=format&fit=crop&q=80',
    genres: ['Action', 'Adventure', 'Comedy', 'Fantasy'],
    rating: '4.88',
    year: '1999',
    studio: 'Toei Animation',
    status: 'Ongoing',
    trailer: 'lsk9v0V_74s', // One Piece Trailer ID
    views: 3450900,
    createdAt: new Date('2026-01-10').toISOString()
  }
];

export const INITIAL_EPISODES: Episode[] = [
  // Attack on Titan
  {
    episodeId: 'aot-ep-1',
    animeId: 'attack-on-titan',
    episodeNumber: '1',
    title: 'To You, in 2000 Years: The Fall of Shiganshina, Part 1',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&fit=crop&q=60',
    duration: '24:00',
    createdAt: new Date('2013-04-07').toISOString()
  },
  {
    episodeId: 'aot-ep-2',
    animeId: 'attack-on-titan',
    episodeNumber: '2',
    title: 'That Day: The Fall of Shiganshina, Part 2',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&fit=crop&q=60',
    duration: '23:45',
    createdAt: new Date('2013-04-14').toISOString()
  },
  {
    episodeId: 'aot-ep-3',
    animeId: 'attack-on-titan',
    episodeNumber: '3',
    title: 'A Dim Light Amid Despair: Humanity\'s Comeback, Part 1',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&fit=crop&q=60',
    duration: '24:12',
    createdAt: new Date('2013-04-21').toISOString()
  },

  // Demon Slayer
  {
    episodeId: 'ds-ep-1',
    animeId: 'demon-slayer',
    episodeNumber: '1',
    title: 'Cruelty',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&fit=crop&q=60',
    duration: '23:55',
    createdAt: new Date('2019-04-06').toISOString()
  },
  {
    episodeId: 'ds-ep-2',
    animeId: 'demon-slayer',
    episodeNumber: '2',
    title: 'Trainer Sakonji Urokodaki',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1563089145-599997674d42?w=400&fit=crop&q=60',
    duration: '24:02',
    createdAt: new Date('2019-04-13').toISOString()
  },

  // Jujutsu Kaisen
  {
    episodeId: 'jjk-ep-1',
    animeId: 'jujutsu-kaisen',
    episodeNumber: '1',
    title: 'Ryomen Sukuna',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=400&fit=crop&q=60',
    duration: '24:10',
    createdAt: new Date('2020-10-03').toISOString()
  },

  // Frieren
  {
    episodeId: 'fr-ep-1',
    animeId: 'frieren',
    episodeNumber: '1',
    title: 'The Journey\'s End',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&fit=crop&q=60',
    duration: '24:15',
    createdAt: new Date('2023-09-29').toISOString()
  },

  // Solo Leveling
  {
    episodeId: 'sl-ep-1',
    animeId: 'solo-leveling',
    episodeNumber: '1',
    title: 'I\'m Used to It',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=400&fit=crop&q=60',
    duration: '23:40',
    createdAt: new Date('2024-01-07').toISOString()
  },

  // One Piece
  {
    episodeId: 'op-ep-1',
    animeId: 'one-piece',
    episodeNumber: '1',
    title: 'I\'m Luffy! The Man Who\'s Gonna Be King of the Pirates!',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://images.unsplash.com/photo-1560169897-fc0cdbdfa4d5?w=400&fit=crop&q=60',
    duration: '24:00',
    createdAt: new Date('1999-10-20').toISOString()
  }
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: '🎉 Welcome to AnimeVerse V2!',
    message: 'We have updated our streaming player with theater mode, speed controls, and auto-play properties! Tell us what you think in the anime comments sections.',
    type: 'success',
    createdAt: new Date('2026-05-20T12:00:00Z').toISOString()
  },
  {
    id: 'ann-2',
    title: '⚙️ Scheduled Maintenance Notice',
    message: 'System upgrade on May 30th from 02:00 AM to 04:00 AM UTC. Comments and profiles may be temporarily offline.',
    type: 'warning',
    createdAt: new Date('2026-05-22T08:00:00Z').toISOString()
  }
];
