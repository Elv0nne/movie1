<template>
  <div class="profile-page">
    <div class="profile-container">
      <!-- PROFILE HEADER -->
      <div class="profile-header-card">
        <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap">
          <div style="position: relative; display: inline-block">
            <div
              style="
                width: 74px;
                height: 74px;
                border-radius: 50%;
                border: 3px solid rgba(0, 212, 255, 0.45);
                background: linear-gradient(135deg, #6366f1, #00d4ff);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.9rem;
                color: #fff;
                overflow: hidden;
              "
            >
              <img
                v-if="isImageAvatar(currentUser?.avatar)"
                :src="currentUser.avatar"
                :alt="currentUser?.name"
                style="width: 100%; height: 100%; object-fit: cover"
              />
              <i v-else :class="currentUser?.avatar || 'fas fa-user-astronaut'"></i>
            </div>
            <button
              v-if="isAuthenticated"
              type="button"
              title="Đổi Avatar"
              style="
                position: absolute;
                bottom: 0;
                right: 0;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                border: 2px solid #fff;
                background: #1976d2;
                color: #fff;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
              "
              @click="openAvatarModal"
            >
              <span class="material-icons" style="font-size: 15px">edit</span>
            </button>
          </div>

          <div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
              <h1 style="margin: 0; font-size: 1.4rem; font-weight: 800; color: #fff">
                {{ isAuthenticated ? currentUser.name : 'Khách (Chưa đăng nhập)' }}
              </h1>
              <span
                v-if="isAuthenticated"
                class="detail-chip cyan"
                style="font-size: 0.72rem; padding: 2px 8px"
              >
                Thành viên
              </span>
            </div>
            <p v-if="isAuthenticated" style="margin: 3px 0 0; font-size: 0.84rem; color: #94a3b8">
              {{ currentUser.email }} • Tham gia {{ formatDate(currentUser.createdAt) }}
            </p>
            <p style="margin: 5px 0 0; font-size: 0.88rem; color: rgba(255, 255, 255, 0.78)">
              {{
                isAuthenticated
                  ? currentUser.bio || 'Thành viên yêu thích phim tại Movie47'
                  : 'Đăng nhập hoặc đăng ký để lưu riêng tủ phim, trạng thái xem và lịch sử của bạn.'
              }}
            </p>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap">
          <template v-if="isAuthenticated">
            <button type="button" class="btn-outline-action" @click="openEditProfile">
              <span class="material-icons" style="font-size: 18px">manage_accounts</span>
              <span>Sửa hồ sơ</span>
            </button>
            <button type="button" class="btn-outline-action" @click="openPasswordModal">
              <span class="material-icons" style="font-size: 18px">lock</span>
              <span>Đổi mật khẩu</span>
            </button>
            <button
              type="button"
              class="btn-outline-action"
              style="border-color: rgba(239, 68, 68, 0.45); color: #fca5a5"
              @click="handleLogout"
            >
              <span class="material-icons" style="font-size: 18px">logout</span>
              <span>Đăng xuất</span>
            </button>
          </template>
          <template v-else>
            <router-link to="/auth/login" class="btn-primary-watch">
              <span class="material-icons" style="font-size: 18px">login</span>
              <span>Đăng nhập</span>
            </router-link>
            <router-link to="/auth/register" class="btn-outline-action">
              <span class="material-icons" style="font-size: 18px">person_add</span>
              <span>Đăng ký</span>
            </router-link>
          </template>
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
          <div class="stat-label">Lịch sử đã xem</div>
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

      <!-- TABS + SEARCH/SORT -->
      <div class="status-nav-card">
        <div class="episode-tabs" style="overflow-x: auto">
          <button
            type="button"
            class="episode-tab-btn"
            :class="{ active: activeTab === 'favorites' }"
            @click="activeTab = 'favorites'"
          >
            <i class="fas fa-heart" style="margin-right: 5px"></i>
            Yêu thích ({{ favorites.length }})
          </button>
          <button
            type="button"
            class="episode-tab-btn"
            :class="{ active: activeTab === 'history' }"
            @click="activeTab = 'history'"
          >
            <i class="fas fa-history" style="margin-right: 5px"></i>
            Lịch sử ({{ history.length }})
          </button>
          <button
            v-for="st in watchStatuses"
            :key="st.key"
            type="button"
            class="episode-tab-btn"
            :class="{ active: activeTab === st.key }"
            @click="activeTab = st.key"
          >
            {{ st.label }} ({{ getMoviesByStatus(st.key).length }})
          </button>
        </div>

        <div style="display: flex; gap: 8px; align-items: center; padding: 6px 0; flex-wrap: wrap">
          <input
            v-model="searchQuery"
            type="text"
            class="ep-search-input"
            placeholder="Tìm trong danh sách..."
          />
          <select v-model="sortBy" class="ep-search-input" aria-label="Sắp xếp">
            <option value="recent">Mới cập nhật</option>
            <option value="title">Tên (A-Z)</option>
            <option value="year">Năm mới nhất</option>
          </select>
          <button
            v-if="activeTab === 'history' && history.length > 0"
            type="button"
            class="control-pill-btn"
            style="border-color: rgba(239, 68, 68, 0.45); color: #fca5a5"
            @click="confirmClearHistory"
          >
            Xóa lịch sử
          </button>
          <button
            v-if="activeTab === 'favorites' && favorites.length > 0"
            type="button"
            class="control-pill-btn"
            style="border-color: rgba(239, 68, 68, 0.45); color: #fca5a5"
            @click="confirmClearFavorites"
          >
            Xóa tủ phim
          </button>
        </div>
      </div>

      <!-- LIST CONTENT -->
      <div v-if="displayedList.length === 0" class="empty-state-box">
        <span class="material-icons" style="font-size: 56px; opacity: 0.35">movie</span>
        <h3 style="margin: 0; color: #fff">Chưa có phim nào trong mục này</h3>
        <span>Khám phá phim và thêm vào yêu thích hoặc chọn trạng thái xem để quản lý tại đây.</span>
        <router-link to="/" class="gradient-action-btn">Khám phá phim ngay</router-link>
      </div>

      <div v-else class="catalog-posts-container">
        <div v-for="item in displayedList" :key="item.slug" class="profile-anime-card">
          <button
            type="button"
            class="profile-delete-btn"
            title="Xóa khỏi danh sách"
            @click="removeCurrentItem(item.slug)"
          >
            <span class="material-icons" style="font-size: 16px">close</span>
          </button>

          <router-link
            :to="activeTab === 'history' ? `/xem/${item.slug}/${item.episodeSlug}` : `/phim/${item.slug}`"
          >
            <div class="anime-poster-wrapper">
              <img
                :src="item.poster_url"
                :alt="item.name"
                class="anime-poster"
                loading="lazy"
                @error="onPosterError"
              />
              <div class="anime-badges">
                <span v-if="activeTab === 'history' && item.episodeName" class="anime-badge episode-badge">
                  <i class="fas fa-play"></i> {{ item.episodeName }}
                </span>
                <span v-else-if="item.episode_current" class="anime-badge episode-badge">
                  {{ item.episode_current }}
                </span>
              </div>
            </div>
          </router-link>

          <div class="anime-details">
            <router-link
              :to="activeTab === 'history' ? `/xem/${item.slug}/${item.episodeSlug}` : `/phim/${item.slug}`"
            >
              <h3 class="anime-title">{{ item.name }}</h3>
            </router-link>
            <div class="anime-meta">
              <template v-if="activeTab === 'history'">
                <span style="color: #00d4ff; font-weight: 600">
                  {{ formatProgress(item.currentTime, item.duration) }}
                </span>
                <span class="anime-year-right">{{ formatRelative(item.watchedAt) }}</span>
              </template>
              <template v-else>
                <span class="anime-type">{{ item.typeLabel || 'Phim' }}</span>
                <span v-if="item.year" class="anime-year-right">{{ item.year }}</span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- AVATAR MODAL -->
    <div v-if="showAvatarModal" class="modal-backdrop" @click.self="showAvatarModal = false">
      <div class="modal-card" style="max-width: 480px">
        <div class="modal-header">
          <strong>Chọn / Tải lên Avatar</strong>
          <button type="button" class="control-pill-btn" @click="showAvatarModal = false">
            <span class="material-icons">close</span>
          </button>
        </div>
        <div class="modal-body">
          <!-- Preview + Upload -->
          <div
            style="
              display: flex;
              align-items: center;
              gap: 16px;
              margin-bottom: 16px;
              padding: 12px;
              border-radius: 12px;
              background: rgba(255, 255, 255, 0.04);
              border: 1px solid rgba(255, 255, 255, 0.1);
            "
          >
            <div
              style="
                width: 64px;
                height: 64px;
                border-radius: 50%;
                border: 2px solid #00d4ff;
                background: linear-gradient(135deg, #6366f1, #00d4ff);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.6rem;
                color: #fff;
                overflow: hidden;
                flex-shrink: 0;
              "
            >
              <img
                v-if="isImageAvatar(selectedAvatar)"
                :src="selectedAvatar"
                alt="Avatar preview"
                style="width: 100%; height: 100%; object-fit: cover"
              />
              <i v-else :class="selectedAvatar || 'fas fa-user-astronaut'"></i>
            </div>

            <div style="flex: 1">
              <label
                class="btn-outline-action"
                style="height: 38px; font-size: 0.85rem; cursor: pointer; display: inline-flex"
              >
                <span class="material-icons" style="font-size: 18px">upload</span>
                <span>Tải ảnh từ máy (tối đa 2MB)</span>
                <input
                  type="file"
                  accept="image/*"
                  style="display: none"
                  @change="onAvatarFileChange"
                />
              </label>
              <div style="font-size: 0.75rem; color: #94a3b8; margin-top: 6px">
                Hỗ trợ PNG, JPG, WEBP, GIF (tối đa 2MB)
              </div>
            </div>
          </div>

          <div
            v-if="avatarError"
            style="color: #fca5a5; font-size: 0.84rem; margin-bottom: 12px"
          >
            {{ avatarError }}
          </div>

          <div class="filter-label" style="margin-bottom: 8px">Hoặc chọn biểu tượng có sẵn</div>
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px">
            <button
              v-for="av in avatarPresets"
              :key="av"
              type="button"
              style="
                height: 66px;
                border-radius: 12px;
                border: 2px solid rgba(255, 255, 255, 0.14);
                background: #252539;
                color: #fff;
                font-size: 1.7rem;
                cursor: pointer;
              "
              :style="
                selectedAvatar === av
                  ? { borderColor: '#00d4ff', background: 'rgba(0, 212, 255, 0.2)' }
                  : {}
              "
              @click="selectedAvatar = av; avatarError = ''"
            >
              <i :class="av"></i>
            </button>
          </div>
          <div style="margin-top: 16px; display: flex; justify-content: flex-end; gap: 10px">
            <button type="button" class="btn-outline-action" @click="showAvatarModal = false">Hủy</button>
            <button type="button" class="btn-primary-watch" @click="saveAvatar">Lưu Avatar</button>
          </div>
        </div>
      </div>
    </div>

    <!-- EDIT PROFILE MODAL -->
    <div v-if="showEditModal" class="modal-backdrop" @click.self="showEditModal = false">
      <div class="modal-card" style="max-width: 460px">
        <div class="modal-header">
          <strong>Chỉnh sửa hồ sơ</strong>
          <button type="button" class="control-pill-btn" @click="showEditModal = false">
            <span class="material-icons">close</span>
          </button>
        </div>
        <form class="modal-body" style="display: flex; flex-direction: column; gap: 14px" @submit.prevent="saveProfile">
          <div v-if="modalError" style="color: #fca5a5; font-size: 0.85rem">{{ modalError }}</div>
          <div>
            <label class="filter-label">Tên hiển thị</label>
            <input v-model="editForm.name" type="text" class="filter-select" required />
          </div>
          <div>
            <label class="filter-label">Tiểu sử</label>
            <input v-model="editForm.bio" type="text" class="filter-select" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 10px">
            <button type="button" class="btn-outline-action" @click="showEditModal = false">Hủy</button>
            <button type="submit" class="btn-primary-watch">Cập nhật</button>
          </div>
        </form>
      </div>
    </div>

    <!-- CHANGE PASSWORD MODAL -->
    <div v-if="showPasswordModal" class="modal-backdrop" @click.self="showPasswordModal = false">
      <div class="modal-card" style="max-width: 460px">
        <div class="modal-header">
          <strong>Đổi mật khẩu</strong>
          <button type="button" class="control-pill-btn" @click="showPasswordModal = false">
            <span class="material-icons">close</span>
          </button>
        </div>
        <form class="modal-body" style="display: flex; flex-direction: column; gap: 14px" @submit.prevent="savePassword">
          <div v-if="modalError" style="color: #fca5a5; font-size: 0.85rem">{{ modalError }}</div>
          <div>
            <label class="filter-label">Mật khẩu mới (tối thiểu 6 ký tự)</label>
            <input v-model="pwForm.next" type="password" class="filter-select" required />
          </div>
          <div>
            <label class="filter-label">Xác nhận mật khẩu mới</label>
            <input v-model="pwForm.confirm" type="password" class="filter-select" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 10px">
            <button type="button" class="btn-outline-action" @click="showPasswordModal = false">Hủy</button>
            <button type="submit" class="btn-primary-watch">Đổi mật khẩu</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { FALLBACK_POSTER } from '../api/kkphim';
import { useLibraryStore, WATCH_STATUSES, AVATAR_PRESETS } from '../utils/storage';

const route = useRoute();
const router = useRouter();
const {
  currentUser,
  isAuthenticated,
  favorites,
  history,
  statusList,
  totalWatchedEpisodes,
  logout,
  updateProfile,
  changePassword,
  removeFavorite,
  removeHistoryItem,
  removeStatusItem,
  getMoviesByStatus,
  clearHistory,
  clearFavorites
} = useLibraryStore();

const watchStatuses = WATCH_STATUSES;
const avatarPresets = AVATAR_PRESETS;

const activeTab = ref(route.query.tab === 'history' ? 'history' : 'favorites');
const searchQuery = ref('');
const sortBy = ref('recent');

const showAvatarModal = ref(false);
const showEditModal = ref(false);
const showPasswordModal = ref(false);
const selectedAvatar = ref('');
const avatarError = ref('');
const modalError = ref('');

const editForm = reactive({ name: '', bio: '' });
const pwForm = reactive({ current: '', next: '', confirm: '' });

watch(
  () => route.query.tab,
  (tab) => {
    if (tab && (tab === 'history' || tab === 'favorites' || watchStatuses.some((s) => s.key === tab))) {
      activeTab.value = tab;
    }
  }
);

const displayedList = computed(() => {
  let list = [];
  if (activeTab.value === 'favorites') list = [...favorites.value];
  else if (activeTab.value === 'history') list = [...history.value];
  else list = [...getMoviesByStatus(activeTab.value)];

  const q = searchQuery.value.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.origin_name || '').toLowerCase().includes(q)
    );
  }

  if (sortBy.value === 'title') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  } else if (sortBy.value === 'year') {
    list.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  }
  return list;
});

const topGenre = computed(() => {
  const counts = {};
  for (const m of [...favorites.value, ...history.value, ...statusList.value]) {
    for (const c of m.category || []) {
      counts[c.name] = (counts[c.name] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : 'Đa dạng';
});

function removeCurrentItem(slug) {
  if (activeTab.value === 'favorites') removeFavorite(slug);
  else if (activeTab.value === 'history') removeHistoryItem(slug);
  else removeStatusItem(slug);
}

function isImageAvatar(av) {
  return Boolean(av && (av.startsWith('data:image/') || av.startsWith('http')));
}

function openAvatarModal() {
  avatarError.value = '';
  selectedAvatar.value = currentUser.value?.avatar || avatarPresets[0];
  showAvatarModal.value = true;
}

function onAvatarFileChange(e) {
  avatarError.value = '';
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    avatarError.value = 'Vui lòng chọn tệp hình ảnh hợp lệ.';
    return;
  }
  const MAX_BYTES = 2 * 1024 * 1024;
  if (file.size > MAX_BYTES) {
    avatarError.value = 'Ảnh vượt quá giới hạn 2MB. Vui lòng chọn ảnh nhỏ hơn.';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const rawDataUrl = String(reader.result || '');
    if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
      selectedAvatar.value = rawDataUrl;
      return;
    }
    const img = new Image();
    img.onload = () => {
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      selectedAvatar.value = canvas.toDataURL('image/webp', 0.86);
    };
    img.onerror = () => {
      selectedAvatar.value = rawDataUrl;
    };
    img.src = rawDataUrl;
  };
  reader.readAsDataURL(file);
}

async function saveAvatar() {
  avatarError.value = '';
  try {
    await updateProfile({ name: currentUser.value.name, bio: currentUser.value.bio, avatar: selectedAvatar.value });
    showAvatarModal.value = false;
  } catch (err) {
    avatarError.value = err.message;
  }
}

function openEditProfile() {
  modalError.value = '';
  editForm.name = currentUser.value?.name || '';
  editForm.bio = currentUser.value?.bio || '';
  showEditModal.value = true;
}

async function saveProfile() {
  modalError.value = '';
  try {
    await updateProfile({ name: editForm.name, bio: editForm.bio });
    showEditModal.value = false;
  } catch (err) {
    modalError.value = err.message;
  }
}

function openPasswordModal() {
  modalError.value = '';
  pwForm.current = '';
  pwForm.next = '';
  pwForm.confirm = '';
  showPasswordModal.value = true;
}

async function savePassword() {
  modalError.value = '';
  if (pwForm.next !== pwForm.confirm) {
    modalError.value = 'Mật khẩu xác nhận không khớp.';
    return;
  }
  try {
    await changePassword({ newPassword: pwForm.next });
    showPasswordModal.value = false;
  } catch (err) {
    modalError.value = err.message;
  }
}

async function handleLogout() {
  await logout();
  router.push('/');
}

function formatDate(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('vi-VN');
}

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
