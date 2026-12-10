<template>
  <div class="anime-info-container">
    <!-- BREADCRUMB -->
    <div class="breadcrumb-container">
      <div class="breadcrumb-wrapper">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
          <router-link to="/" class="breadcrumb-item">
            <i class="fas fa-home"></i> Trang chủ
          </router-link>
          <span class="breadcrumb-sep">/</span>
          <router-link
            v-if="movie?.type"
            :to="`/danh-sach/${typeRouteSlug}`"
            class="breadcrumb-item"
          >
            {{ movie.typeLabel }}
          </router-link>
          <span v-if="movie?.type" class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">{{ movie?.name || 'Chi tiết phim' }}</span>
        </nav>
      </div>
    </div>

    <!-- LOADING STATE -->
    <div v-if="loading" class="detail-body-wrap" style="padding-top: 24px">
      <div class="detail-hero-content" style="padding: 0">
        <div class="skeleton" style="aspect-ratio: 2/3; width: 100%; border-radius: 12px"></div>
        <div style="display: flex; flex-direction: column; gap: 14px">
          <div class="skeleton" style="height: 36px; width: 70%"></div>
          <div class="skeleton" style="height: 20px; width: 45%"></div>
          <div class="skeleton" style="height: 110px; width: 100%"></div>
          <div class="skeleton" style="height: 44px; width: 280px"></div>
        </div>
      </div>
    </div>

    <!-- ERROR STATE -->
    <div v-else-if="errorMsg" class="empty-state-box" style="min-height: 55vh; justify-content: center">
      <i class="fas fa-exclamation-triangle fa-3x" style="color: #f87171"></i>
      <h2 style="margin: 0; color: #fff">{{ errorMsg }}</h2>
      <div style="display: flex; gap: 10px">
        <button type="button" class="gradient-action-btn" @click="loadDetail">Thử lại</button>
        <router-link to="/" class="btn-outline-action">Về trang chủ</router-link>
      </div>
    </div>

    <!-- CONTENT -->
    <template v-else-if="movie">
      <section class="detail-hero-section">
        <div
          class="detail-hero-bg"
          :style="{ backgroundImage: `url(${movie.thumb_url || movie.poster_url})` }"
        ></div>
        <div class="detail-hero-overlay"></div>

        <div class="detail-hero-content">
          <div class="detail-poster-card">
            <img
              :src="movie.poster_url"
              :alt="movie.name"
              @error="onPosterError"
            />
            <span
              v-if="movie.rating > 0"
              class="detail-rating-badge"
              :class="ratingClass"
            >
              <i class="fas fa-star"></i> {{ movie.rating }}
            </span>
          </div>

          <div>
            <h1 class="detail-title">{{ movie.name }}</h1>
            <p v-if="movie.origin_name" class="detail-origin">
              {{ movie.origin_name }} <span v-if="movie.year">({{ movie.year }})</span>
            </p>

            <div class="detail-badges-row">
              <span v-if="movie.episode_current" class="detail-chip accent">
                <i class="fas fa-play-circle"></i> {{ movie.episode_current }}
              </span>
              <span v-if="movie.quality" class="detail-chip cyan">
                {{ movie.quality }}
              </span>
              <span v-if="movie.lang" class="detail-chip">
                <i class="fas fa-closed-captioning"></i> {{ movie.lang }}
              </span>
              <span v-if="movie.time" class="detail-chip">
                <i class="far fa-clock"></i> {{ movie.time }}
              </span>
              <span v-if="movie.typeLabel" class="detail-chip">
                {{ movie.typeLabel }}
              </span>
            </div>

            <div class="detail-actions">
              <button
                v-if="firstEpisode"
                type="button"
                class="btn-primary-watch"
                @click="watchMovie(savedProgress?.episodeSlug || firstEpisode.slug)"
              >
                <i class="fas fa-play"></i>
                <span>
                  {{ savedProgress ? `Xem tiếp (${savedProgress.episodeName})` : 'Xem ngay' }}
                </span>
              </button>

              <button
                type="button"
                class="btn-outline-action"
                :class="{ saved: favoriteActive }"
                @click="handleToggleFavorite"
              >
                <span class="material-icons" style="font-size: 20px">
                  {{ favoriteActive ? 'bookmark' : 'bookmark_border' }}
                </span>
                <span>{{ favoriteActive ? 'Đã lưu vào tủ' : 'Lưu vào tủ phim' }}</span>
              </button>

              <select
                :value="currentStatus"
                class="filter-select"
                style="width: auto; min-width: 155px; height: 44px; background: rgba(255,255,255,0.08)"
                aria-label="Trạng thái xem"
                @change="onStatusChange($event.target.value)"
              >
                <option value="">+ Danh sách xem</option>
                <option v-for="st in watchStatuses" :key="st.key" :value="st.key">
                  {{ st.label }}
                </option>
              </select>

              <button
                v-if="trailerEmbedUrl"
                type="button"
                class="btn-outline-action"
                @click="showTrailer = true"
              >
                <i class="fab fa-youtube" style="color: #ef4444"></i>
                <span>Xem Trailer</span>
              </button>

              <button type="button" class="btn-outline-action" @click="shareMovie">
                <span class="material-icons" style="font-size: 19px">share</span>
                <span>{{ copied ? 'Đã chép link!' : 'Chia sẻ' }}</span>
              </button>
            </div>

            <div class="detail-meta-grid">
              <div class="detail-meta-item">
                <strong>Trạng thái:</strong>
                <span>{{ movie.episode_current || 'Đang cập nhật' }}</span>
              </div>
              <div class="detail-meta-item">
                <strong>Số tập:</strong>
                <span>{{ movie.episode_total || 'Đang cập nhật' }}</span>
              </div>
              <div class="detail-meta-item">
                <strong>Quốc gia:</strong>
                <span>
                  <template v-if="movie.country?.length">
                    <router-link
                      v-for="(ct, idx) in movie.country"
                      :key="ct.slug"
                      :to="`/quoc-gia/${ct.slug}`"
                      style="color: #67e8f9"
                    >
                      {{ ct.name }}<span v-if="idx < movie.country.length - 1">, </span>
                    </router-link>
                  </template>
                  <template v-else>Đang cập nhật</template>
                </span>
              </div>
              <div class="detail-meta-item">
                <strong>Đạo diễn:</strong>
                <span>{{ formatPeople(movie.director) }}</span>
              </div>
              <div class="detail-meta-item" style="grid-column: 1 / -1">
                <strong>Diễn viên:</strong>
                <span>{{ formatPeople(movie.actor) }}</span>
              </div>
              <div class="detail-meta-item" style="grid-column: 1 / -1">
                <strong>Thể loại:</strong>
                <span style="display: inline-flex; flex-wrap: wrap; gap: 6px; margin-top: 4px">
                  <router-link
                    v-for="cat in movie.category"
                    :key="cat.slug"
                    :to="`/the-loai/${cat.slug}`"
                    class="genre-pill"
                  >
                    {{ cat.name }}
                  </router-link>
                </span>
              </div>
            </div>

            <div class="detail-synopsis">
              <strong style="color: #fff; display: block; margin-bottom: 6px">Nội dung phim:</strong>
              {{ movie.contentText || 'Nội dung phim đang được cập nhật.' }}
            </div>
          </div>
        </div>
      </section>

      <div class="detail-body-wrap">
        <!-- EPISODES LIST BY SERVER -->
        <section v-if="episodes.length > 0" class="episode-card" style="margin-top: 0">
          <div class="episode-header">
            <div style="display: flex; align-items: center; gap: 10px">
              <span class="material-icons" style="color: #8b5cf6">playlist_play</span>
              <strong style="font-size: 1.05rem">Danh sách tập phim</strong>
            </div>

            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
              <select
                v-if="episodeChunks.length > 1 && !epSearch.trim()"
                v-model.number="activeChunk"
                class="chunk-select"
                aria-label="Chọn khoảng tập"
              >
                <option v-for="(chunk, cIdx) in episodeChunks" :key="cIdx" :value="cIdx">
                  {{ chunk.label }}
                </option>
              </select>
              <input
                v-if="currentServerEpisodes.length > 16"
                v-model="epSearch"
                type="text"
                class="ep-search-input"
                placeholder="Tìm số tập..."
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
              @click="activeServerIndex = idx; activeChunk = 0"
            >
              <span>{{ srv.server_name }}</span>
              <span class="tab-count">{{ srv.server_data.length }}</span>
            </button>
          </div>

          <div class="episode-grid-section">
            <div class="episode-grid">
              <router-link
                v-for="ep in displayedEpisodes"
                :key="ep.slug"
                :to="{ path: `/xem/${movie.slug}/${ep.slug}`, query: { server: activeServerIndex } }"
                class="episode-item"
                :class="
                  savedProgress?.episodeSlug === ep.slug
                    ? 'episode-active'
                    : isEpisodeWatched(movie.slug, ep.slug)
                    ? 'episode-watched'
                    : 'episode-default'
                "
              >
                {{ ep.name }}
              </router-link>
            </div>
          </div>
        </section>

        <!-- RELATED MOVIES -->
        <section v-if="relatedMovies.length > 0" class="recommendations-section">
          <div class="rec-section-header">
            <h3>Phim cùng thể loại đề xuất</h3>
          </div>
          <div class="catalog-posts-container">
            <MovieCard v-for="item in relatedMovies" :key="item.slug" :movie="item" />
          </div>
        </section>
      </div>
    </template>

    <!-- TRAILER MODAL -->
    <div v-if="showTrailer && trailerEmbedUrl" class="modal-backdrop" @click.self="showTrailer = false">
      <div class="modal-card" style="max-width: 900px">
        <div class="modal-header">
          <strong>Trailer: {{ movie?.name }}</strong>
          <button
            type="button"
            class="control-pill-btn"
            style="border-radius: 50%; width: 34px; height: 34px; padding: 0; justify-content: center"
            @click="showTrailer = false"
          >
            <span class="material-icons">close</span>
          </button>
        </div>
        <div style="aspect-ratio: 16 / 9; width: 100%; background: #000">
          <iframe
            :src="trailerEmbedUrl"
            style="width: 100%; height: 100%; border: none"
            allowfullscreen
            allow="autoplay; encrypted-media"
          ></iframe>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MovieCard from '../components/MovieCard.vue';
import {
  getMovieDetail,
  getMoviesByCategory,
  getNewUpdates,
  FALLBACK_POSTER
} from '../api/kkphim';
import { useLibraryStore, WATCH_STATUSES } from '../utils/storage';

const route = useRoute();
const router = useRouter();
const {
  isFavorite,
  toggleFavorite,
  getMovieProgress,
  isEpisodeWatched,
  getMovieStatus,
  setMovieStatus
} = useLibraryStore();

const watchStatuses = WATCH_STATUSES;

const movie = ref(null);
const episodes = ref([]);
const relatedMovies = ref([]);
const loading = ref(true);
const errorMsg = ref('');
const CHUNK_SIZE = 50;
const activeServerIndex = ref(0);
const activeChunk = ref(0);
const epSearch = ref('');
const showTrailer = ref(false);
const copied = ref(false);

const favoriteActive = computed(() => (movie.value ? isFavorite(movie.value.slug) : false));
const currentStatus = computed(() => (movie.value ? getMovieStatus(movie.value.slug) : ''));
const savedProgress = computed(() => (movie.value ? getMovieProgress(movie.value.slug) : null));

const typeRouteSlug = computed(() => {
  const map = {
    series: 'phim-bo',
    single: 'phim-le',
    hoathinh: 'hoat-hinh',
    tvshows: 'tv-shows'
  };
  return map[movie.value?.type] || 'phim-moi-cap-nhat';
});

const firstEpisode = computed(() => episodes.value[0]?.server_data?.[0] || null);

const currentServerEpisodes = computed(
  () => episodes.value[activeServerIndex.value]?.server_data || []
);

const filteredServerEpisodes = computed(() => {
  const q = epSearch.value.trim().toLowerCase();
  if (!q) return currentServerEpisodes.value;
  return currentServerEpisodes.value.filter(
    (ep) => ep.name.toLowerCase().includes(q) || ep.slug.toLowerCase().includes(q)
  );
});

const episodeChunks = computed(() => {
  const list = currentServerEpisodes.value;
  const chunks = [];
  for (let i = 0; i < list.length; i += CHUNK_SIZE) {
    const start = i + 1;
    const end = Math.min(i + CHUNK_SIZE, list.length);
    chunks.push({
      label: `Tập ${start} - ${end}`,
      items: list.slice(i, i + CHUNK_SIZE)
    });
  }
  return chunks;
});

const displayedEpisodes = computed(() => {
  if (epSearch.value.trim()) return filteredServerEpisodes.value;
  if (episodeChunks.value.length <= 1) return currentServerEpisodes.value;
  return episodeChunks.value[activeChunk.value]?.items || currentServerEpisodes.value;
});

const ratingClass = computed(() => {
  const r = movie.value?.rating || 0;
  if (r >= 8) return 'rating-excellent';
  if (r >= 6.5) return 'rating-good';
  return 'rating-average';
});

const trailerEmbedUrl = computed(() => {
  const url = movie.value?.trailer_url;
  if (!url) return '';
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`;
  }
  return '';
});

function formatPeople(list) {
  if (!Array.isArray(list) || list.length === 0) return 'Đang cập nhật';
  const clean = list.filter((p) => p && p.trim() && p !== 'Đang cập nhật');
  return clean.length ? clean.join(', ') : 'Đang cập nhật';
}

function handleToggleFavorite() {
  if (movie.value) toggleFavorite(movie.value);
}

function onStatusChange(val) {
  if (movie.value) setMovieStatus(movie.value, val);
}

function watchMovie(epSlug) {
  if (!movie.value) return;
  router.push({
    path: `/xem/${movie.value.slug}/${epSlug}`,
    query: { server: activeServerIndex.value }
  });
}

async function shareMovie() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // ignore clipboard errors
  }
}

function onPosterError(e) {
  if (e.target.src !== FALLBACK_POSTER) e.target.src = FALLBACK_POSTER;
}

async function loadDetail() {
  const slug = route.params.slug;
  if (!slug) return;
  loading.value = true;
  errorMsg.value = '';
  relatedMovies.value = [];
  activeServerIndex.value = 0;
  epSearch.value = '';

  try {
    const data = await getMovieDetail(slug);
    movie.value = data.movie;
    episodes.value = data.episodes;

    // Fetch related movies by first category
    const firstCat = data.movie.category?.[0]?.slug;
    try {
      const rel = firstCat
        ? await getMoviesByCategory(firstCat, { page: 1, limit: 14 })
        : await getNewUpdates(1);
      relatedMovies.value = rel.items
        .filter((i) => i.slug !== data.movie.slug)
        .slice(0, 12);
    } catch {
      relatedMovies.value = [];
    }
  } catch (err) {
    errorMsg.value = err.message || 'Không thể tải thông tin phim.';
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.params.slug,
  () => {
    loadDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  { immediate: true }
);
</script>
