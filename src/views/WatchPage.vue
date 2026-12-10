<template>
  <div class="watch-page">
    <!-- BREADCRUMB -->
    <div class="breadcrumb-container dim-on-cinema">
      <div class="breadcrumb-wrapper">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <router-link to="/" class="breadcrumb-item">
            <i class="fas fa-home"></i> Trang chủ
          </router-link>
          <span class="breadcrumb-sep">/</span>
          <router-link v-if="movie" :to="`/phim/${movie.slug}`" class="breadcrumb-item">
            {{ movie.name }}
          </router-link>
          <span v-if="currentEpisode" class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">{{ currentEpisode?.name || 'Đang tải...' }}</span>
        </nav>
      </div>
    </div>

    <div class="watch-container" style="padding-top: 16px">
      <!-- LOADING -->
      <div v-if="loading" class="skeleton" style="aspect-ratio: 16/9; width: 100%; border-radius: 10px"></div>

      <!-- ERROR -->
      <div v-else-if="errorMsg" class="empty-state-box" style="min-height: 50vh; justify-content: center">
        <i class="fas fa-exclamation-triangle fa-3x" style="color: #f87171"></i>
        <h2 style="margin: 0; color: #fff">{{ errorMsg }}</h2>
        <div style="display: flex; gap: 10px">
          <button type="button" class="gradient-action-btn" @click="loadWatchData">Thử lại</button>
          <router-link to="/" class="btn-outline-action">Về trang chủ</router-link>
        </div>
      </div>

      <!-- MAIN WATCH LAYOUT -->
      <div v-else-if="movie" class="watch-grid" :class="{ expanded: isExpanded }">
        <div>
          <!-- PLAYER -->
          <div class="player-section">
            <VideoPlayer
              v-if="currentEpisode"
              :m3u8-url="currentEpisode.link_m3u8"
              :embed-url="currentEpisode.link_embed"
              :mode="playerMode"
              :title="`${movie.name} - ${currentEpisode.name}`"
              :resume-time="savedResumeTime"
              :has-next="Boolean(nextEpisode)"
              :auto-skip-intro="autoSkipIntro"
              :auto-skip-outro="autoSkipOutro"
              :intro-duration="introDuration"
              @progress="onPlayerProgress"
              @ended="onPlayerEnded"
              @switch-mode="setPlayerMode"
              @go-next="goToEpisode(nextEpisode)"
              @toggle-auto-skip-intro="toggleAutoSkipIntro"
              @toggle-auto-skip-outro="toggleAutoSkipOutro"
            />
            <div v-else class="empty-state-box" style="aspect-ratio: 16/9; justify-content: center">
              <span>Phim này hiện chưa có nguồn phát khả dụng.</span>
            </div>
          </div>

          <!-- PLAYER CONTROL BAR -->
          <div class="player-controls">
            <div class="controls-group">
              <button
                type="button"
                class="neon-btn"
                :disabled="!prevEpisode"
                @click="goToEpisode(prevEpisode)"
              >
                <span class="material-icons" style="font-size: 18px">skip_previous</span>
                <span>Tập trước</span>
              </button>

              <button
                type="button"
                class="neon-btn"
                :disabled="!nextEpisode"
                @click="goToEpisode(nextEpisode)"
              >
                <span>Tập sau</span>
                <span class="material-icons" style="font-size: 18px">skip_next</span>
              </button>
            </div>

            <div class="controls-group">
              <button
                v-if="currentEpisode?.link_m3u8 && currentEpisode?.link_embed"
                type="button"
                class="control-pill-btn"
                :class="{ active: playerMode === 'embed' }"
                @click="setPlayerMode(playerMode === 'hls' ? 'embed' : 'hls')"
              >
                <span class="material-icons" style="font-size: 18px">swap_horiz</span>
                <span>{{ playerMode === 'hls' ? 'Chuyển Embed' : 'Dùng HLS M3U8' }}</span>
              </button>

              <button
                type="button"
                class="control-pill-btn"
                :class="{ active: autoNext }"
                @click="toggleAutoNext"
              >
                <span class="material-icons" style="font-size: 18px">playlist_play</span>
                <span>Tự chuyển tập: {{ autoNext ? 'Bật' : 'Tắt' }}</span>
              </button>

              <button
                type="button"
                class="control-pill-btn"
                :class="{ active: isExpanded }"
                @click="isExpanded = !isExpanded"
              >
                <span class="material-icons" style="font-size: 18px">
                  {{ isExpanded ? 'fullscreen_exit' : 'aspect_ratio' }}
                </span>
                <span>{{ isExpanded ? 'Thu nhỏ' : 'Phóng to' }}</span>
              </button>

              <button
                type="button"
                class="control-pill-btn"
                :class="{ 'warn-active': isCinemaMode }"
                @click="toggleCinemaMode"
              >
                <span class="material-icons" style="font-size: 18px">
                  {{ isCinemaMode ? 'light_mode' : 'dark_mode' }}
                </span>
                <span>{{ isCinemaMode ? 'Bật đèn' : 'Tắt đèn' }}</span>
              </button>

              <button
                type="button"
                class="control-pill-btn"
                :class="{ active: favoriteActive }"
                @click="toggleFavorite(movie)"
              >
                <span class="material-icons" style="font-size: 18px">
                  {{ favoriteActive ? 'bookmark' : 'bookmark_border' }}
                </span>
                <span>{{ favoriteActive ? 'Đã lưu' : 'Lưu phim' }}</span>
              </button>

              <!-- Player Settings Popover -->
              <div ref="settingsWrapRef" class="a47-settings-wrap">
                <button
                  type="button"
                  class="control-pill-btn"
                  :class="{ active: settingsOpen || autoSkipIntro || autoSkipOutro }"
                  title="Cài đặt Player (Bỏ qua Intro/Outro)"
                  @click="settingsOpen = !settingsOpen"
                >
                  <span class="material-icons" style="font-size: 18px">tune</span>
                  <span>Cài đặt</span>
                </button>

                <div v-if="settingsOpen" class="a47-menu">
                  <div class="a47-menu-header">Tự động & Bỏ qua</div>

                  <div class="a47-menu-row" @click="toggleAutoSkipIntro">
                    <span>Tự động bỏ qua Intro</span>
                    <button
                      type="button"
                      class="a47-switch"
                      :class="{ 'is-on': autoSkipIntro }"
                      aria-label="Tự động bỏ qua Intro"
                    >
                      <span class="a47-switch-knob"></span>
                    </button>
                  </div>

                  <div class="a47-menu-row" @click="toggleAutoSkipOutro">
                    <span>Tự động qua Outro</span>
                    <button
                      type="button"
                      class="a47-switch"
                      :class="{ 'is-on': autoSkipOutro }"
                      aria-label="Tự động qua Outro"
                    >
                      <span class="a47-switch-knob"></span>
                    </button>
                  </div>

                  <div class="a47-menu-row" @click="toggleAutoNext">
                    <span>Tự động chuyển tập</span>
                    <button
                      type="button"
                      class="a47-switch"
                      :class="{ 'is-on': autoNext }"
                      aria-label="Tự động chuyển tập"
                    >
                      <span class="a47-switch-knob"></span>
                    </button>
                  </div>

                  <div class="a47-menu-row" style="cursor: default">
                    <span>Thời lượng Intro</span>
                    <select
                      :value="introDuration"
                      class="hls-select-mini"
                      @change="setIntroDuration(Number($event.target.value))"
                    >
                      <option :value="60">60 giây</option>
                      <option :value="85">85 giây</option>
                      <option :value="90">90 giây</option>
                      <option :value="120">120 giây</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- EPISODE SELECTOR -->
          <section v-if="episodes.length > 0" class="episode-card dim-on-cinema">
            <div class="episode-header">
              <div style="display: flex; align-items: center; gap: 10px">
                <span class="material-icons" style="color: #8b5cf6">dns</span>
                <strong style="font-size: 1rem">Chọn Server & Danh sách tập</strong>
              </div>

              <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center">
                <select
                  v-if="chunkRanges.length > 1"
                  :value="activeChunk"
                  class="ep-search-input"
                  aria-label="Chọn khoảng tập"
                  @change="activeChunk = Number($event.target.value)"
                >
                  <option v-for="(rng, idx) in chunkRanges" :key="idx" :value="idx">
                    Tập {{ rng.label }}
                  </option>
                </select>

                <input
                  v-if="currentServerEpisodes.length > 12"
                  v-model="epFilter"
                  type="text"
                  class="ep-search-input"
                  placeholder="Tìm nhanh tập..."
                />
              </div>
            </div>

            <div class="team-tabs">
              <button
                v-for="(srv, idx) in episodes"
                :key="srv.server_name + idx"
                type="button"
                class="team-tab"
                :class="{ active: idx === activeServerIndex }"
                @click="switchServer(idx)"
              >
                <span>{{ srv.server_name }}</span>
                <span class="tab-count">{{ srv.server_data.length }}</span>
              </button>
            </div>

            <div class="episode-grid-section">
              <div v-if="visibleEpisodes.length === 0" class="empty-state-box" style="padding: 24px">
                <span>Không tìm thấy tập phù hợp.</span>
              </div>
              <div v-else class="episode-grid">
                <button
                  v-for="ep in visibleEpisodes"
                  :key="ep.slug"
                  type="button"
                  class="episode-item"
                  :class="
                    currentEpisode?.slug === ep.slug
                      ? 'episode-active'
                      : isEpisodeWatched(movie.slug, ep.slug)
                      ? 'episode-watched'
                      : 'episode-default'
                  "
                  @click="goToEpisode(ep)"
                >
                  {{ ep.name }}
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- RIGHT SIDEBAR INFO -->
        <aside class="dim-on-cinema">
          <div class="anime-info-card">
            <div class="anime-header">
              <div class="anime-poster-small">
                <img :src="movie.poster_url" :alt="movie.name" @error="onPosterError" />
              </div>
              <div style="flex: 1; min-width: 0">
                <router-link
                  :to="`/phim/${movie.slug}`"
                  style="font-size: 0.95rem; font-weight: 700; color: #fff; display: block; margin-bottom: 6px"
                >
                  {{ movie.name }}
                </router-link>
                <div style="display: flex; flex-wrap: wrap; gap: 6px">
                  <span v-if="movie.quality" class="status-badge">{{ movie.quality }}</span>
                  <span v-if="movie.lang" class="source-badge">{{ movie.lang }}</span>
                  <span v-if="movie.year" class="anime-badge">{{ movie.year }}</span>
                </div>
              </div>
            </div>

            <div style="padding: 14px; display: flex; flex-direction: column; gap: 12px">
              <div class="current-episode-box">
                <span class="material-icons" style="color: #1976d2; font-size: 18px">play_circle</span>
                <span style="color: #94a3b8">Đang phát:</span>
                <strong style="color: #fff">
                  {{ currentEpisode?.name || '-' }} ({{ currentServer?.server_name }})
                </strong>
              </div>

              <div
                style="
                  background: rgba(255, 255, 255, 0.03);
                  border: 1px solid rgba(255, 255, 255, 0.08);
                  border-radius: 8px;
                  padding: 10px;
                "
              >
                <div style="font-size: 0.76rem; color: #94a3b8; margin-bottom: 6px">
                  Luồng phát hiện tại
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 6px">
                  <span class="detail-chip cyan">
                    {{ playerMode === 'embed' ? 'Embed Player' : 'HLS M3U8' }}
                  </span>
                  <span v-if="movie.episode_current" class="detail-chip accent">
                    {{ movie.episode_current }}
                  </span>
                  <span v-if="movie.time" class="detail-chip">{{ movie.time }}</span>
                </div>
              </div>

              <div v-if="movie.category?.length">
                <div style="font-size: 0.78rem; color: #94a3b8; margin-bottom: 6px">Thể loại</div>
                <div class="genre-pills-wrap">
                  <router-link
                    v-for="cat in movie.category.slice(0, 6)"
                    :key="cat.slug"
                    :to="`/the-loai/${cat.slug}`"
                    class="genre-pill"
                  >
                    {{ cat.name }}
                  </router-link>
                </div>
              </div>

              <div v-if="movie.contentText">
                <div style="font-size: 0.78rem; color: #94a3b8; margin-bottom: 4px">Tóm tắt</div>
                <p
                  style="
                    margin: 0;
                    font-size: 0.84rem;
                    line-height: 1.5;
                    color: rgba(255, 255, 255, 0.78);
                    display: -webkit-box;
                    -webkit-line-clamp: 4;
                    line-clamp: 4;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                  "
                >
                  {{ movie.contentText }}
                </p>
              </div>

              <router-link
                :to="`/phim/${movie.slug}`"
                class="btn-outline-action"
                style="justify-content: center; width: 100%; height: 38px"
              >
                <span class="material-icons" style="font-size: 18px">info</span>
                <span>Xem trang chi tiết phim</span>
              </router-link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import VideoPlayer from '../components/VideoPlayer.vue';
import { getMovieDetail, FALLBACK_POSTER } from '../api/kkphim';
import { useLibraryStore } from '../utils/storage';

const route = useRoute();
const router = useRouter();
const {
  prefs,
  isFavorite,
  toggleFavorite,
  saveWatchProgress,
  getMovieProgress,
  getEpisodeTime,
  isEpisodeWatched,
  updatePrefs
} = useLibraryStore();

const movie = ref(null);
const episodes = ref([]);
const loading = ref(true);
const errorMsg = ref('');

const activeServerIndex = ref(0);
const activeChunk = ref(0);
const epFilter = ref('');
const isExpanded = ref(false);
const isCinemaMode = ref(false);
const settingsOpen = ref(false);
const settingsWrapRef = ref(null);
const playerMode = ref(prefs.value.preferredMode || 'hls');
const autoNext = computed(() => prefs.value.autoNext !== false);
const autoSkipIntro = computed(() => Boolean(prefs.value.autoSkipIntro));
const autoSkipOutro = computed(() => Boolean(prefs.value.autoSkipOutro));
const introDuration = computed(() => Number(prefs.value.introDuration || 85));

const favoriteActive = computed(() => (movie.value ? isFavorite(movie.value.slug) : false));
const currentServer = computed(() => episodes.value[activeServerIndex.value] || null);
const currentServerEpisodes = computed(() => currentServer.value?.server_data || []);

const currentEpisode = computed(() => {
  const list = currentServerEpisodes.value;
  if (!list.length) return null;
  const epSlug = route.params.epSlug;
  if (epSlug) {
    const found = list.find((e) => e.slug === epSlug);
    if (found) return found;
  }
  return list[0];
});

const currentEpisodeIdx = computed(() => {
  if (!currentEpisode.value) return -1;
  return currentServerEpisodes.value.findIndex((e) => e.slug === currentEpisode.value.slug);
});

const prevEpisode = computed(() => {
  const idx = currentEpisodeIdx.value;
  return idx > 0 ? currentServerEpisodes.value[idx - 1] : null;
});

const nextEpisode = computed(() => {
  const idx = currentEpisodeIdx.value;
  return idx >= 0 && idx < currentServerEpisodes.value.length - 1
    ? currentServerEpisodes.value[idx + 1]
    : null;
});

const CHUNK_SIZE = 50;
const chunkRanges = computed(() => {
  const total = currentServerEpisodes.value.length;
  const ranges = [];
  for (let i = 0; i < total; i += CHUNK_SIZE) {
    const end = Math.min(i + CHUNK_SIZE, total);
    ranges.push({ start: i, end, label: `${i + 1}-${end}` });
  }
  return ranges;
});

const visibleEpisodes = computed(() => {
  const q = epFilter.value.trim().toLowerCase();
  if (q) {
    return currentServerEpisodes.value.filter(
      (ep) => ep.name.toLowerCase().includes(q) || ep.slug.toLowerCase().includes(q)
    );
  }
  const rng = chunkRanges.value[activeChunk.value];
  if (!rng) return currentServerEpisodes.value;
  return currentServerEpisodes.value.slice(rng.start, rng.end);
});

const savedResumeTime = computed(() => {
  if (!movie.value || !currentEpisode.value) return 0;
  const record = getEpisodeTime(movie.value.slug, currentEpisode.value.slug);
  return record?.currentTime || 0;
});

function setPlayerMode(mode) {
  playerMode.value = mode;
  updatePrefs({ preferredMode: mode });
}

function toggleAutoNext() {
  updatePrefs({ autoNext: !autoNext.value });
}

function toggleAutoSkipIntro() {
  updatePrefs({ autoSkipIntro: !autoSkipIntro.value });
}

function toggleAutoSkipOutro() {
  updatePrefs({ autoSkipOutro: !autoSkipOutro.value });
}

function setIntroDuration(sec) {
  updatePrefs({ introDuration: sec });
}

function handleOutsideSettingsClick(e) {
  if (settingsOpen.value && settingsWrapRef.value && !settingsWrapRef.value.contains(e.target)) {
    settingsOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideSettingsClick);
});

function toggleCinemaMode() {
  isCinemaMode.value = !isCinemaMode.value;
  document.body.classList.toggle('cinema-mode', isCinemaMode.value);
}

function switchServer(idx) {
  activeServerIndex.value = idx;
  activeChunk.value = 0;
  const targetList = episodes.value[idx]?.server_data || [];
  const matching =
    targetList.find((e) => e.slug === currentEpisode.value?.slug) ||
    targetList[currentEpisodeIdx.value] ||
    targetList[0];
  if (matching && movie.value) {
    router.replace({
      path: `/xem/${movie.value.slug}/${matching.slug}`,
      query: { server: idx }
    });
  }
}

function goToEpisode(ep) {
  if (!ep || !movie.value) return;
  router.push({
    path: `/xem/${movie.value.slug}/${ep.slug}`,
    query: { server: activeServerIndex.value }
  });
}

function onPlayerProgress({ currentTime, duration }) {
  if (!movie.value || !currentEpisode.value) return;
  saveWatchProgress({
    movie: movie.value,
    episode: currentEpisode.value,
    serverIndex: activeServerIndex.value,
    serverName: currentServer.value?.server_name || '',
    currentTime,
    duration
  });
}

function onPlayerEnded() {
  if (autoNext.value && nextEpisode.value) {
    goToEpisode(nextEpisode.value);
  }
}

function onPosterError(e) {
  if (e.target.src !== FALLBACK_POSTER) e.target.src = FALLBACK_POSTER;
}

function syncInitialSelection() {
  const srvParam = Number(route.query.server);
  if (!Number.isNaN(srvParam) && srvParam >= 0 && srvParam < episodes.value.length) {
    activeServerIndex.value = srvParam;
  } else {
    const progress = movie.value ? getMovieProgress(movie.value.slug) : null;
    if (progress && progress.serverIndex >= 0 && progress.serverIndex < episodes.value.length) {
      activeServerIndex.value = progress.serverIndex;
    } else {
      activeServerIndex.value = 0;
    }
  }

  if (!route.params.epSlug && movie.value) {
    const progress = getMovieProgress(movie.value.slug);
    const list = episodes.value[activeServerIndex.value]?.server_data || [];
    const targetEp =
      (progress?.episodeSlug && list.find((e) => e.slug === progress.episodeSlug)) || list[0];
    if (targetEp) {
      router.replace({
        path: `/xem/${movie.value.slug}/${targetEp.slug}`,
        query: { server: activeServerIndex.value }
      });
    }
  }
}

async function loadWatchData() {
  const slug = route.params.slug;
  if (!slug) return;
  loading.value = true;
  errorMsg.value = '';
  try {
    const data = await getMovieDetail(slug);
    movie.value = data.movie;
    episodes.value = data.episodes;
    syncInitialSelection();
  } catch (err) {
    errorMsg.value = err.message || 'Không thể tải dữ liệu tập phim.';
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.params.slug,
  () => {
    loadWatchData();
  },
  { immediate: true }
);

watch(
  () => [route.params.epSlug, movie.value?.slug, activeServerIndex.value],
  () => {
    if (movie.value && currentEpisode.value) {
      const idx = currentEpisodeIdx.value;
      if (idx >= 0) {
        activeChunk.value = Math.floor(idx / CHUNK_SIZE);
      }
      saveWatchProgress({
        movie: movie.value,
        episode: currentEpisode.value,
        serverIndex: activeServerIndex.value,
        serverName: currentServer.value?.server_name || '',
        currentTime: savedResumeTime.value,
        duration: 0
      });
    }
  }
);

watch(
  () => route.query.server,
  (val) => {
    const idx = Number(val);
    if (!Number.isNaN(idx) && idx >= 0 && idx < episodes.value.length) {
      activeServerIndex.value = idx;
    }
  }
);

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideSettingsClick);
  document.body.classList.remove('cinema-mode');
});
</script>
