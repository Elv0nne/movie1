import { ref, computed } from 'vue';

const USERS_KEY = 'movie47_users_v1';
const SESSION_KEY = 'movie47_session_v1';
const PREFS_KEY = 'movie47_player_prefs_v1';

const LEGACY_FAVORITES_KEY = 'movie47_favorites_v1';
const LEGACY_HISTORY_KEY = 'movie47_history_v1';

export const WATCH_STATUSES = [
  { key: 'watching', label: 'Đang xem', icon: 'play_circle', color: '#3b82f6' },
  { key: 'completed', label: 'Hoàn thành', icon: 'check_circle', color: '#22c55e' },
  { key: 'on_hold', label: 'Tạm dừng', icon: 'pause_circle', color: '#f59e0b' },
  { key: 'dropped', label: 'Đã bỏ', icon: 'cancel', color: '#ef4444' },
  { key: 'plan_to_watch', label: 'Dự định xem', icon: 'schedule', color: '#a855f7' }
];

export const AVATAR_PRESETS = [
  'fas fa-user-astronaut',
  'fas fa-user-ninja',
  'fas fa-dragon',
  'fas fa-hat-wizard',
  'fas fa-ghost',
  'fas fa-robot',
  'fas fa-cat',
  'fas fa-crown'
];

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

function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function userDataKey(userId, suffix) {
  return `movie47_${userId || 'guest'}_${suffix}_v1`;
}

const usersState = ref(readJson(USERS_KEY, []));
const sessionState = ref(readJson(SESSION_KEY, null));

const activeUserId = computed(() => sessionState.value?.userId || 'guest');

function loadFavoritesFor(uid) {
  const key = userDataKey(uid, 'favorites');
  const existing = readJson(key, null);
  if (existing) return existing;
  if (uid === 'guest') {
    return readJson(LEGACY_FAVORITES_KEY, []);
  }
  return [];
}

function loadHistoryFor(uid) {
  const key = userDataKey(uid, 'history');
  const existing = readJson(key, null);
  if (existing) return existing;
  if (uid === 'guest') {
    return readJson(LEGACY_HISTORY_KEY, []);
  }
  return [];
}

function loadStatusListFor(uid) {
  return readJson(userDataKey(uid, 'statuses'), []);
}

const favoritesState = ref(loadFavoritesFor(activeUserId.value));
const historyState = ref(loadHistoryFor(activeUserId.value));
const statusListState = ref(loadStatusListFor(activeUserId.value));

const prefsState = ref(
  readJson(PREFS_KEY, {
    autoNext: true,
    autoSkipIntro: false,
    autoSkipOutro: false,
    introDuration: 90,
    preferredMode: 'hls'
  })
);

function syncUserBuckets() {
  const uid = activeUserId.value;
  favoritesState.value = loadFavoritesFor(uid);
  historyState.value = loadHistoryFor(uid);
  statusListState.value = loadStatusListFor(uid);
}

function persistFavorites() {
  writeJson(userDataKey(activeUserId.value, 'favorites'), favoritesState.value);
}

function persistHistory() {
  writeJson(userDataKey(activeUserId.value, 'history'), historyState.value);
}

function persistStatuses() {
  writeJson(userDataKey(activeUserId.value, 'statuses'), statusListState.value);
}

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
  const currentUser = computed(() => {
    const uid = sessionState.value?.userId;
    if (!uid) return null;
    return usersState.value.find((u) => u.id === uid) || null;
  });
  const isAuthenticated = computed(() => Boolean(currentUser.value));

  const favorites = computed(() => favoritesState.value);
  const history = computed(() => historyState.value);
  const statusList = computed(() => statusListState.value);
  const prefs = computed(() => prefsState.value);

  const totalWatchedEpisodes = computed(() =>
    historyState.value.reduce((acc, item) => acc + (item.watchedEpisodes?.length || 1), 0)
  );

  function register({ name, email, password }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');

    if (cleanName.length < 2) {
      throw new Error('Tên hiển thị phải có ít nhất 2 ký tự.');
    }
    if (!/.+@.+\..+/.test(cleanEmail)) {
      throw new Error('Email không hợp lệ.');
    }
    if (cleanPassword.length < 6) {
      throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    }
    if (usersState.value.some((u) => u.email === cleanEmail)) {
      throw new Error('Email này đã được đăng ký.');
    }

    const newUser = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: simpleHash(cleanPassword),
      avatar: AVATAR_PRESETS[usersState.value.length % AVATAR_PRESETS.length],
      bio: 'Thành viên yêu thích phim tại Movie47',
      createdAt: Date.now()
    };

    // Migrate guest favorites/history into newly created account if empty
    const guestFavs = loadFavoritesFor('guest');
    const guestHist = loadHistoryFor('guest');
    const guestStat = loadStatusListFor('guest');

    usersState.value.push(newUser);
    writeJson(USERS_KEY, usersState.value);

    sessionState.value = { userId: newUser.id };
    writeJson(SESSION_KEY, sessionState.value);

    if (guestFavs.length) writeJson(userDataKey(newUser.id, 'favorites'), guestFavs);
    if (guestHist.length) writeJson(userDataKey(newUser.id, 'history'), guestHist);
    if (guestStat.length) writeJson(userDataKey(newUser.id, 'statuses'), guestStat);

    syncUserBuckets();
    return newUser;
  }

  function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const user = usersState.value.find((u) => u.email === cleanEmail);
    if (!user || user.passwordHash !== simpleHash(cleanPassword)) {
      throw new Error('Email hoặc mật khẩu không đúng.');
    }
    sessionState.value = { userId: user.id };
    writeJson(SESSION_KEY, sessionState.value);
    syncUserBuckets();
    return user;
  }

  function logout() {
    sessionState.value = null;
    localStorage.removeItem(SESSION_KEY);
    syncUserBuckets();
  }

  function updateProfile({ name, bio, avatar }) {
    if (!currentUser.value) throw new Error('Bạn chưa đăng nhập.');
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) throw new Error('Tên hiển thị phải có ít nhất 2 ký tự.');
    const idx = usersState.value.findIndex((u) => u.id === currentUser.value.id);
    if (idx === -1) return;
    usersState.value[idx] = {
      ...usersState.value[idx],
      name: cleanName,
      bio: String(bio ?? usersState.value[idx].bio).trim(),
      avatar: avatar || usersState.value[idx].avatar
    };
    writeJson(USERS_KEY, usersState.value);
  }

  function changePassword({ currentPassword, newPassword }) {
    if (!currentUser.value) throw new Error('Bạn chưa đăng nhập.');
    if (currentUser.value.passwordHash !== simpleHash(String(currentPassword || ''))) {
      throw new Error('Mật khẩu hiện tại không đúng.');
    }
    if (String(newPassword || '').length < 6) {
      throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    const idx = usersState.value.findIndex((u) => u.id === currentUser.value.id);
    if (idx === -1) return;
    usersState.value[idx] = {
      ...usersState.value[idx],
      passwordHash: simpleHash(String(newPassword))
    };
    writeJson(USERS_KEY, usersState.value);
  }

  function isFavorite(slug) {
    return favoritesState.value.some((m) => m.slug === slug);
  }

  function toggleFavorite(movie) {
    if (!movie?.slug) return false;
    const idx = favoritesState.value.findIndex((m) => m.slug === movie.slug);
    if (idx !== -1) {
      favoritesState.value.splice(idx, 1);
      persistFavorites();
      return false;
    }
    favoritesState.value.unshift({
      ...pickMovieSummary(movie),
      addedAt: Date.now()
    });
    persistFavorites();
    return true;
  }

  function removeFavorite(slug) {
    favoritesState.value = favoritesState.value.filter((m) => m.slug !== slug);
    persistFavorites();
  }

  function getMovieStatus(slug) {
    return statusListState.value.find((m) => m.slug === slug)?.status || '';
  }

  function setMovieStatus(movie, status) {
    if (!movie?.slug) return;
    statusListState.value = statusListState.value.filter((m) => m.slug !== movie.slug);
    if (status) {
      statusListState.value.unshift({
        ...pickMovieSummary(movie),
        status,
        updatedAt: Date.now()
      });
    }
    persistStatuses();
  }

  function removeStatusItem(slug) {
    statusListState.value = statusListState.value.filter((m) => m.slug !== slug);
    persistStatuses();
  }

  function getMoviesByStatus(status) {
    return statusListState.value.filter((m) => m.status === status);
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
    persistHistory();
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
    persistHistory();
  }

  function clearHistory() {
    historyState.value = [];
    persistHistory();
  }

  function clearFavorites() {
    favoritesState.value = [];
    persistFavorites();
  }

  function updatePrefs(partial) {
    prefsState.value = { ...prefsState.value, ...partial };
    writeJson(PREFS_KEY, prefsState.value);
  }

  return {
    currentUser,
    isAuthenticated,
    favorites,
    history,
    statusList,
    prefs,
    totalWatchedEpisodes,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    getMovieStatus,
    setMovieStatus,
    removeStatusItem,
    getMoviesByStatus,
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
