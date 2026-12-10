<template>
  <router-link :to="`/phim/${movie.slug}`" class="anime-post-item" :title="movie.name">
    <div class="anime-card">
      <div class="anime-poster-container">
        <div class="top-left-badges-container">
          <span v-if="movie.quality" class="status-badge">{{ movie.quality }}</span>
          <span v-if="movie.chieurap" class="source-badge">Chiếu rạp</span>
        </div>

        <div class="top-right-badges">
          <span v-if="movie.rating > 0" class="age-rating-badge">
            <i class="fas fa-star"></i> {{ movie.rating }}
          </span>
        </div>

        <div class="anime-badges">
          <span v-if="movie.episode_current" class="anime-badge episode-badge">
            <i class="fas fa-play-circle"></i>
            {{ movie.episode_current }}
          </span>
          <span v-if="movie.lang" class="anime-badge lang-badge">
            {{ movie.lang }}
          </span>
        </div>

        <div class="anime-poster-wrapper">
          <img
            :src="imgSrc"
            :alt="movie.name"
            class="anime-poster"
            loading="lazy"
            @error="onImgError"
          />
          <div class="play-overlay">
            <div class="play-button">
              <i class="fas fa-play" style="margin-left: 2px"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="anime-details">
        <h3 class="anime-title">{{ movie.name || 'Không có tiêu đề' }}</h3>
        <div class="anime-meta">
          <span class="anime-type">{{ movie.typeLabel || 'Phim' }}</span>
          <span v-if="movie.time" style="opacity: 0.4">•</span>
          <span v-if="movie.time" class="anime-duration">{{ movie.time }}</span>
          <span v-if="movie.year" class="anime-year-right">{{ movie.year }}</span>
        </div>
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { ref, watch } from 'vue';
import { FALLBACK_POSTER, normalizeImageUrl } from '../api/kkphim';

const props = defineProps({
  movie: {
    type: Object,
    required: true
  }
});

const imgSrc = ref(normalizeImageUrl(props.movie.poster_url || props.movie.thumb_url));

watch(
  () => props.movie.poster_url || props.movie.thumb_url,
  (val) => {
    imgSrc.value = normalizeImageUrl(val);
  }
);

function onImgError() {
  if (imgSrc.value !== FALLBACK_POSTER) {
    imgSrc.value = FALLBACK_POSTER;
  }
}
</script>
