<template>
  <div
    style="
      min-height: calc(100vh - 68px);
      background: radial-gradient(circle at top left, rgba(99, 102, 241, 0.16), transparent 45%),
        radial-gradient(circle at bottom right, rgba(0, 212, 255, 0.12), transparent 45%),
        #121218;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 16px;
    "
  >
    <div
      class="modal-card"
      style="max-width: 460px; width: 100%; background: #181824; border: 1px solid rgba(139, 92, 246, 0.28)"
    >
      <div class="modal-header" style="padding: 20px 24px">
        <div style="display: flex; align-items: center; gap: 10px">
          <i class="fas fa-play-circle" style="font-size: 1.7rem; color: #fff"></i>
          <div>
            <div style="font-size: 1.2rem; font-weight: 800">Koha<span style="color: #ef4444">Vie</span> Tài khoản</div>
            <div style="font-size: 0.8rem; opacity: 0.88">
              Lưu tủ phim yêu thích & đồng bộ lịch sử xem
            </div>
          </div>
        </div>
      </div>

      <!-- TABS -->
      <div
        style="
          display: grid;
          grid-template-columns: 1fr 1fr;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.03);
        "
      >
        <button
          type="button"
          class="episode-tab-btn"
          :class="{ active: activeTab === 'login' }"
          style="width: 100%"
          @click="switchTab('login')"
        >
          Đăng nhập
        </button>
        <button
          type="button"
          class="episode-tab-btn"
          :class="{ active: activeTab === 'register' }"
          style="width: 100%"
          @click="switchTab('register')"
        >
          Đăng ký
        </button>
      </div>

      <div class="modal-body" style="padding: 24px">
        <!-- INFO / SUCCESS BANNER -->
        <div
          v-if="infoMsg"
          style="
            background: rgba(34, 197, 94, 0.14);
            border: 1px solid rgba(34, 197, 94, 0.45);
            color: #86efac;
            border-radius: 8px;
            padding: 10px 12px;
            font-size: 0.86rem;
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            gap: 8px;
          "
        >
          <span class="material-icons" style="font-size: 18px">check_circle</span>
          <span>{{ infoMsg }}</span>
        </div>

        <!-- ERROR BANNER -->
        <div
          v-if="errorMsg"
          style="
            background: rgba(239, 68, 68, 0.14);
            border: 1px solid rgba(239, 68, 68, 0.45);
            color: #fca5a5;
            border-radius: 8px;
            padding: 10px 12px;
            font-size: 0.86rem;
            margin-bottom: 16px;
            display: flex;
            align-items: center;
            gap: 8px;
          "
        >
          <span class="material-icons" style="font-size: 18px">error_outline</span>
          <span>{{ errorMsg }}</span>
        </div>

        <!-- LOGIN FORM -->
        <form v-if="activeTab === 'login'" style="display: flex; flex-direction: column; gap: 14px" @submit.prevent="handleLogin">
          <div>
            <label class="filter-label">Email</label>
            <input
              v-model="loginForm.email"
              type="email"
              class="filter-select"
              placeholder="you@example.com"
              autocomplete="email"
              required
            />
          </div>

          <div>
            <label class="filter-label">Mật khẩu</label>
            <div style="position: relative">
              <input
                v-model="loginForm.password"
                :type="showPassword ? 'text' : 'password'"
                class="filter-select"
                style="padding-right: 40px"
                placeholder="Nhập mật khẩu"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                style="
                  position: absolute;
                  right: 10px;
                  top: 50%;
                  transform: translateY(-50%);
                  background: transparent;
                  border: none;
                  color: #94a3b8;
                  cursor: pointer;
                "
                @click="showPassword = !showPassword"
              >
                <span class="material-icons" style="font-size: 19px">
                  {{ showPassword ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <button type="submit" class="btn-primary-watch" :disabled="submitting" style="justify-content: center; margin-top: 4px">
            <i class="fas fa-sign-in-alt"></i>
            <span>{{ submitting ? 'Đang đăng nhập...' : 'Đăng nhập' }}</span>
          </button>
        </form>

        <!-- REGISTER FORM -->
        <form v-else style="display: flex; flex-direction: column; gap: 14px" @submit.prevent="handleRegister">
          <div>
            <label class="filter-label">Tên hiển thị</label>
            <input
              v-model="regForm.name"
              type="text"
              class="filter-select"
              placeholder="Ví dụ: Elvonne, Koha, ..."
              autocomplete="name"
              required
            />
          </div>

          <div>
            <label class="filter-label">Email</label>
            <input
              v-model="regForm.email"
              type="email"
              class="filter-select"
              placeholder="you@example.com"
              autocomplete="email"
              required
            />
          </div>

          <div>
            <label class="filter-label">Mật khẩu (tối thiểu 6 ký tự)</label>
            <div style="position: relative">
              <input
                v-model="regForm.password"
                :type="showPassword ? 'text' : 'password'"
                class="filter-select"
                style="padding-right: 40px"
                placeholder="Nhập mật khẩu"
                autocomplete="new-password"
                required
              />
              <button
                type="button"
                style="
                  position: absolute;
                  right: 10px;
                  top: 50%;
                  transform: translateY(-50%);
                  background: transparent;
                  border: none;
                  color: #94a3b8;
                  cursor: pointer;
                "
                @click="showPassword = !showPassword"
              >
                <span class="material-icons" style="font-size: 19px">
                  {{ showPassword ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label class="filter-label">Xác nhận mật khẩu</label>
            <input
              v-model="regForm.confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              class="filter-select"
              placeholder="Nhập lại mật khẩu"
              autocomplete="new-password"
              required
            />
          </div>

          <button type="submit" class="btn-primary-watch" :disabled="submitting" style="justify-content: center; margin-top: 4px">
            <i class="fas fa-user-plus"></i>
            <span>{{ submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản' }}</span>
          </button>
        </form>

        <div
          style="
            margin-top: 18px;
            padding-top: 14px;
            border-top: 1px solid rgba(255, 255, 255, 0.08);
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.84rem;
            color: #94a3b8;
          "
        >
          <span>{{ activeTab === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?' }}</span>
          <button
            type="button"
            style="
              background: transparent;
              border: none;
              color: #00d4ff;
              font-weight: 600;
              cursor: pointer;
            "
            @click="switchTab(activeTab === 'login' ? 'register' : 'login')"
          >
            {{ activeTab === 'login' ? 'Đăng ký ngay' : 'Đăng nhập' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useLibraryStore } from '../utils/storage';

const route = useRoute();
const router = useRouter();
const { login, register } = useLibraryStore();

const activeTab = ref(route.path.includes('register') ? 'register' : 'login');
const showPassword = ref(false);
const submitting = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');

const loginForm = reactive({
  email: '',
  password: ''
});

const regForm = reactive({
  name: '',
  email: '',
  password: '',
  confirmPassword: ''
});

watch(
  () => route.path,
  (p) => {
    activeTab.value = p.includes('register') ? 'register' : 'login';
    errorMsg.value = '';
  }
);

function switchTab(tab) {
  activeTab.value = tab;
  errorMsg.value = '';
  infoMsg.value = '';
  router.replace(tab === 'register' ? '/auth/register' : '/auth/login');
}

function redirectAfterAuth() {
  const redir = route.query.redirect;
  if (redir && typeof redir === 'string') {
    router.replace(redir);
  } else {
    router.replace('/profile');
  }
}

async function handleLogin() {
  errorMsg.value = '';
  infoMsg.value = '';
  submitting.value = true;
  try {
    await login({ email: loginForm.email, password: loginForm.password });
    redirectAfterAuth();
  } catch (err) {
    errorMsg.value = err.message || 'Đăng nhập thất bại.';
  } finally {
    submitting.value = false;
  }
}

async function handleRegister() {
  errorMsg.value = '';
  infoMsg.value = '';
  if (regForm.password !== regForm.confirmPassword) {
    errorMsg.value = 'Mật khẩu xác nhận không khớp.';
    return;
  }
  submitting.value = true;
  try {
    const res = await register({
      name: regForm.name,
      email: regForm.email,
      password: regForm.password
    });
    if (res?.needsEmailConfirm) {
      infoMsg.value = 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản trước khi đăng nhập.';
      activeTab.value = 'login';
    } else {
      redirectAfterAuth();
    }
  } catch (err) {
    errorMsg.value = err.message || 'Đăng ký thất bại.';
  } finally {
    submitting.value = false;
  }
}
</script>
