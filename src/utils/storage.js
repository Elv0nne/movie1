import { ref, computed } from 'vue';
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../api/supabase';
import { isBlockedMovie } from '../api/kkphim';

const PREFS_KEY = 'movie47_player_prefs_v1';
const GUEST_FAVORITES_KEY = 'movie47_guest_favorites_v1';
const GUEST_HISTORY_KEY = 'movie47_guest_history_v1';
const GUEST_STATUSES_KEY = 'movie47_guest_statuses_v1';
const GUEST_DCC_KEY = 'movie47_guest_dcc_v1';

export const DCC_RANKS = [
  {
    id: 1,
    name: 'Emberborn',
    min_dcc: 0,
    color: '#808080',
    icon: 'local_fire_department',
    desc: 'Hạt giống lửa mới nhen nhóm. Cấp độ khởi đầu của mọi hành trình.'
  },
  {
    id: 2,
    name: 'Firescale',
    min_dcc: 120,
    color: '#e67e22',
    icon: 'shield',
    desc: 'Vảy rồng rực lửa cày cuốc.'
  },
  {
    id: 3,
    name: 'Pyrosoul',
    min_dcc: 400,
    color: '#e74c3c',
    icon: 'lens_blur',
    desc: 'Linh hồn lửa rực sáng thế giới phim.'
  },
  {
    id: 4,
    name: 'Inferno',
    min_dcc: 1000,
    color: '#9b59b6',
    icon: 'wb_sunny',
    desc: 'Hỏa ngục vô song, cảnh giới tối cao.'
  }
];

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

const currentUserState = ref(null);
const authInitialized = ref(false);
const syncingCloud = ref(false);

const favoritesState = ref(readJson(GUEST_FAVORITES_KEY, []).filter((m) => !isBlockedMovie(m)));
const historyState = ref(readJson(GUEST_HISTORY_KEY, []).filter((m) => !isBlockedMovie(m)));
const statusListState = ref(readJson(GUEST_STATUSES_KEY, []).filter((m) => !isBlockedMovie(m)));
const guestDccInitial = readJson(GUEST_DCC_KEY, {
  totalDcc: 0,
  transactions: [],
  rewardedEpisodes: [],
  lastCheckin: ''
});
const totalDccState = ref(Number(guestDccInitial?.totalDcc || 0));
const dccTransactionsState = ref(
  Array.isArray(guestDccInitial?.transactions) ? guestDccInitial.transactions : []
);
const dccRewardedEpisodesState = ref(
  Array.isArray(guestDccInitial?.rewardedEpisodes) ? guestDccInitial.rewardedEpisodes : []
);
const dccLastCheckinState = ref(String(guestDccInitial?.lastCheckin || ''));

function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function ensureDailyCheckin() {
  const today = getTodayDateKey();
  if (dccLastCheckinState.value === today) return { awarded: false };
  const addPts = 5;
  const nextTotal = totalDccState.value + addPts;
  const tx = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: 'checkin',
    points: addPts,
    reason: 'Điểm danh hàng ngày',
    createdAt: new Date().toISOString()
  };

  dccLastCheckinState.value = today;
  totalDccState.value = nextTotal;
  dccTransactionsState.value = [tx, ...dccTransactionsState.value].slice(0, 40);
  persistGuestBuckets();

  if (currentUserState.value) {
    await supabase
      .from('movie_profiles')
      .update({
        total_dcc: totalDccState.value,
        dcc_transactions: dccTransactionsState.value,
        dcc_last_checkin: dccLastCheckinState.value
      })
      .eq('id', currentUserState.value.id);
  }
  return { awarded: true, pointsEarned: addPts, totalDcc: nextTotal };
}

function normalizeEpisodeKey(episode) {
  const raw = `${episode?.slug || ''} ${episode?.name || ''}`;
  const match = raw.match(/\d+/);
  if (match) return `ep-${Number(match[0])}`;
  return String(episode?.slug || '').trim().toLowerCase();
}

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

function persistGuestBuckets() {
  if (currentUserState.value) return;
  writeJson(GUEST_FAVORITES_KEY, favoritesState.value);
  writeJson(GUEST_HISTORY_KEY, historyState.value);
  writeJson(GUEST_STATUSES_KEY, statusListState.value);
  writeJson(GUEST_DCC_KEY, {
    totalDcc: totalDccState.value,
    transactions: dccTransactionsState.value,
    rewardedEpisodes: dccRewardedEpisodesState.value,
    lastCheckin: dccLastCheckinState.value
  });
}

function mapAuthError(err) {
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (msg.includes('email not confirmed')) return 'Email chưa được xác thực. Vui lòng kiểm tra hộp thư của bạn.';
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Email này đã được đăng ký.';
  }
  if (msg.includes('password should be at least')) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  if (msg.includes('rate limit')) return 'Thao tác quá nhanh. Vui lòng thử lại sau giây lát.';
  return err?.message || 'Đã xảy ra lỗi xác thực.';
}

async function ensureProfileRow(user, fallbackName) {
  const { data: existing } = await supabase
    .from('movie_profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) return existing;

  const displayName =
    fallbackName ||
    user.user_metadata?.display_name ||
    user.email?.split('@')[0] ||
    'Thành viên';

  const { data: inserted, error } = await supabase
    .from('movie_profiles')
    .upsert({
      id: user.id,
      display_name: displayName,
      avatar: AVATAR_PRESETS[0],
      bio: 'Thành viên yêu thích phim tại KohaVie'
    })
    .select()
    .single();

  if (error) {
    return {
      id: user.id,
      display_name: displayName,
      avatar: AVATAR_PRESETS[0],
      bio: 'Thành viên yêu thích phim tại KohaVie',
      created_at: user.created_at
    };
  }
  return inserted;
}

async function loadCloudData(user, fallbackName) {
  if (!user) return;
  syncingCloud.value = true;
  try {
    const profile = await ensureProfileRow(user, fallbackName);
    currentUserState.value = {
      id: user.id,
      email: user.email,
      name: profile.display_name,
      avatar: profile.avatar || AVATAR_PRESETS[0],
      bio: profile.bio || '',
      createdAt: profile.created_at || user.created_at
    };
    totalDccState.value = Number(profile.total_dcc || 0);
    dccTransactionsState.value = Array.isArray(profile.dcc_transactions)
      ? profile.dcc_transactions
      : [];
    dccRewardedEpisodesState.value = Array.isArray(profile.dcc_rewarded_episodes)
      ? profile.dcc_rewarded_episodes
      : [];
    dccLastCheckinState.value = String(profile.dcc_last_checkin || '');

    const [libRes, histRes] = await Promise.all([
      supabase
        .from('movie_library')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false }),
      supabase
        .from('movie_history')
        .select('*')
        .eq('user_id', user.id)
        .order('watched_at', { ascending: false })
    ]);

    if (!libRes.error && Array.isArray(libRes.data)) {
      const favs = [];
      const stats = [];
      for (const row of libRes.data) {
        const base = { ...(row.movie_data || {}), slug: row.slug };
        if (row.is_favorite) {
          favs.push({ ...base, addedAt: new Date(row.updated_at).getTime() });
        }
        if (row.watch_status) {
          stats.push({ ...base, status: row.watch_status, updatedAt: new Date(row.updated_at).getTime() });
        }
      }
      favoritesState.value = favs;
      statusListState.value = stats;
    }

    if (!histRes.error && Array.isArray(histRes.data)) {
      historyState.value = histRes.data.map((row) => ({
        ...(row.movie_data || {}),
        slug: row.slug,
        episodeSlug: row.episode_slug,
        episodeName: row.episode_name,
        serverIndex: row.server_index,
        serverName: row.server_name,
        currentTime: row.playback_time,
        duration: row.duration,
        watchedEpisodes: Array.isArray(row.watched_episodes) ? row.watched_episodes : [],
        episodeTimes: row.episode_times || {},
        watchedAt: new Date(row.watched_at).getTime()
      }));
    }
  } finally {
    syncingCloud.value = false;
  }
}

async function migrateGuestToCloud(userId) {
  const guestFavs = readJson(GUEST_FAVORITES_KEY, []);
  const guestStats = readJson(GUEST_STATUSES_KEY, []);
  const guestHist = readJson(GUEST_HISTORY_KEY, []);

  if (guestFavs.length || guestStats.length) {
    const bySlug = new Map();
    for (const f of guestFavs) {
      bySlug.set(f.slug, {
        user_id: userId,
        slug: f.slug,
        is_favorite: true,
        watch_status: '',
        movie_data: pickMovieSummary(f)
      });
    }
    for (const s of guestStats) {
      const cur = bySlug.get(s.slug) || {
        user_id: userId,
        slug: s.slug,
        is_favorite: false,
        watch_status: '',
        movie_data: pickMovieSummary(s)
      };
      cur.watch_status = s.status;
      bySlug.set(s.slug, cur);
    }
    if (bySlug.size > 0) {
      await supabase
        .from('movie_library')
        .upsert(Array.from(bySlug.values()), { onConflict: 'user_id,slug' });
    }
  }

  if (guestHist.length) {
    const rows = guestHist.slice(0, 50).map((h) => ({
      user_id: userId,
      slug: h.slug,
      episode_slug: h.episodeSlug || '',
      episode_name: h.episodeName || '',
      server_index: h.serverIndex || 0,
      server_name: h.serverName || '',
      playback_time: h.currentTime || 0,
      duration: h.duration || 0,
      watched_episodes: h.watchedEpisodes || [],
      episode_times: h.episodeTimes || {},
      movie_data: pickMovieSummary(h),
      watched_at: new Date(h.watchedAt || Date.now()).toISOString()
    }));
    await supabase.from('movie_history').upsert(rows, { onConflict: 'user_id,slug' });
  }
}

async function syncLibraryRow(slug, movie) {
  const user = currentUserState.value;
  if (!user || !slug) return;
  const favItem = favoritesState.value.find((m) => m.slug === slug);
  const statusItem = statusListState.value.find((m) => m.slug === slug);
  const isFav = Boolean(favItem);
  const watchStatus = statusItem?.status || '';

  if (!isFav && !watchStatus) {
    await supabase.from('movie_library').delete().eq('user_id', user.id).eq('slug', slug);
    return;
  }

  const summary = pickMovieSummary(movie || favItem || statusItem || { slug });
  await supabase.from('movie_library').upsert(
    {
      user_id: user.id,
      slug,
      is_favorite: isFav,
      watch_status: watchStatus,
      movie_data: summary,
      updated_at: new Date().toISOString()
    },
    { onConflict: 'user_id,slug' }
  );
}

let initPromise = null;

export function initAuth() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.user) {
        await loadCloudData(data.session.user);
      }
    } catch {
      // fallback to guest local state
    } finally {
      await ensureDailyCheckin().catch(() => {});
      authInitialized.value = true;
    }

    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session?.user) {
        currentUserState.value = null;
        favoritesState.value = readJson(GUEST_FAVORITES_KEY, []);
        historyState.value = readJson(GUEST_HISTORY_KEY, []);
        statusListState.value = readJson(GUEST_STATUSES_KEY, []);
        const gDcc = readJson(GUEST_DCC_KEY, {
          totalDcc: 0,
          transactions: [],
          rewardedEpisodes: [],
          lastCheckin: ''
        });
        totalDccState.value = Number(gDcc?.totalDcc || 0);
        dccTransactionsState.value = Array.isArray(gDcc?.transactions) ? gDcc.transactions : [];
        dccRewardedEpisodesState.value = Array.isArray(gDcc?.rewardedEpisodes) ? gDcc.rewardedEpisodes : [];
        dccLastCheckinState.value = String(gDcc?.lastCheckin || '');
      }
    });
  })();
  return initPromise;
}

export function useLibraryStore() {
  const currentUser = computed(() => currentUserState.value);
  const isAuthenticated = computed(() => Boolean(currentUserState.value));

  const favorites = computed(() => favoritesState.value);
  const history = computed(() => historyState.value);
  const statusList = computed(() => statusListState.value);
  const prefs = computed(() => prefsState.value);

  const totalDcc = computed(() => totalDccState.value);
  const dccTransactions = computed(() => dccTransactionsState.value);

  const currentRank = computed(() => {
    const pts = totalDccState.value;
    let matched = DCC_RANKS[0];
    for (const r of DCC_RANKS) {
      if (pts >= r.min_dcc) matched = r;
    }
    return matched;
  });

  const nextRank = computed(() => {
    const idx = DCC_RANKS.findIndex((r) => r.id === currentRank.value.id);
    if (idx === -1 || idx >= DCC_RANKS.length - 1) return null;
    const nxt = DCC_RANKS[idx + 1];
    return {
      ...nxt,
      dcc_needed: Math.max(0, nxt.min_dcc - totalDccState.value)
    };
  });

  const dccProgressPercentage = computed(() => {
    if (!nextRank.value) return 100;
    const prevMin = currentRank.value.min_dcc;
    const span = Math.max(1, nextRank.value.min_dcc - prevMin);
    const gained = Math.max(0, totalDccState.value - prevMin);
    return Math.min(100, Math.round((gained / span) * 100));
  });

  const totalWatchedEpisodes = computed(() =>
    historyState.value.reduce((acc, item) => acc + (item.watchedEpisodes?.length || 1), 0)
  );

  async function register({ name, email, password }) {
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

    const fnRes = await fetch(`${SUPABASE_URL}/functions/v1/movie47-signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY
      },
      body: JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword
      })
    });

    const fnData = await fnRes.json().catch(() => ({}));
    if (!fnRes.ok) {
      throw new Error(fnData?.error || 'Đăng ký thất bại.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPassword
    });

    if (error) {
      throw new Error(mapAuthError(error));
    }

    if (data?.session && data?.user) {
      await ensureProfileRow(data.user, cleanName);
      await migrateGuestToCloud(data.user.id);
      await loadCloudData(data.user, cleanName);
      return { user: currentUserState.value, needsEmailConfirm: false };
    }

    return { user: data?.user || null, needsEmailConfirm: false };
  }

  async function login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPassword = String(password || '');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPassword
    });
    if (error) {
      throw new Error(mapAuthError(error));
    }
    if (data?.user) {
      await loadCloudData(data.user);
    }
    return currentUserState.value;
  }

  async function logout() {
    await supabase.auth.signOut();
    currentUserState.value = null;
    favoritesState.value = readJson(GUEST_FAVORITES_KEY, []);
    historyState.value = readJson(GUEST_HISTORY_KEY, []);
    statusListState.value = readJson(GUEST_STATUSES_KEY, []);
    const gDcc = readJson(GUEST_DCC_KEY, {
      totalDcc: 0,
      transactions: [],
      rewardedEpisodes: [],
      lastCheckin: ''
    });
    totalDccState.value = Number(gDcc?.totalDcc || 0);
    dccTransactionsState.value = Array.isArray(gDcc?.transactions) ? gDcc.transactions : [];
    dccRewardedEpisodesState.value = Array.isArray(gDcc?.rewardedEpisodes) ? gDcc.rewardedEpisodes : [];
    dccLastCheckinState.value = String(gDcc?.lastCheckin || '');
  }

  async function updateProfile({ name, bio, avatar }) {
    if (!currentUserState.value) throw new Error('Bạn chưa đăng nhập.');
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2) throw new Error('Tên hiển thị phải có ít nhất 2 ký tự.');
    const nextAvatar = avatar || currentUserState.value.avatar;
    const nextBio = String(bio ?? currentUserState.value.bio).trim();

    const { error } = await supabase
      .from('movie_profiles')
      .update({
        display_name: cleanName,
        bio: nextBio,
        avatar: nextAvatar,
        updated_at: new Date().toISOString()
      })
      .eq('id', currentUserState.value.id);

    if (error) throw new Error(error.message);

    currentUserState.value = {
      ...currentUserState.value,
      name: cleanName,
      bio: nextBio,
      avatar: nextAvatar
    };
  }

  async function changePassword({ newPassword }) {
    if (!currentUserState.value) throw new Error('Bạn chưa đăng nhập.');
    if (String(newPassword || '').length < 6) {
      throw new Error('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    const { error } = await supabase.auth.updateUser({
      password: String(newPassword)
    });
    if (error) throw new Error(mapAuthError(error));
  }

  function isFavorite(slug) {
    return favoritesState.value.some((m) => m.slug === slug);
  }

  function toggleFavorite(movie) {
    if (!movie?.slug || isBlockedMovie(movie)) return false;
    const idx = favoritesState.value.findIndex((m) => m.slug === movie.slug);
    let added = false;
    if (idx !== -1) {
      favoritesState.value.splice(idx, 1);
    } else {
      favoritesState.value.unshift({
        ...pickMovieSummary(movie),
        addedAt: Date.now()
      });
      added = true;
    }
    persistGuestBuckets();
    syncLibraryRow(movie.slug, movie);
    return added;
  }

  function removeFavorite(slug) {
    favoritesState.value = favoritesState.value.filter((m) => m.slug !== slug);
    persistGuestBuckets();
    syncLibraryRow(slug);
  }

  function getMovieStatus(slug) {
    return statusListState.value.find((m) => m.slug === slug)?.status || '';
  }

  function setMovieStatus(movie, status) {
    if (!movie?.slug || isBlockedMovie(movie)) return;
    statusListState.value = statusListState.value.filter((m) => m.slug !== movie.slug);
    if (status) {
      statusListState.value.unshift({
        ...pickMovieSummary(movie),
        status,
        updatedAt: Date.now()
      });
    }
    persistGuestBuckets();
    syncLibraryRow(movie.slug, movie);
  }

  function removeStatusItem(slug) {
    statusListState.value = statusListState.value.filter((m) => m.slug !== slug);
    persistGuestBuckets();
    syncLibraryRow(slug);
  }

  function getMoviesByStatus(status) {
    return statusListState.value.filter((m) => m.status === status);
  }

  function saveWatchProgress({
    movie,
    episode,
    serverIndex = 0,
    serverName = '',
    currentTime = 0,
    duration = 0,
    watchedBuckets = []
  }) {
    if (!movie?.slug || !episode?.slug || isBlockedMovie(movie)) return;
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

    const epKey = normalizeEpisodeKey(episode);
    const prevBucketsMap = { ...(existing?.episodeTimes?._dccBuckets || {}) };
    if (Array.isArray(watchedBuckets) && watchedBuckets.length > 0) {
      const merged = new Set(Array.isArray(prevBucketsMap[epKey]) ? prevBucketsMap[epKey] : []);
      for (const b of watchedBuckets) {
        if (Number.isInteger(b) && b >= 0) merged.add(b);
      }
      prevBucketsMap[epKey] = Array.from(merged);
    }
    if (Object.keys(prevBucketsMap).length > 0) {
      episodeTimes._dccBuckets = prevBucketsMap;
    }

    const summary = pickMovieSummary(movie);
    const watchedEpsArr = Array.from(watchedEpisodes);
    const entry = {
      ...summary,
      episodeName: episode.name || episode.slug,
      episodeSlug: episode.slug,
      serverIndex,
      serverName,
      currentTime: safeCurrentTime,
      duration: safeDuration,
      watchedEpisodes: watchedEpsArr,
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
    persistGuestBuckets();

    if (currentUserState.value) {
      supabase
        .from('movie_history')
        .upsert(
          {
            user_id: currentUserState.value.id,
            slug: movie.slug,
            episode_slug: entry.episodeSlug,
            episode_name: entry.episodeName,
            server_index: serverIndex,
            server_name: serverName,
            playback_time: safeCurrentTime,
            duration: safeDuration,
            watched_episodes: watchedEpsArr,
            episode_times: episodeTimes,
            movie_data: summary,
            watched_at: new Date().toISOString()
          },
          { onConflict: 'user_id,slug' }
        )
        .then(() => {});
    }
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
    persistGuestBuckets();
    if (currentUserState.value) {
      supabase
        .from('movie_history')
        .delete()
        .eq('user_id', currentUserState.value.id)
        .eq('slug', slug)
        .then(() => {});
    }
  }

  function clearHistory() {
    historyState.value = [];
    persistGuestBuckets();
    if (currentUserState.value) {
      supabase.from('movie_history').delete().eq('user_id', currentUserState.value.id).then(() => {});
    }
  }

  function clearFavorites() {
    const prevFavs = [...favoritesState.value];
    favoritesState.value = [];
    persistGuestBuckets();
    if (currentUserState.value) {
      for (const item of prevFavs) {
        syncLibraryRow(item.slug);
      }
    }
  }

  function updatePrefs(partial) {
    prefsState.value = { ...prefsState.value, ...partial };
    writeJson(PREFS_KEY, prefsState.value);
  }

  async function submitMovieReport(payload) {
    const entry = {
      movieSlug: payload?.movieSlug || '',
      movieName: payload?.movieName || '',
      episodeSlug: payload?.episodeSlug || '',
      episodeName: payload?.episodeName || '',
      serverIndex: Number(payload?.serverIndex ?? 0),
      mode: payload?.mode || 'hls',
      reason: payload?.reason || '',
      note: String(payload?.note || '').trim(),
      createdAt: new Date().toISOString()
    };

    try {
      const key = 'kohavie_error_reports_v1';
      const existing = readJson(key, []);
      existing.unshift(entry);
      writeJson(key, existing.slice(0, 30));
    } catch {
      // ignore storage errors
    }

    try {
      const { error } = await supabase.from('movie_reports').insert({
        user_id: currentUserState.value?.id || null,
        movie_slug: entry.movieSlug,
        movie_name: entry.movieName,
        episode_slug: entry.episodeSlug,
        episode_name: entry.episodeName,
        server_index: entry.serverIndex,
        player_mode: entry.mode,
        reason: entry.reason,
        note: entry.note
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'network_error' };
    }
  }

  function getEpisodeWatchRatio(movieSlug, episode, duration = 0) {
    if (!movieSlug || !episode?.slug) return 0;
    const item = getMovieProgress(movieSlug);
    const epKey = normalizeEpisodeKey(episode);
    const safeDur = Math.floor(duration || item?.episodeTimes?.[episode.slug]?.duration || 0);
    if (safeDur < 15) return 0;
    const buckets = item?.episodeTimes?._dccBuckets?.[epKey] || [];
    const totalBuckets = Math.max(1, Math.ceil(safeDur / 5));
    return Math.min(1, buckets.length / totalBuckets);
  }

  function isEpisodeDccRewarded(movieSlug, episode) {
    if (!movieSlug || !episode?.slug) return false;
    const rewardKey = `${movieSlug}::${normalizeEpisodeKey(episode)}`;
    return dccRewardedEpisodesState.value.includes(rewardKey);
  }

  async function checkAndAwardEpisodeDcc({ movie, episode, duration = 0 } = {}) {
    if (!movie?.slug || !episode?.slug) return { awarded: false };
    const epKey = normalizeEpisodeKey(episode);
    const rewardKey = `${movie.slug}::${epKey}`;
    if (dccRewardedEpisodesState.value.includes(rewardKey)) {
      return { awarded: false, alreadyRewarded: true };
    }

    const item = getMovieProgress(movie.slug);
    const safeDur = Math.floor(duration || item?.episodeTimes?.[episode.slug]?.duration || 0);
    if (safeDur < 15) {
      return { awarded: false, reason: 'too_short' };
    }

    const ratio = getEpisodeWatchRatio(movie.slug, episode, safeDur);
    if (ratio < 5 / 6) {
      return { awarded: false, watchedPct: Math.round(ratio * 100) };
    }

    const addPts = safeDur > 35 * 60 ? 30 : 10;
    const prevRankId = currentRank.value.id;
    const nextTotal = totalDccState.value + addPts;
    const rawEp = String(episode.name || episode.slug || '').trim();
    const epLabel = /^tập\b/i.test(rawEp)
      ? rawEp.replace(/^Tập\s*0*(\d+)/i, 'tập $1').replace(/^Tập/i, 'tập')
      : `tập ${rawEp.replace(/^0+(\d+)/, '$1')}`;
    const tx = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'watch',
      points: addPts,
      reason: `Xem xong ${epLabel} phim: ${movie.name}`,
      createdAt: new Date().toISOString()
    };

    dccRewardedEpisodesState.value = [...dccRewardedEpisodesState.value, rewardKey];
    totalDccState.value = nextTotal;
    dccTransactionsState.value = [tx, ...dccTransactionsState.value].slice(0, 40);
    persistGuestBuckets();

    if (currentUserState.value) {
      await supabase
        .from('movie_profiles')
        .update({
          total_dcc: totalDccState.value,
          dcc_transactions: dccTransactionsState.value,
          dcc_rewarded_episodes: dccRewardedEpisodesState.value
        })
        .eq('id', currentUserState.value.id);
    }

    const newRank = currentRank.value;
    return {
      awarded: true,
      pointsEarned: addPts,
      totalDcc: nextTotal,
      rankedUp: newRank.id > prevRankId,
      currentRank: newRank,
      watchedPct: Math.round(ratio * 100)
    };
  }

  const canDailyCheckin = computed(() => dccLastCheckinState.value !== getTodayDateKey());

  async function claimDailyCheckin() {
    return ensureDailyCheckin();
  }

  return {
    currentUser,
    isAuthenticated,
    authInitialized,
    syncingCloud,
    favorites,
    history,
    statusList,
    prefs,
    totalWatchedEpisodes,
    totalDcc,
    dccTransactions,
    currentRank,
    nextRank,
    dccProgressPercentage,
    canDailyCheckin,
    claimDailyCheckin,
    getEpisodeWatchRatio,
    isEpisodeDccRewarded,
    checkAndAwardEpisodeDcc,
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
    updatePrefs,
    submitMovieReport
  };
}
