<template>
  <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card" style="background: #1a1a2e" role="dialog" aria-modal="true">
      <div
        class="modal-header"
        style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
      >
        <div style="display: flex; align-items: center; gap: 10px">
          <span class="material-icons">tune</span>
          <strong style="font-size: 1.15rem">Bộ lọc phim nâng cao</strong>
        </div>
        <button
          type="button"
          class="control-pill-btn"
          style="border-radius: 50%; width: 36px; height: 36px; justify-content: center; padding: 0"
          @click="$emit('close')"
        >
          <span class="material-icons">close</span>
        </button>
      </div>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 18px">
        <div>
          <label class="filter-label">Loại phim</label>
          <div class="filter-btn-grid">
            <button
              v-for="t in typeOptions"
              :key="t.slug"
              type="button"
              class="filter-btn"
              :class="{ 'filter-btn-active': form.type === t.slug }"
              @click="form.type = t.slug"
            >
              {{ t.label }}
            </button>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px">
          <div>
            <label class="filter-label">Thể loại</label>
            <select v-model="form.category" class="filter-select">
              <option value="">Tất cả thể loại</option>
              <option v-for="c in categories" :key="c.slug" :value="c.slug">
                {{ c.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Quốc gia</label>
            <select v-model="form.country" class="filter-select">
              <option value="">Tất cả quốc gia</option>
              <option v-for="ct in countries" :key="ct.slug" :value="ct.slug">
                {{ ct.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Năm phát hành</label>
            <select v-model="form.year" class="filter-select">
              <option value="">Tất cả năm</option>
              <option v-for="y in years" :key="y" :value="String(y)">
                {{ y }}
              </option>
            </select>
          </div>

          <div>
            <label class="filter-label">Ngôn ngữ</label>
            <select v-model="form.sort_lang" class="filter-select">
              <option value="">Tất cả ngôn ngữ</option>
              <option value="vietsub">Vietsub</option>
              <option value="thuyet-minh">Thuyết Minh</option>
              <option value="long-tieng">Lồng Tiếng</option>
            </select>
          </div>
        </div>

        <div>
          <label class="filter-label">Sắp xếp theo</label>
          <div class="filter-btn-grid">
            <button
              type="button"
              class="filter-btn"
              :class="{ 'filter-btn-active': form.sort_field === 'modified.time' && form.sort_type === 'desc' }"
              @click="setSort('modified.time', 'desc')"
            >
              Mới cập nhật
            </button>
            <button
              type="button"
              class="filter-btn"
              :class="{ 'filter-btn-active': form.sort_field === 'year' && form.sort_type === 'desc' }"
              @click="setSort('year', 'desc')"
            >
              Năm mới nhất
            </button>
            <button
              type="button"
              class="filter-btn"
              :class="{ 'filter-btn-active': form.sort_field === 'year' && form.sort_type === 'asc' }"
              @click="setSort('year', 'asc')"
            >
              Năm cũ nhất
            </button>
            <button
              type="button"
              class="filter-btn"
              :class="{ 'filter-btn-active': form.sort_field === '_id' && form.sort_type === 'desc' }"
              @click="setSort('_id', 'desc')"
            >
              Mới đăng
            </button>
          </div>
        </div>
      </div>

      <div
        style="
          padding: 14px 20px;
          background: rgba(26, 26, 46, 0.96);
          border-top: 1px solid rgba(251, 191, 36, 0.25);
          display: flex;
          gap: 12px;
        "
      >
        <button
          type="button"
          class="btn-outline-action"
          style="flex: 1; justify-content: center"
          @click="resetForm"
        >
          <span class="material-icons" style="font-size: 18px">refresh</span> Đặt lại
        </button>
        <button
          type="button"
          class="filter-btn-active"
          style="flex: 2; border: none; border-radius: 8px; font-size: 0.95rem; cursor: pointer"
          @click="applyFilter"
        >
          Áp dụng bộ lọc
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { TYPE_OPTIONS, YEAR_OPTIONS } from '../api/kkphim';

defineProps({
  open: {
    type: Boolean,
    default: false
  },
  categories: {
    type: Array,
    default: () => []
  },
  countries: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close']);
const router = useRouter();

const typeOptions = TYPE_OPTIONS;
const years = YEAR_OPTIONS;

const form = reactive({
  type: 'phim-bo',
  category: '',
  country: '',
  year: '',
  sort_lang: '',
  sort_field: 'modified.time',
  sort_type: 'desc'
});

function setSort(field, type) {
  form.sort_field = field;
  form.sort_type = type;
}

function resetForm() {
  form.type = 'phim-bo';
  form.category = '';
  form.country = '';
  form.year = '';
  form.sort_lang = '';
  form.sort_field = 'modified.time';
  form.sort_type = 'desc';
}

function applyFilter() {
  const query = {};
  if (form.type) query.type = form.type;
  if (form.category) query.category = form.category;
  if (form.country) query.country = form.country;
  if (form.year) query.year = form.year;
  if (form.sort_lang) query.sort_lang = form.sort_lang;
  if (form.sort_field) query.sort_field = form.sort_field;
  if (form.sort_type) query.sort_type = form.sort_type;
  query.page = 1;

  emit('close');
  router.push({ path: '/filter', query });
}
</script>
