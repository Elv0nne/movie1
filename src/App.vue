<template>
  <div class="page-shell">
    <AppHeader
      :drawer-open="drawerOpen"
      @toggle-drawer="drawerOpen = !drawerOpen"
      @open-genres="genreModalOpen = true"
      @open-filter="filterModalOpen = true"
    />

    <AppDrawer
      :open="drawerOpen"
      :countries="countries"
      @close="drawerOpen = false"
      @open-genres="genreModalOpen = true"
      @open-filter="filterModalOpen = true"
    />

    <main class="page-main">
      <router-view :categories="categories" :countries="countries" />
    </main>

    <AppFooter />

    <GenreModal
      :open="genreModalOpen"
      :categories="categories"
      @close="genreModalOpen = false"
    />

    <FilterModal
      :open="filterModalOpen"
      :categories="categories"
      :countries="countries"
      @close="filterModalOpen = false"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppHeader from './components/AppHeader.vue';
import AppDrawer from './components/AppDrawer.vue';
import AppFooter from './components/AppFooter.vue';
import GenreModal from './components/GenreModal.vue';
import FilterModal from './components/FilterModal.vue';
import { getCategories, getCountries } from './api/kkphim';
import { initAuth } from './utils/storage';

const drawerOpen = ref(false);
const genreModalOpen = ref(false);
const filterModalOpen = ref(false);
const categories = ref([]);
const countries = ref([]);

onMounted(async () => {
  initAuth();
  const [catsRes, ctryRes] = await Promise.allSettled([getCategories(), getCountries()]);
  if (catsRes.status === 'fulfilled' && Array.isArray(catsRes.value)) {
    categories.value = catsRes.value;
  }
  if (ctryRes.status === 'fulfilled' && Array.isArray(ctryRes.value)) {
    countries.value = ctryRes.value;
  }
});
</script>
