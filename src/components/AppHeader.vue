<template>
  <header class="site-header">
    <div class="YL__toolbar-blur">
      <button
        type="button"
        class="header-icon-btn"
        aria-label="Mở menu"
        @click="$emit('toggle-drawer')"
      >
        <span class="material-icons">{{ drawerOpen ? 'close' : 'menu' }}</span>
      </button>

      <router-link to="/" class="header-brand" title="Movie47 - Trang chủ">
        <i class="fas fa-play-circle header-brand-icon"></i>
        <span class="header-brand-text">Movie<span>47</span></span>
      </router-link>

      <nav class="header-nav-links" aria-label="Danh mục chính">
        <router-link to="/danh-sach/phim-bo" class="header-nav-pill" active-class="active">
          Phim bộ
        </router-link>
        <router-link to="/danh-sach/phim-le" class="header-nav-pill" active-class="active">
          Phim lẻ
        </router-link>
        <router-link to="/danh-sach/hoat-hinh" class="header-nav-pill" active-class="active">
          Hoạt hình
        </router-link>
        <router-link to="/danh-sach/tv-shows" class="header-nav-pill" active-class="active">
          TV Shows
        </router-link>
        <button type="button" class="header-nav-pill" @click="$emit('open-genres')">
          Thể loại
        </button>
        <button type="button" class="header-nav-pill" @click="$emit('open-filter')">
          Quốc gia
        </button>
        <button type="button" class="header-nav-pill" @click="$emit('open-filter')">
          Năm
        </button>
        <button type="button" class="header-nav-pill" @click="$emit('open-filter')">
          Bộ lọc
        </button>
      </nav>

      <div class="header-spacer"></div>

      <div class="YL__toolbar-input-container" ref="searchContainerRef">
        <div class="header-search-box">
          <input
            v-model="keyword"
            type="text"
            class="header-search-input"
            placeholder="Tìm kiếm tên phim..."
            aria-label="Tìm kiếm phim"
            @focus="onFocusSearch"
            @keyup.enter="submitSearch"
            @keyup.esc="closeLiveSearch"
          />
          <button
            v-if="keyword"
            type="button"
            class="header-search-clear"
            aria-label="Xóa từ khóa"
            @click="clearSearch"
          >
            <span class="material-icons" style="font-size: 18px">close</span>
          </button>
        </div>
        <button
          type="button"
          class="YL__toolbar-input-btn"
          aria-label="Tìm kiếm"
          :disabled="!keyword.trim()"
          @click="submitSearch"
        >
          <span class="material-icons" style="font-size: 20px">search</span>
        </button>
      </div>

      <div class="header-spacer"></div>

      <div class="header-actions">
        <button
          type="button"
          class="header-icon-btn mobile-search-toggle"
          title="Tìm kiếm phim"
          aria-label="Mở thanh tìm kiếm"
          @click="toggleMobileSearch"
        >
          <span class="material-icons" style="font-size: 21px">
            {{ mobileSearchOpen ? 'close' : 'search' }}
          </span>
        </button>

        <button
          type="button"
          class="header-icon-btn"
          title="Bộ lọc nâng cao"
          aria-label="Bộ lọc nâng cao"
          @click="$emit('open-filter')"
        >
          <span class="material-icons" style="font-size: 21px">tune</span>
        </button>

        <router-link
          to="/profile?tab=dcc"
          class="header-profile-btn"
          :title="`Cấp bậc: ${currentRank.name} (${totalDcc} DCC)`"
        >
          <span class="material-icons" style="font-size: 18px" :style="{ color: currentRank.color }">
            {{ currentRank.icon }}
          </span>
          <span class="header-profile-label" :style="{ color: currentRank.color }">
            {{ currentRank.name }}
          </span>
          <span style="font-size: 11px; font-weight: 700; color: #0284c7">
            {{ totalDcc }}
          </span>
        </router-link>

        <router-link
          to="/profile"
          class="header-profile-btn"
          title="Tủ phim đã lưu"
        >
          <span class="material-icons" style="font-size: 20px; color: #1976d2">bookmarks</span>
          <span class="header-profile-label">Tủ phim</span>
          <span
            v-if="libraryCount > 0"
            style="background:#ef4444;color:#fff;border-radius:999px;padding:1px 6px;font-size:11px;font-weight:700"
          >
            {{ libraryCount > 99 ? '99+' : libraryCount }}
          </span>
        </router-link>

        <router-link
          v-if="isAuthenticated"
          to="/profile"
          class="header-profile-btn"
          :title="`Hồ sơ: ${currentUser?.name}`"
        >
          <img
            v-if="isImageAvatar(currentUser?.avatar)"
            :src="currentUser.avatar"
            :alt="currentUser?.name"
            style="width: 22px; height: 22px; border-radius: 50%; object-fit: cover"
          />
          <i v-else :class="currentUser?.avatar || 'fas fa-user-astronaut'" style="color: #6366f1"></i>
          <span class="header-profile-label">{{ currentUser?.name }}</span>
        </router-link>

        <router-link
          v-else
          to="/auth/login"
          class="header-profile-btn"
          style="background: #1976d2; color: #fff; border-color: #1976d2"
          title="Đăng nhập / Đăng ký"
        >
          <span class="material-icons" style="font-size: 18px">login</span>
          <span class="header-profile-label">Đăng nhập</span>
        </router-link>
      </div>
    </div>

    <!-- Mobile Expandable Full-Width Search Bar -->
    <div v-if="mobileSearchOpen" class="mobile-search-bar">
      <div class="header-search-box" style="flex: 1; min-width: 0; border-radius: 6px 0 0 6px">
        <input
          ref="mobileSearchInputRef"
          v-model="keyword"
          type="text"
          class="header-search-input"
          placeholder="Tìm kiếm tên phim..."
          aria-label="Tìm kiếm phim trên di động"
          @focus="onFocusSearch"
          @keyup.enter="submitSearch"
          @keyup.esc="closeMobileSearch"
        />
        <button
          v-if="keyword"
          type="button"
          class="header-search-clear"
          aria-label="Xóa từ khóa"
          @click="clearSearch"
        >
          <span class="material-icons" style="font-size: 18px">close</span>
        </button>
      </div>
      <button
        type="button"
        class="YL__toolbar-input-btn"
        style="width: 44px; border-radius: 0 6px 6px 0"
        aria-label="Tìm kiếm"
        :disabled="!keyword.trim()"
        @click="submitSearch"
      >
        <span class="material-icons" style="font-size: 20px">search</span>
      </button>
    </div>

    <!-- Live Search Dropdown Overlay -->
    <div
      v-if="showOverlay && keyword.trim().length > 0"
      class="live-search-overlay"
      @click.self="closeLiveSearch"
    >
      <div class="live-search-container">
        <div class="live-search-header">
          <span>
            Kết quả tìm kiếm cho: <strong style="color: #00d4ff">"{{ keyword.trim() }}"</strong>
          </span>
          <div style="display: flex; gap: 10px; align-items: center">
            <button
              v-if="results.length > 0"
              type="button"
              class="gradient-action-btn"
              style="height: 32px; font-size: 0.8rem; padding: 0 12px; white-space: nowrap; flex-shrink: 0"
              @click="submitSearch"
            >
              Xem tất cả <i class="fas fa-arrow-right"></i>
            </button>
            <button
              type="button"
              class="control-pill-btn"
              style="min-height: 32px; padding: 5px 12px; white-space: nowrap; flex-shrink: 0"
              @click="closeLiveSearch"
            >
              Đóng
            </button>
          </div>
        </div>

        <div v-if="loading" class="live-search-loading">
          <i class="fas fa-spinner fa-spin fa-2x" style="color: #00d4ff"></i>
          <span>Đang tìm phim...</span>
        </div>

        <div v-else-if="errorMsg" class="live-search-empty">
          <i class="fas fa-exclamation-triangle fa-2x" style="color: #f87171"></i>
          <span>{{ errorMsg }}</span>
        </div>

        <div v-else-if="results.length === 0" class="live-search-empty">
          <i class="fas fa-film fa-2x" style="opacity: 0.5"></i>
          <span>Không tìm thấy phim phù hợp với "{{ keyword.trim() }}"</span>
          <span style="font-size: 0.8rem; color: #9ca3af">
            Thử gõ từ khóa ngắn hơn, tên tiếng Anh hoặc khám phá nhanh:
          </span>
          <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-top: 6px">
            <router-link
              to="/danh-sach/phim-moi-cap-nhat"
              class="control-pill-btn"
              style="text-decoration: none"
              @click="closeLiveSearch"
            >
              Phim mới cập nhật
            </router-link>
            <router-link
              to="/danh-sach/phim-bo"
              class="control-pill-btn"
              style="text-decoration: none"
              @click="closeLiveSearch"
            >
              Phim bộ
            </router-link>
            <router-link
              to="/danh-sach/phim-le"
              class="control-pill-btn"
              style="text-decoration: none"
              @click="closeLiveSearch"
            >
              Phim lẻ
            </router-link>
            <router-link
              to="/danh-sach/hoat-hinh"
              class="control-pill-btn"
              style="text-decoration: none"
              @click="closeLiveSearch"
            >
              Hoạt hình
            </router-link>
          </div>
        </div>

        <div v-else class="results-grid">
          <div
            v-for="item in results"
            :key="item.slug"
            class="result-card"
            @click="goToMovie(item.slug)"
          >
            <div class="result-poster">
              <img
                :src="item.poster_url"
                :alt="item.name"
                loading="lazy"
                @error="onResultImgError"
              />
            </div>
            <div class="result-info">
              <h4 class="result-title">{{ item.name }}</h4>
              <div class="result-meta">
                <span class="result-status">{{ item.episode_current || item.quality }}</span>
                <span class="result-type">{{ item.year || item.typeLabel }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { searchMovies, FALLBACK_POSTER } from '../api/kkphim';
import { useLibraryStore } from '../utils/storage';

defineProps({
  drawerOpen: {
    type: Boolean,
    default: false
  }
});

defineEmits(['toggle-drawer', 'open-genres', 'open-filter']);

const router = useRouter();
const route = useRoute();
const { currentUser, isAuthenticated, favorites, totalDcc, currentRank } = useLibraryStore();

function isImageAvatar(av) {
  return Boolean(av && (av.startsWith('data:image/') || av.startsWith('http')));
}

const libraryCount = computed(() => favorites.value.length);

const keyword = ref('');
const showOverlay = ref(false);
const mobileSearchOpen = ref(false);
const mobileSearchInputRef = ref(null);
const loading = ref(false);
const errorMsg = ref('');
const results = ref([]);
const searchContainerRef = ref(null);

let debounceTimer = null;
let abortCtrl = null;

function toggleMobileSearch() {
  mobileSearchOpen.value = !mobileSearchOpen.value;
  if (mobileSearchOpen.value) {
    nextTick(() => {
      mobileSearchInputRef.value?.focus();
    });
  } else {
    showOverlay.value = false;
  }
}

function closeMobileSearch() {
  mobileSearchOpen.value = false;
  showOverlay.value = false;
}

function onFocusSearch() {
  if (keyword.value.trim().length > 0) {
    showOverlay.value = true;
  }
}

function closeLiveSearch() {
  showOverlay.value = false;
}

function clearSearch() {
  keyword.value = '';
  results.value = [];
  showOverlay.value = false;
}

function submitSearch() {
  const q = keyword.value.trim();
  if (!q) return;
  showOverlay.value = false;
  mobileSearchOpen.value = false;
  router.push({ path: '/tim-kiem', query: { q, page: 1 } });
}

function goToMovie(slug) {
  showOverlay.value = false;
  mobileSearchOpen.value = false;
  router.push(`/phim/${slug}`);
}

function onResultImgError(e) {
  if (e.target.src !== FALLBACK_POSTER) {
    e.target.src = FALLBACK_POSTER;
  }
}

watch(
  () => route.fullPath,
  () => {
    mobileSearchOpen.value = false;
    showOverlay.value = false;
  }
);

watch(keyword, (val) => {
  const q = val.trim();
  clearTimeout(debounceTimer);
  if (abortCtrl) {
    abortCtrl.abort();
    abortCtrl = null;
  }

  if (!q) {
    results.value = [];
    loading.value = false;
    errorMsg.value = '';
    showOverlay.value = false;
    return;
  }

  showOverlay.value = true;
  loading.value = true;
  errorMsg.value = '';

  debounceTimer = setTimeout(async () => {
    abortCtrl = new AbortController();
    try {
      const res = await searchMovies(q, { page: 1, limit: 16 }, { signal: abortCtrl.signal });
      results.value = res.items;
    } catch (err) {
      if (err.name !== 'AbortError') {
        errorMsg.value = 'Không thể tìm kiếm lúc này. Vui lòng thử lại.';
      }
    } finally {
      loading.value = false;
    }
  }, 300);
});

watch(
  () => route.fullPath,
  () => {
    showOverlay.value = false;
  }
);

function handleKeydown(e) {
  if (e.key === 'Escape' && showOverlay.value) {
    closeLiveSearch();
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  clearTimeout(debounceTimer);
  if (abortCtrl) abortCtrl.abort();
  document.removeEventListener('keydown', handleKeydown);
});
</script>
