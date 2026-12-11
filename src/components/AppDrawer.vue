<template>
  <div v-if="open" class="drawer-backdrop" @click="$emit('close')"></div>

  <aside class="site-drawer" :class="{ open }" aria-label="Menu điều hướng">
    <div class="drawer-header">
      <div style="display: flex; align-items: center; gap: 8px">
        <i class="fas fa-play-circle" style="color: #e53935; font-size: 22px"></i>
        <strong style="font-size: 1.05rem; color: #1f2937">Koha<span style="color: #e53935">Vie</span></strong>
      </div>
      <button type="button" class="close-btn" aria-label="Đóng menu" @click="$emit('close')">
        <i class="fas fa-times"></i>
      </button>
    </div>

    <div class="drawer-scroll">
      <button type="button" class="drawer-item" @click="go('/')">
        <i class="fas fa-home"></i>
        <span>Trang chủ</span>
      </button>

      <button type="button" class="drawer-item" @click="go('/profile')">
        <i class="fas fa-bookmark"></i>
        <span>Tủ phim & Lịch sử</span>
      </button>

      <button
        v-if="!isAuthenticated"
        type="button"
        class="drawer-item"
        @click="go('/auth/login')"
      >
        <i class="fas fa-sign-in-alt" style="color: #1976d2"></i>
        <span style="color: #1976d2; font-weight: 700">Đăng nhập / Đăng ký</span>
      </button>

      <button
        v-else
        type="button"
        class="drawer-item"
        @click="handleLogout"
      >
        <i class="fas fa-sign-out-alt" style="color: #ef4444"></i>
        <span>Đăng xuất ({{ currentUser?.name }})</span>
      </button>

      <button type="button" class="drawer-item" @click="openGenresModal">
        <i class="fas fa-tags"></i>
        <span>Thể loại</span>
      </button>

      <button type="button" class="drawer-item" @click="openFilterModal">
        <i class="fas fa-filter"></i>
        <span>Bộ lọc nâng cao</span>
      </button>

      <div class="drawer-divider"></div>

      <!-- Loại phim -->
      <button
        type="button"
        class="drawer-section-toggle"
        @click="openTypes = !openTypes"
      >
        <span class="drawer-section-left">
          <i class="fas fa-film"></i>
          <span>Danh mục phim</span>
        </span>
        <span class="material-icons" style="font-size: 18px">
          {{ openTypes ? 'expand_less' : 'expand_more' }}
        </span>
      </button>

      <div v-show="openTypes" class="type-submenu">
        <button
          v-for="t in typeOptions"
          :key="t.slug"
          type="button"
          class="type-item"
          @click="go(`/danh-sach/${t.slug}`)"
        >
          <i :class="t.icon" style="width: 18px; color: #6b7280"></i>
          <span>{{ t.label }}</span>
        </button>
      </div>

      <!-- Quốc gia -->
      <button
        type="button"
        class="drawer-section-toggle"
        @click="openCountries = !openCountries"
      >
        <span class="drawer-section-left">
          <i class="fas fa-globe-asia"></i>
          <span>Quốc gia</span>
        </span>
        <span class="material-icons" style="font-size: 18px">
          {{ openCountries ? 'expand_less' : 'expand_more' }}
        </span>
      </button>

      <div v-show="openCountries" class="type-submenu">
        <button
          v-for="c in countries.slice(0, 14)"
          :key="c.slug"
          type="button"
          class="type-item"
          @click="go(`/quoc-gia/${c.slug}`)"
        >
          <i class="fas fa-map-marker-alt" style="width: 18px; color: #6b7280"></i>
          <span>{{ c.name }}</span>
        </button>
      </div>

      <!-- Năm phát hành -->
      <button
        type="button"
        class="drawer-section-toggle"
        @click="openYears = !openYears"
      >
        <span class="drawer-section-left">
          <i class="fas fa-calendar-alt"></i>
          <span>Năm phát hành</span>
        </span>
        <span class="material-icons" style="font-size: 18px">
          {{ openYears ? 'expand_less' : 'expand_more' }}
        </span>
      </button>

      <div v-show="openYears" class="type-submenu">
        <button
          v-for="y in years.slice(0, 10)"
          :key="y"
          type="button"
          class="type-item"
          @click="go(`/nam/${y}`)"
        >
          <i
            :class="y % 2 === 0 ? 'fas fa-star' : 'fas fa-circle'"
            :style="{ width: '18px', color: y % 2 === 0 ? '#f59e0b' : '#3b82f6', fontSize: '12px' }"
          ></i>
          <span>Năm {{ y }}</span>
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { TYPE_OPTIONS, YEAR_OPTIONS } from '../api/kkphim';
import { useLibraryStore } from '../utils/storage';

defineProps({
  open: {
    type: Boolean,
    default: false
  },
  countries: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'open-genres', 'open-filter']);
const router = useRouter();
const { currentUser, isAuthenticated, logout } = useLibraryStore();

const openTypes = ref(true);
const openCountries = ref(false);
const openYears = ref(false);

const typeOptions = TYPE_OPTIONS;
const years = YEAR_OPTIONS;

function go(path) {
  emit('close');
  router.push(path);
}

function openGenresModal() {
  emit('close');
  emit('open-genres');
}

function openFilterModal() {
  emit('close');
  emit('open-filter');
}

function handleLogout() {
  logout();
  emit('close');
}
</script>
