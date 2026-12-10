<template>
  <div class="home-container">
    <!-- HERO SLIDER -->
    <section class="hero-section" aria-label="Phim nổi bật">
      <div v-if="heroLoading" class="hero-carousel skeleton"></div>
      <div v-else-if="heroSlides.length > 0" class="hero-carousel">
        <img
          :key="activeSlide.slug"
          :src="activeSlide.thumb_url || activeSlide.poster_url"
          :alt="activeSlide.name"
          class="hero-slide-bg"
          @error="onBackdropError"
        />
        <div class="hero-overlay"></div>

        <div class="hero-content">
          <div class="hero-text-content">
            <h1 class="hero-title">{{ activeSlide.name }}</h1>
            <p v-if="activeSlide.origin_name" class="hero-origin-title">
              {{ activeSlide.origin_name }}
            </p>

            <div class="hero-meta">
              <span v-if="activeSlide.rating > 0" class="rating-section">
                <i class="fas fa-star"></i> {{ activeSlide.rating }}
              </span>
              <span v-if="activeSlide.year">
                <i class="far fa-calendar-alt"></i> {{ activeSlide.year }}
              </span>
              <span v-if="activeSlide.episode_current">
                <i class="fas fa-film"></i> {{ activeSlide.episode_current }}
              </span>
              <span v-if="activeSlide.time">
                <i class="far fa-clock"></i> {{ activeSlide.time }}
              </span>
              <span v-if="activeSlide.quality" class="status-badge">{{ activeSlide.quality }}</span>
              <span v-if="activeSlide.lang" class="source-badge">{{ activeSlide.lang }}</span>
            </div>

            <div v-if="activeSlide.category?.length" class="hero-genres">
              <router-link
                v-for="cat in activeSlide.category.slice(0, 4)"
                :key="cat.slug"
                :to="`/the-loai/${cat.slug}`"
                class="hero-genre-chip"
              >
                {{ cat.name }}
              </router-link>
            </div>

            <div class="hero-actions">
              <router-link :to="`/xem/${activeSlide.slug}`" class="watch-now-btn">
                <i class="fas fa-play"></i> Xem ngay
              </router-link>
              <router-link :to="`/phim/${activeSlide.slug}`" class="hero-detail-btn">
                <i class="fas fa-info-circle"></i> Chi tiết
              </router-link>
            </div>
          </div>
        </div>

        <div class="thumbnail-navigation">
          <div class="carousel-thumbnails">
            <div
              v-for="(slide, idx) in heroSlides"
              :key="slide.slug"
              class="thumbnail-item"
              :class="{ 'active-thumbnail': idx === heroIndex }"
              @click="selectHeroSlide(idx)"
            >
              <div class="thumbnail-wrapper">
                <img
                  :src="slide.poster_url"
                  :alt="slide.name"
                  class="thumbnail-image"
                  @error="onPosterError"
                />
                <div class="thumbnail-overlay">
                  <div
                    v-if="idx === heroIndex"
                    :key="`prog-${heroTick}`"
                    class="thumbnail-progress"
                  ></div>
                </div>
                <div v-if="idx === heroIndex" class="active-border"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TRENDING CAROUSEL -->
    <section class="trending-section">
      <h2 class="trending-title">Phim thịnh hành</h2>
      <div v-if="trendingLoading" style="display: flex; gap: 12px; overflow: hidden">
        <div
          v-for="n in 6"
          :key="n"
          class="skeleton"
          style="width: 215px; height: 285px; flex-shrink: 0; border-radius: 12px"
        ></div>
      </div>
      <div v-else class="trending-container">
        <button
          type="button"
          class="nav-button nav-button-left"
          aria-label="Cuộn trái"
          @click="scrollTrending(-1)"
        >
          <i class="fas fa-chevron-left"></i>
        </button>

        <div ref="trendingScrollRef" class="trending-scroll">
          <div class="trending-items">
            <router-link
              v-for="(item, idx) in trendingItems"
              :key="item.slug"
              :to="`/phim/${item.slug}`"
              class="trending-item"
              :title="item.name"
            >
              <div class="item-image">
                <img
                  :src="item.poster_url"
                  :alt="item.name"
                  loading="lazy"
                  @error="onPosterError"
                />
                <div class="item-overlay"></div>
                <span class="item-number">{{ idx + 1 }}</span>
                <span class="item-title">{{ item.name }}</span>
              </div>
            </router-link>
          </div>
        </div>

        <button
          type="button"
          class="nav-button nav-button-right"
          aria-label="Cuộn phải"
          @click="scrollTrending(1)"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
      </div>
    </section>

    <!-- MAIN CONTENT + RIGHT SIDEBAR -->
    <div class="home-grid-layout">
      <!-- LEFT COLUMN -->
      <div>
        <!-- LATEST EPISODES / CATEGORY TABS -->
        <section class="latest-episode-section">
          <div class="section-header">
            <div class="episode-tabs">
              <button
                v-for="tab in latestTabs"
                :key="tab.key"
                type="button"
                class="episode-tab-btn"
                :class="{ active: activeLatestTab === tab.key }"
                @click="switchLatestTab(tab.key)"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div v-if="latestLoading" class="anime-posts-container">
            <MovieCardSkeleton v-for="n in 12" :key="n" />
          </div>

          <div v-else-if="latestError" class="empty-state-box">
            <i class="fas fa-exclamation-circle fa-2x" style="color: #f87171"></i>
            <span>{{ latestError }}</span>
            <button type="button" class="gradient-action-btn" @click="fetchLatestTab(activeLatestTab)">
              Thử lại
            </button>
          </div>

          <div v-else-if="latestItems.length === 0" class="empty-state-box">
            <i class="fas fa-film fa-2x"></i>
            <span>Chưa có dữ liệu phim ở mục này.</span>
          </div>

          <div v-else class="anime-posts-container">
            <MovieCard v-for="movie in latestItems" :key="movie.slug" :movie="movie" />
          </div>

          <div class="view-more-container">
            <div class="gradient-line"></div>
            <router-link :to="`/danh-sach/${activeLatestTab}`" class="view-more-btn">
              <span>Xem thêm</span>
              <span class="material-icons" style="font-size: 18px">chevron_right</span>
            </router-link>
          </div>
        </section>

        <!-- RANDOM PICKS: HÔM NAY XEM GÌ -->
        <section class="random-posts-section">
          <div class="section-banner-header">
            <div class="section-banner-left">
              <span class="spin-emoji">🎲</span>
              <h2 class="section-banner-title">Hôm nay xem gì</h2>
            </div>
            <div class="section-banner-actions">
              <button
                type="button"
                class="gradient-action-btn"
                :disabled="randomLoading"
                @click="fetchRandomMovies"
              >
                <i class="fas fa-random" :class="{ 'fa-spin': randomLoading }"></i>
                <span>Ngẫu nhiên</span>
              </button>
              <router-link to="/filter" class="open-link-btn" title="Mở bộ lọc phim">
                <span class="material-icons" style="font-size: 20px">open_in_new</span>
              </router-link>
            </div>
          </div>

          <div v-if="randomLoading" class="anime-posts-container">
            <MovieCardSkeleton v-for="n in 6" :key="n" />
          </div>
          <div v-else class="anime-posts-container">
            <MovieCard v-for="movie in randomItems" :key="movie.slug" :movie="movie" />
          </div>
        </section>

        <!-- THEATER / FEATURED MOVIES -->
        <section class="upcoming-posts-section">
          <div class="section-banner-header">
            <div class="section-banner-left">
              <span style="font-size: 1.35rem">🎬</span>
              <h2 class="section-banner-title">Phim chiếu rạp đặc sắc</h2>
            </div>
            <div class="section-banner-actions">
              <router-link to="/danh-sach/phim-chieu-rap" class="gradient-action-btn">
                <span>Xem tất cả</span>
                <span class="material-icons" style="font-size: 18px">chevron_right</span>
              </router-link>
            </div>
          </div>

          <div v-if="theaterLoading" class="anime-posts-container">
            <MovieCardSkeleton v-for="n in 6" :key="n" />
          </div>
          <div v-else class="anime-posts-container">
            <MovieCard v-for="movie in theaterItems" :key="movie.slug" :movie="movie" />
          </div>
        </section>
      </div>

      <!-- RIGHT SIDEBAR -->
      <aside>
        <!-- TOP 10 RANKING -->
        <div class="top-ten-card">
          <div class="top-ten-header">
            <div class="top-ten-title-wrapper">
              <i class="fas fa-trophy top-ten-icon"></i>
              <h2 class="top-ten-title-text">TOP 10 NỔI BẬT</h2>
            </div>

            <div class="top-ten-tabs">
              <button
                v-for="tab in topTabs"
                :key="tab.key"
                type="button"
                class="top-ten-tab"
                :class="{ active: activeTopTab === tab.key }"
                @click="switchTopTab(tab.key)"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <div v-if="topLoading" style="padding: 12px; display: flex; flex-direction: column; gap: 10px">
            <div v-for="n in 6" :key="n" class="skeleton" style="height: 68px"></div>
          </div>

          <div v-else>
            <router-link
              v-for="(item, idx) in topItems"
              :key="item.slug"
              :to="`/phim/${item.slug}`"
              class="top-ten-item"
            >
              <div
                class="rank-number"
                :class="idx < 3 ? 'rank-top' : idx < 6 ? 'rank-high' : 'rank-normal'"
              >
                {{ idx + 1 }}
              </div>
              <div class="top-ten-poster">
                <img :src="item.poster_url" :alt="item.name" loading="lazy" @error="onPosterError" />
              </div>
              <div class="top-ten-info">
                <div class="top-ten-name">{{ item.name }}</div>
                <div class="top-ten-sub">
                  <span style="color: #00d4ff; font-weight: 600">
                    {{ item.episode_current || item.quality }}
                  </span>
                  <span v-if="item.year">{{ item.year }}</span>
                  <span v-if="item.rating > 0" style="color: #fbbf24">★ {{ item.rating }}</span>
                </div>
              </div>
            </router-link>
          </div>
        </div>

        <!-- CONTINUE WATCHING WIDGET -->
        <div v-if="history.length > 0" class="sidebar-widget">
          <h3 class="sidebar-widget-title">
            <i class="fas fa-history" style="color: #00d4ff"></i>
            <span>Tiếp tục xem</span>
          </h3>
          <div style="display: flex; flex-direction: column; gap: 10px">
            <router-link
              v-for="h in history.slice(0, 4)"
              :key="h.slug"
              :to="`/xem/${h.slug}/${h.episodeSlug}`"
              style="
                display: flex;
                gap: 10px;
                align-items: center;
                padding: 8px;
                border-radius: 8px;
                background: rgba(255, 255, 255, 0.04);
                border: 1px solid rgba(255, 255, 255, 0.08);
              "
            >
              <img
                :src="h.poster_url"
                :alt="h.name"
                style="width: 44px; height: 62px; object-fit: cover; border-radius: 4px"
                @error="onPosterError"
              />
              <div style="flex: 1; min-width: 0">
                <div
                  style="
                    font-size: 0.84rem;
                    font-weight: 600;
                    color: #f1f5f9;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                  "
                >
                  {{ h.name }}
                </div>
                <div style="font-size: 0.74rem; color: #00d4ff; margin-top: 3px">
                  Đang xem: {{ h.episodeName }}
                </div>
              </div>
              <i class="fas fa-play-circle" style="color: #ff5722; font-size: 1.2rem"></i>
            </router-link>
          </div>
        </div>

        <!-- QUICK GENRES -->
        <div v-if="categories.length > 0" class="sidebar-widget">
          <h3 class="sidebar-widget-title">
            <i class="fas fa-tags" style="color: #a78bfa"></i>
            <span>Thể loại nổi bật</span>
          </h3>
          <div class="genre-pills-wrap">
            <router-link
              v-for="cat in categories.slice(0, 18)"
              :key="cat.slug"
              :to="`/the-loai/${cat.slug}`"
              class="genre-pill"
            >
              {{ cat.name }}
            </router-link>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import MovieCard from '../components/MovieCard.vue';
import MovieCardSkeleton from '../components/MovieCardSkeleton.vue';
import {
  getNewUpdates,
  getMovieList,
  FALLBACK_POSTER,
  FALLBACK_BACKDROP
} from '../api/kkphim';
import { useLibraryStore } from '../utils/storage';

defineProps({
  categories: {
    type: Array,
    default: () => []
  }
});

const { history } = useLibraryStore();

// Hero slider
const heroSlides = ref([]);
const heroLoading = ref(true);
const heroIndex = ref(0);
const heroTick = ref(0);
let heroTimer = null;

const activeSlide = computed(() => heroSlides.value[heroIndex.value] || {});

function startHeroAutoplay() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => {
    if (heroSlides.value.length > 1) {
      heroIndex.value = (heroIndex.value + 1) % heroSlides.value.length;
      heroTick.value += 1;
    }
  }, 6000);
}

function selectHeroSlide(idx) {
  heroIndex.value = idx;
  heroTick.value += 1;
  startHeroAutoplay();
}

// Trending
const trendingItems = ref([]);
const trendingLoading = ref(true);
const trendingScrollRef = ref(null);

function scrollTrending(dir) {
  const el = trendingScrollRef.value;
  if (!el) return;
  el.scrollBy({ left: dir * 680, behavior: 'smooth' });
}

// Latest tabs
const latestTabs = [
  { key: 'phim-moi-cap-nhat', label: 'Tất cả' },
  { key: 'phim-bo', label: 'Phim bộ' },
  { key: 'phim-le', label: 'Phim lẻ' },
  { key: 'hoat-hinh', label: 'Hoạt hình' },
  { key: 'tv-shows', label: 'TV Shows' }
];
const activeLatestTab = ref('phim-moi-cap-nhat');
const latestItems = ref([]);
const latestLoading = ref(true);
const latestError = ref('');

async function fetchLatestTab(tabKey) {
  latestLoading.value = true;
  latestError.value = '';
  try {
    const res =
      tabKey === 'phim-moi-cap-nhat'
        ? await getNewUpdates(1)
        : await getMovieList(tabKey, { page: 1, limit: 12 });
    latestItems.value = res.items.slice(0, 12);
  } catch {
    latestError.value = 'Không thể tải danh sách phim. Vui lòng thử lại.';
  } finally {
    latestLoading.value = false;
  }
}

function switchLatestTab(key) {
  if (activeLatestTab.value === key) return;
  activeLatestTab.value = key;
  fetchLatestTab(key);
}

// Random picks
const randomItems = ref([]);
const randomLoading = ref(true);

async function fetchRandomMovies() {
  randomLoading.value = true;
  try {
    const randomPage = Math.floor(Math.random() * 12) + 1;
    const res = await getMovieList('phim-vietsub', { page: randomPage, limit: 18 });
    const shuffled = [...res.items].sort(() => Math.random() - 0.5);
    randomItems.value = shuffled.slice(0, 6);
  } catch {
    randomItems.value = [];
  } finally {
    randomLoading.value = false;
  }
}

// Theater
const theaterItems = ref([]);
const theaterLoading = ref(true);

// Top 10 sidebar
const topTabs = [
  { key: 'phim-moi-cap-nhat', label: 'Hôm nay' },
  { key: 'phim-bo', label: 'Phim Bộ' },
  { key: 'phim-le', label: 'Phim Lẻ' },
  { key: 'hoat-hinh', label: 'Hoạt Hình' }
];
const activeTopTab = ref('phim-moi-cap-nhat');
const topItems = ref([]);
const topLoading = ref(true);

async function fetchTopTab(key) {
  topLoading.value = true;
  try {
    const res =
      key === 'phim-moi-cap-nhat'
        ? await getNewUpdates(1)
        : await getMovieList(key, { page: 1, limit: 10, sort_field: 'year', sort_type: 'desc' });
    topItems.value = res.items.slice(0, 10);
  } catch {
    topItems.value = [];
  } finally {
    topLoading.value = false;
  }
}

function switchTopTab(key) {
  if (activeTopTab.value === key) return;
  activeTopTab.value = key;
  fetchTopTab(key);
}

function onPosterError(e) {
  if (e.target.src !== FALLBACK_POSTER) e.target.src = FALLBACK_POSTER;
}

function onBackdropError(e) {
  if (e.target.src !== FALLBACK_BACKDROP) e.target.src = FALLBACK_BACKDROP;
}

onMounted(async () => {
  const [updatesRes, theaterRes] = await Promise.allSettled([
    getNewUpdates(1),
    getMovieList('phim-chieu-rap', { page: 1, limit: 12 })
  ]);

  if (updatesRes.status === 'fulfilled') {
    const items = updatesRes.value.items;
    heroSlides.value = items.slice(0, 5);
    latestItems.value = items.slice(0, 12);
    topItems.value = items.slice(0, 10);
    startHeroAutoplay();
  }
  heroLoading.value = false;
  latestLoading.value = false;
  topLoading.value = false;

  if (theaterRes.status === 'fulfilled') {
    const tItems = theaterRes.value.items;
    trendingItems.value = tItems.slice(0, 12);
    theaterItems.value = tItems.slice(0, 6);
  } else if (updatesRes.status === 'fulfilled') {
    trendingItems.value = updatesRes.value.items.slice(5, 17);
  }
  trendingLoading.value = false;
  theaterLoading.value = false;

  fetchRandomMovies();
});

onBeforeUnmount(() => {
  clearInterval(heroTimer);
});
</script>
