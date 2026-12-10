<template>
  <div class="profile-page">
    <div class="profile-container">
      <!-- HEADER -->
      <div class="profile-header-card">
        <div style="display: flex; align-items: center; gap: 16px">
          <div
            style="
              width: 68px;
              height: 68px;
              border-radius: 50%;
              border: 3px solid rgba(0, 212, 255, 0.35);
              background: linear-gradient(135deg, #6366f1, #00d4ff);
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 1.8rem;
              color: #fff;
            "
          >
            <i class="fas fa-user-astronaut"></i>
          </div>
          <div>
            <h1 style="margin: 0; font-size: 1.4rem; font-weight: 800; color: #fff">
              Tủ phim cá nhân
            </h1>
            <p style="margin: 4px 0 0; font-size: 0.88rem; color: rgba(255, 255, 255, 0.72)">
              Quản lý phim yêu thích và lịch sử xem trực tiếp trên trình duyệt (LocalStorage)
            </p>
          </div>
        </div>

        <div style="display: flex; gap: 10px; flex-wrap: wrap">
          <button
            v-if="activeTab === 'history' && history.length > 0"
            type="button"
            class="btn-outline-action"
            style="border-color: rgba(239, 68, 68, 0.45); color: #fca5a5"
            @click="confirmClearHistory"
          >
            <span class="material-icons" style="font-size: 18px">delete_sweep</span>
            <span>Xóa lịch sử</span>
          </button>
          <button
            v-if="activeTab === 'favorites' && favorites.length > 0"
            type="button"
            class="btn-outline-action"
            style="border-color: rgba(239, 68, 68, 0.45); color: #fca5a5"
            @click="confirmClearFavorites"
          >
            <span class="material-icons" style="font-size: 18px">delete_sweep</span>
            <span>Xóa tủ phim</span>
          </button>
        </div>
      </div>

      <!-- STATS -->
      <div class="profile-stats">
        <div class="stat-card">
          <div class="stat-value">{{ favorites.length }}</div>
          <div class="stat-label">Phim yêu thích</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ history.length }}</div>
          <div class="stat-label">Phim đã xem</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ totalWatchedEpisodes }}</div>
          <div class="stat-label">Tập đã xem</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">{{ topGenre }}</div>
          <div class="stat-label">Thể loại yêu thích</div>
        </div>
      </div>

      <!-- TABS + FILTER -->
      <div class="status-nav-card">
        <div class="episode-tabs">
          <button
            type="button"
            class="episode-tab-btn"
            :class="{ active: activeTab === 'favorites' }"
            @click="activeTab = 'favorites'"
          >
            <i class="fas fa-heart" style="margin-right: 6px"></i>
            Tủ phim yêu thích ({{ favorites.length }})
          </button>
          <button
            type="button"
            class="episode-tab-btn"
            :class="{ active: activeTab === 'history' }"
            @click="activeTab = 'history'"
          >
            <i class="fas fa-history" style="margin-right: 6px"></i>
            Lịch sử đã xem ({{ history.length }})
          </button>
        </div>

        <div style="display: flex; gap: 10px; align-items: center; padding: 6px 0">
          <input
            v-model="searchQuery"
            type="text"
            class="ep-search-input"
            placeholder="Tìm trong danh sách..."
          />
        </div>
      </div>

      <!-- FAVORITES LIST -->
      <template v-if="activeTab === 'favorites'">
        <div v-if="filteredFavorites.length === 0" class="empty-state-box">
          <span class="material-icons" style="font-size: 56px; opacity: 0.35">bookmark_border</span>
          <h3 style="margin: 0; color: #fff">Tủ phim yêu thích đang trống</h3>
          <span>Bấm "Lưu vào tủ phim" tại trang chi tiết hoặc trang xem phim để thêm.</span>
          <router-link to="/" class="gradient-action-btn">Khám phá phim ngay</router-link>
        </div>

        <div v-else class="catalog-posts-container">
          <div v-for="item in filteredFavorites" :key="item.slug" class="profile-anime-card">
            <button
              type="button"
              class="profile-delete-btn"
              title="Xóa khỏi tủ phim"
              @click="removeFavorite(item.slug)"
            >
              <span class="material-icons" style="font-size: 16px">close</span>
            </button>

            <router-link :to="`/phim/${item.slug}`">
              <div class="anime-poster-wrapper">
                <img
                  :src="item.poster_url"
                  :alt="item.name"
                  class="anime-poster"
                  loading="lazy"
                  @error="onPosterError"
                />
                <div class="anime-badges">
                  <span v-if="item.episode_current" class="anime-badge episode-badge">
                    {{ item.episode_current }}
                  </span>
                </div>
              </div>
            </router-link>

            <div class="anime-details">
              <router-link :to="`/phim/${item.slug}`">
                <h3 class="anime-title">{{ item.name }}</h3>
              </router-link>
              <div class="anime-meta">
                <span class="anime-type">{{ item.typeLabel || 'Phim' }}</span>
                <span v-if="item.year" class="anime-year-right">{{ item.year }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- HISTORY LIST -->
      <template v-else>
        <div v-if="filteredHistory.length === 0" class="empty-state-box">
          <span class="material-icons" style="font-size: 56px; opacity: 0.35">history</span>
          <h3 style="margin: 0; color: #fff">Chưa có lịch sử xem phim</h3>
          <span>Hệ thống sẽ tự động ghi lại tập phim và mốc thời gian khi bạn xem.</span>
          <router-link to="/" class="gradient-action-btn">Xem phim ngay</router-link>
        </div>

        <div v-else class="catalog-posts-container">
          <div v-for="item in filteredHistory" :key="item.slug" class="profile-anime-card">
            <button
              type="button"
              class="profile-delete-btn"
              title="Xóa khỏi lịch sử"
              @click="removeHistoryItem(item.slug)"
            >
              <span class="material-icons" style="font-size: 16px">close</span>
            </button>

            <router-link :to="`/xem/${item.slug}/${item.episodeSlug}`">
              <div class="anime-poster-wrapper">
                <img
                  :src="item.poster_url"
                  :alt="item.name"
                  class="anime-poster"
                  loading="lazy"
                  @error="onPosterError"
                />
                <div class="anime-badges">
                  <span class="anime-badge episode-badge">
                    <i class="fas fa-play"></i> {{ item.episodeName }}
                  </span>
                </div>
              </div>
            </router-link>

            <div class="anime-details">
              <router-link :to="`/xem/${item.slug}/${item.episodeSlug}`">
                <h3 class="anime-title">{{ item.name }}</h3>
              </router-link>
              <div class="anime-meta">
                <span style="color: #00d4ff; font-weight: 600">
                  {{ formatProgress(item.currentTime, item.duration) }}
                </span>
                <span class="anime-year-right">{{ formatRelative(item.watchedAt) }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { FALLBACK_POSTER } from '../api/kkphim';
import { useLibraryStore } from '../utils/storage';

const route = useRoute();
const {
  favorites,
  history,
  totalWatchedEpisodes,
  removeFavorite,
  removeHistoryItem,
  clearHistory,
  clearFavorites
} = useLibraryStore();

const activeTab = ref(route.query.tab === 'history' ? 'history' : 'favorites');
const searchQuery = ref('');

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'history' || tab === 'favorites') activeTab.value = tab;
  }
);

const filteredFavorites = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return favorites.value;
  return favorites.value.filter(
    (m) => m.name.toLowerCase().includes(q) || (m.origin_name || '').toLowerCase().includes(q)
  );
});

const filteredHistory = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return history.value;
  return history.value.filter(
    (m) => m.name.toLowerCase().includes(q) || (m.origin_name || '').toLowerCase().includes(q)
  );
});

const topGenre = computed(() => {
  const counts = {};
  for (const m of [...favorites.value, ...history.value]) {
    for (const c of m.category || []) {
      counts[c.name] = (counts[c.name] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : 'Đa dạng';
});

function formatProgress(cur, dur) {
  if (!cur) return 'Đã mở';
  const m = Math.floor(cur / 60);
  const s = Math.floor(cur % 60);
  const curStr = `${m}:${String(s).padStart(2, '0')}`;
  if (dur > 0) {
    const pct = Math.min(100, Math.round((cur / dur) * 100));
    return `${curStr} (${pct}%)`;
  }
  return `Mốc ${curStr}`;
}

function formatRelative(ts) {
  if (!ts) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin}p trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h trước`;
  return `${Math.floor(diffHr / 24)}d trước`;
}

function confirmClearHistory() {
  if (window.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử đã xem?')) {
    clearHistory();
  }
}

function confirmClearFavorites() {
  if (window.confirm('Bạn có chắc muốn xóa toàn bộ tủ phim yêu thích?')) {
    clearFavorites();
  }
}

function onPosterError(e) {
  if (e.target.src !== FALLBACK_POSTER) e.target.src = FALLBACK_POSTER;
}
</script>
