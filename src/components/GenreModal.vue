<template>
  <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Chọn thể loại phim">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px">
          <i class="fas fa-tags" style="font-size: 1.4rem"></i>
          <div>
            <div style="font-size: 1.2rem; font-weight: 700">Thể loại phim</div>
            <div style="font-size: 0.82rem; opacity: 0.85">
              Chọn thể loại để khám phá kho phim khổng lồ
            </div>
          </div>
        </div>
        <button
          type="button"
          class="control-pill-btn"
          style="border-radius: 50%; width: 36px; height: 36px; justify-content: center; padding: 0; flex-shrink: 0"
          @click="$emit('close')"
        >
          <span class="material-icons">close</span>
        </button>
      </div>

      <div class="modal-body">
        <div style="margin-bottom: 16px">
          <input
            v-model="search"
            type="text"
            class="filter-select"
            placeholder="Tìm nhanh thể loại..."
          />
        </div>

        <div v-if="filtered.length === 0" class="empty-state-box" style="padding: 30px">
          <span>Không tìm thấy thể loại phù hợp.</span>
        </div>

        <div v-else class="genre-modal-grid">
          <button
            v-for="cat in filtered"
            :key="cat.slug"
            type="button"
            class="genre-modal-card"
            @click="selectCategory(cat.slug)"
          >
            <div style="margin-bottom: 4px; color: #a78bfa">
              <i class="fas fa-film"></i>
            </div>
            <div>{{ cat.name }}</div>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  categories: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close']);
const router = useRouter();
const search = ref('');

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return props.categories;
  return props.categories.filter((c) => c.name.toLowerCase().includes(q));
});

function selectCategory(slug) {
  emit('close');
  router.push(`/the-loai/${slug}`);
}
</script>
