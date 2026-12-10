<template>
  <div class="catalog-page">
    <div class="catalog-container">
      <!-- BREADCRUMB -->
      <div class="breadcrumb-nav" style="margin-bottom: 14px">
        <router-link to="/" class="breadcrumb-item">
          <i class="fas fa-home"></i> Trang chủ
        </router-link>
        <span class="breadcrumb-sep">/</span>
        <span class="breadcrumb-current">{{ pageTitle }}</span>
      </div>

      <div
        style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 16px;
        "
      >
        <div>
          <h1 style="margin: 0; font-size: 1.55rem; font-weight: 800; color: #fff">
            {{ pageTitle }}
          </h1>
          <p v-if="!loading" style="margin: 4px 0 0; font-size: 0.86rem; color: #94a3b8">
            Tổng cộng {{ pagination.totalItems.toLocaleString('vi-VN') }} phim — Trang
            {{ pagination.currentPage }} / {{ pagination.totalPages }}
          </p>
        </div>
      </div>

      <!-- FILTER BAR -->
      <div class="catalog-filter-panel">
        <div class="catalog-filter-grid">
          <div v-if="mode === 'search'">
            <label class="filter-label">Từ khóa</label>
            <input
              v-model="filters.keyword"
              type="text"
              class="filter-select"
              placeholder="Nhập tên phim..."
              @keyup.enter="applyFilters(1)"
            />
          </div>

          <div>
            <label class="filter-label">Loại phim</label>
            <select v-model="filters.type" class="filter-select" @change="onTypeChange">
              <option v-for="t in typeOptions" :key="t.slug" :value="t.slug">
                {{ t.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Thể loại</label>
            <select v-model="filters.category" class="filter-select" @change="applyFilters(1)">
              <option value="">Tất cả thể loại</option>
              <option v-for="c in categories" :key="c.slug" :value="c.slug">
                {{ c.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Quốc gia</label>
            <select v-model="filters.country" class="filter-select" @change="applyFilters(1)">
              <option value="">Tất cả quốc gia</option>
              <option v-for="ct in countries" :key="ct.slug" :value="ct.slug">
                {{ ct.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Năm phát hành</label>
            <select v-model="filters.year" class="filter-select" @change="applyFilters(1)">
              <option value="">Tất cả năm</option>
              <option v-for="y in years" :key="y" :value="String(y)">
                {{ y }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Ngôn ngữ</label>
            <select v-model="filters.sort_lang" class="filter-select" @change="applyFilters(1)">
              <option value="">Tất cả ngôn ngữ</option>
              <option value="vietsub">Vietsub</option>
              <option value="thuyet-minh">Thuyết Minh</option>
              <option value="long-tieng">Lồng Tiếng</option>
            </select>
          </div>

          <div>
            <label class="filter-label">Sắp xếp</label>
            <select v-model="sortKey" class="filter-select" @change="applyFilters(1)">
              <option value="modified.time:desc">Mới cập nhật</option>
              <option value="year:desc">Năm mới nhất</option>
              <option value="year:asc">Năm cũ nhất</option>
              <option value="_id:desc">Mới đăng</option>
            </select>
          </div>
        </div>
      </div>

      <!-- LOADING SKELETON -->
      <div v-if="loading" class="catalog-posts-container">
        <MovieCardSkeleton v-for="n in 18" :key="n" />
      </div>

      <!-- ERROR -->
      <div v-else-if="errorMsg" class="empty-state-box">
        <i class="fas fa-exclamation-triangle fa-2x" style="color: #f87171"></i>
        <span>{{ errorMsg }}</span>
        <button type="button" class="gradient-action-btn" @click="fetchCatalog">Thử lại</button>
      </div>

      <!-- EMPTY -->
      <div v-else-if="items.length === 0" class="empty-state-box">
        <i class="fas fa-film fa-3x" style="opacity: 0.4"></i>
        <h3 style="margin: 0; color: #fff">Không tìm thấy phim phù hợp</h3>
        <span>Thử thay đổi bộ lọc, bỏ dấu tiếng Việt hoặc chọn nhanh danh mục bên dưới.</span>
        <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 6px">
          <button type="button" class="btn-outline-action" @click="resetAllFilters">
            Đặt lại bộ lọc
          </button>
          <router-link to="/danh-sach/phim-moi-cap-nhat" class="control-pill-btn" style="text-decoration: none">
            Phim mới cập nhật
          </router-link>
          <router-link to="/danh-sach/phim-bo" class="control-pill-btn" style="text-decoration: none">
            Phim bộ
          </router-link>
          <router-link to="/danh-sach/phim-le" class="control-pill-btn" style="text-decoration: none">
            Phim lẻ
          </router-link>
        </div>
      </div>

      <!-- GRID -->
      <div v-else class="catalog-posts-container">
        <MovieCard v-for="movie in items" :key="movie.slug" :movie="movie" />
      </div>

      <!-- PAGINATION -->
      <div v-if="!loading && pagination.totalPages > 1" class="pagination-bar">
        <button
          type="button"
          class="page-btn"
          :disabled="pagination.currentPage <= 1"
          @click="goToPage(1)"
        >
          Đầu
        </button>
        <button
          type="button"
          class="page-btn"
          :disabled="pagination.currentPage <= 1"
          @click="goToPage(pagination.currentPage - 1)"
        >
          <i class="fas fa-chevron-left"></i>
        </button>

        <button
          v-for="p in visiblePages"
          :key="p"
          type="button"
          class="page-btn"
          :class="{ active: p === pagination.currentPage }"
          @click="goToPage(p)"
        >
          {{ p }}
        </button>

        <button
          type="button"
          class="page-btn"
          :disabled="pagination.currentPage >= pagination.totalPages"
          @click="goToPage(pagination.currentPage + 1)"
        >
          <i class="fas fa-chevron-right"></i>
        </button>
        <button
          type="button"
          class="page-btn"
          :disabled="pagination.currentPage >= pagination.totalPages"
          @click="goToPage(pagination.totalPages)"
        >
          Cuối
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MovieCard from '../components/MovieCard.vue';
import MovieCardSkeleton from '../components/MovieCardSkeleton.vue';
import {
  getMovieList,
  getMoviesByCategory,
  getMoviesByCountry,
  getMoviesByYear,
  searchMovies,
  TYPE_OPTIONS,
  YEAR_OPTIONS
} from '../api/kkphim';

const props = defineProps({
  categories: {
    type: Array,
    default: () => []
  },
  countries: {
    type: Array,
    default: () => []
  }
});

const route = useRoute();
const router = useRouter();

const typeOptions = TYPE_OPTIONS;
const years = YEAR_OPTIONS;

const items = ref([]);
const loading = ref(true);
const errorMsg = ref('');
const apiTitle = ref('');
const pagination = ref({
  currentPage: 1,
  totalItems: 0,
  totalItemsPerPage: 24,
  totalPages: 1
});

const filters = reactive({
  keyword: '',
  type: 'phim-bo',
  category: '',
  country: '',
  year: '',
  sort_lang: ''
});

const sortKey = ref('modified.time:desc');

const mode = computed(() => {
  if (route.path.startsWith('/tim-kiem')) return 'search';
  if (route.path.startsWith('/the-loai')) return 'category';
  if (route.path.startsWith('/quoc-gia')) return 'country';
  if (route.path.startsWith('/nam')) return 'year';
  if (route.path.startsWith('/filter')) return 'filter';
  return 'list';
});

const pageTitle = computed(() => {
  if (mode.value === 'search') {
    return filters.keyword ? `Tìm kiếm: "${filters.keyword}"` : 'Tìm kiếm phim';
  }
  if (mode.value === 'category') {
    const found = props.categories.find((c) => c.slug === route.params.slug);
    return found ? `Thể loại: ${found.name}` : apiTitle.value || 'Danh sách theo thể loại';
  }
  if (mode.value === 'country') {
    const found = props.countries.find((c) => c.slug === route.params.slug);
    return found ? `Quốc gia: ${found.name}` : apiTitle.value || 'Danh sách theo quốc gia';
  }
  if (mode.value === 'year') {
    return `Phim năm ${route.params.year}`;
  }
  if (mode.value === 'filter') {
    return 'Lọc phim nâng cao';
  }
  const foundType = typeOptions.find((t) => t.slug === (route.params.type || filters.type));
  return foundType ? foundType.label : apiTitle.value || 'Danh sách phim';
});

const visiblePages = computed(() => {
  const cur = pagination.value.currentPage;
  const total = pagination.value.totalPages;
  const start = Math.max(1, cur - 2);
  const end = Math.min(total, cur + 2);
  const pages = [];
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
});

function syncFromRoute() {
  const q = route.query;
  filters.keyword = q.q ? String(q.q) : '';
  filters.category = route.params.slug && mode.value === 'category' ? String(route.params.slug) : String(q.category || '');
  filters.country = route.params.slug && mode.value === 'country' ? String(route.params.slug) : String(q.country || '');
  filters.year = route.params.year && mode.value === 'year' ? String(route.params.year) : String(q.year || '');
  filters.sort_lang = String(q.sort_lang || '');
  filters.type = route.params.type ? String(route.params.type) : String(q.type || 'phim-bo');
  const sf = String(q.sort_field || 'modified.time');
  const st = String(q.sort_type || 'desc');
  sortKey.value = `${sf}:${st}`;
}

function buildQueryParams(page = 1) {
  const [sort_field, sort_type] = sortKey.value.split(':');
  const q = { page };
  if (filters.keyword) q.q = filters.keyword;
  if (filters.type) q.type = filters.type;
  if (filters.category) q.category = filters.category;
  if (filters.country) q.country = filters.country;
  if (filters.year) q.year = filters.year;
  if (filters.sort_lang) q.sort_lang = filters.sort_lang;
  if (sort_field) q.sort_field = sort_field;
  if (sort_type) q.sort_type = sort_type;
  return q;
}

function onTypeChange() {
  if (mode.value === 'list') {
    router.push({ path: `/danh-sach/${filters.type}`, query: { ...buildQueryParams(1), type: undefined } });
  } else {
    applyFilters(1);
  }
}

function applyFilters(page = 1) {
  const query = buildQueryParams(page);
  if (mode.value === 'search') {
    router.push({ path: '/tim-kiem', query });
  } else if (mode.value === 'category' && filters.category) {
    router.push({ path: `/the-loai/${filters.category}`, query: { ...query, category: undefined } });
  } else if (mode.value === 'country' && filters.country) {
    router.push({ path: `/quoc-gia/${filters.country}`, query: { ...query, country: undefined } });
  } else if (mode.value === 'year' && filters.year) {
    router.push({ path: `/nam/${filters.year}`, query: { ...query, year: undefined } });
  } else {
    router.push({ path: '/filter', query });
  }
}

function resetAllFilters() {
  filters.keyword = '';
  filters.type = 'phim-bo';
  filters.category = '';
  filters.country = '';
  filters.year = '';
  filters.sort_lang = '';
  sortKey.value = 'modified.time:desc';
  router.push({ path: '/danh-sach/phim-bo' });
}

function goToPage(page) {
  const query = { ...route.query, page };
  router.push({ path: route.path, query });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function fetchCatalog() {
  loading.value = true;
  errorMsg.value = '';
  const page = Math.max(1, Number(route.query.page || 1));
  const [sort_field, sort_type] = sortKey.value.split(':');
  const commonParams = {
    page,
    limit: 24,
    sort_field,
    sort_type,
    sort_lang: filters.sort_lang,
    category: filters.category,
    country: filters.country,
    year: filters.year
  };

  try {
    let res;
    if (mode.value === 'search') {
      res = await searchMovies(filters.keyword, commonParams);
    } else if (mode.value === 'category') {
      res = await getMoviesByCategory(route.params.slug, commonParams);
    } else if (mode.value === 'country') {
      res = await getMoviesByCountry(route.params.slug, commonParams);
    } else if (mode.value === 'year') {
      res = await getMoviesByYear(route.params.year, commonParams);
    } else {
      res = await getMovieList(filters.type || 'phim-bo', commonParams);
    }

    items.value = res.items;
    pagination.value = res.pagination;
    apiTitle.value = res.titlePage || '';
  } catch (err) {
    errorMsg.value = err.message || 'Không thể tải danh sách phim.';
  } finally {
    loading.value = false;
  }
}

watch(
  () => route.fullPath,
  () => {
    syncFromRoute();
    fetchCatalog();
  },
  { immediate: true }
);
</script>
