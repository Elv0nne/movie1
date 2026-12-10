import { createRouter, createWebHashHistory } from 'vue-router';
import HomePage from '../views/HomePage.vue';
import MovieDetailPage from '../views/MovieDetailPage.vue';
import WatchPage from '../views/WatchPage.vue';
import CatalogPage from '../views/CatalogPage.vue';
import ProfilePage from '../views/ProfilePage.vue';
import AuthPage from '../views/AuthPage.vue';

const routes = [
  { path: '/', name: 'home', component: HomePage },
  { path: '/phim/:slug', name: 'detail', component: MovieDetailPage },
  { path: '/xem/:slug/:epSlug?', name: 'watch', component: WatchPage },
  { path: '/danh-sach/:type', name: 'list', component: CatalogPage },
  { path: '/the-loai/:slug', name: 'category', component: CatalogPage },
  { path: '/quoc-gia/:slug', name: 'country', component: CatalogPage },
  { path: '/nam/:year', name: 'year', component: CatalogPage },
  { path: '/tim-kiem', name: 'search', component: CatalogPage },
  { path: '/filter', name: 'filter', component: CatalogPage },
  { path: '/profile', name: 'profile', component: ProfilePage },
  { path: '/auth/login', name: 'login', component: AuthPage },
  { path: '/auth/register', name: 'register', component: AuthPage },
  { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  }
});

export default router;
