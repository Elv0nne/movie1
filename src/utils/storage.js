import { ref, computed } from 'vue';

const FAVORITES_KEY = 'movie47_favorites_v1';
const HISTORY_KEY = 'movie47_history_v1';
const PREFS_KEY = 'movie47_player_prefs_v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

const favoritesState = ref(readJson(FAVORITES_KEY, []));
const historyState = ref(readJson(HISTORY_KEY, []));
const prefsState = ref(
  readJson(PREFS_KEY, {
    autoNext: true,
    autoSkipIntro: false,
    autoSkipOutro: false,
    introDuration: 90,
    preferredMode: 'hls'
  })
);

function pickMovieSummary(movie) {
  return {
    slug: movie.slug,
    name: movie.name || '',
    origin_name: movie.origin_name || '',
    poster_url: movie.poster_url || movie.thumb_url || '',
    thumb_url: movie.thumb_url || movie.poster_url || '',
    year: movie.year || '',
    quality: movie.quality || 'HD',
    lang: movie.lang || 'Vietsub',
    episode_current: movie.episode_current || '',
    type: movie.type || '',
    typeLabel: movie.typeLabel || '',
    time: movie.time || '',
    rating: movie.rating || 0,
    category: Array.isArray(movie.category) ? movie.category.slice(0, 4) : []
  };
}

export function useLibraryStore() {
  const favorites = computed(() => favoritesState.value);
  const history = computed(() => historyState.value);
  const prefs = computed(() => prefsState.value);

  const totalWatchedEpisodes = computed(() =>
    historyState.value.reduce((acc, item) => acc + (item.watchedEpisodes?.length || 1), 0)
  );

  function isFavorite(slug) {
    return favoritesState.value.some((m) => m.slug === slug);
  }

  function toggleFavorite(movie) {
    if (!movie?.slug) return false;
    const idx = favoritesState.value.findIndex((m) => m.slug === movie.slug);
    if (idx !== -1) {
      favoritesState.value.splice(idx, 1);
      writeJson(FAVORITES_KEY, favoritesState.value);
      return false;
    }
    favoritesState.value.unshift({
      ...pickMovieSummary(movie),
      addedAt: Date.now()
    });
    writeJson(FAVORITES_KEY, favoritesState.value);
    return true;
  }

  function removeFavorite(slug) {
    favoritesState.value = favoritesState.value.filter((m) => m.slug !== slug);
    writeJson(FAVORITES_KEY, favoritesState.value);
  }

  function saveWatchProgress({ movie, episode, serverIndex = 0, serverName = '', currentTime = 0, duration = 0 }) {
    if (!movie?.slug || !episode?.slug) return;
    const idx = historyState.value.findIndex((item) => item.slug === movie.slug);
    const existing = idx !== -1 ? historyState.value[idx] : null;
    const watchedEpisodes = new Set(existing?.watchedEpisodes || []);
    watchedEpisodes.add(episode.slug);

    const prevTimeObj = existing?.episodeTimes?.[episode.slug];
    const safeCurrentTime = Math.floor(currentTime || 0);
    const safeDuration = Math.floor(duration || prevTimeObj?.duration || 0);

    const episodeTimes = { ...(existing?.episodeTimes || {}) };
    if (safeCurrentTime > 0 || safeDuration > 0) {
      episodeTimes[episode.slug] = {
        currentTime: safeCurrentTime,
        duration: safeDuration
      };
    }

    const entry = {
      ...pickMovieSummary(movie),
      episodeName: episode.name || episode.slug,
      episodeSlug: episode.slug,
      serverIndex,
      serverName,
      currentTime: safeCurrentTime,
      duration: safeDuration,
      watchedEpisodes: Array.from(watchedEpisodes),
      episodeTimes,
      watchedAt: Date.now()
    };

    if (idx !== -1) {
      historyState.value.splice(idx, 1);
    }
    historyState.value.unshift(entry);
    if (historyState.value.length > 100) {
      historyState.value = historyState.value.slice(0, 100);
    }
    writeJson(HISTORY_KEY, historyState.value);
  }

  function getMovieProgress(slug) {
    return historyState.value.find((item) => item.slug === slug) || null;
  }

  function getEpisodeTime(slug, epSlug) {
    const item = getMovieProgress(slug);
    return item?.episodeTimes?.[epSlug] || null;
  }

  function isEpisodeWatched(slug, epSlug) {
    const item = getMovieProgress(slug);
    return Boolean(item?.watchedEpisodes?.includes(epSlug));
  }

  function removeHistoryItem(slug) {
    historyState.value = historyState.value.filter((item) => item.slug !== slug);
    writeJson(HISTORY_KEY, historyState.value);
  }

  function clearHistory() {
    historyState.value = [];
    writeJson(HISTORY_KEY, []);
  }

  function clearFavorites() {
    favoritesState.value = [];
    writeJson(FAVORITES_KEY, []);
  }

  function updatePrefs(partial) {
    prefsState.value = { ...prefsState.value, ...partial };
    writeJson(PREFS_KEY, prefsState.value);
  }

  return {
    favorites,
    history,
    prefs,
    totalWatchedEpisodes,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    saveWatchProgress,
    getMovieProgress,
    getEpisodeTime,
    isEpisodeWatched,
    removeHistoryItem,
    clearHistory,
    clearFavorites,
    updatePrefs
  };
}
