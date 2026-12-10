<template>
  <div class="video-container">
    <!-- EMBED FALLBACK PLAYER -->
    <template v-if="activeMode === 'embed' && embedUrl">
      <iframe
        :key="embedUrl"
        :src="embedUrl"
        allowfullscreen
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        referrerpolicy="no-referrer"
      ></iframe>
    </template>

    <!-- HLS M3U8 PLAYER -->
    <div
      v-else
      ref="playerRootRef"
      class="hls-player-root"
      :class="{ 'is-paused': !isPlaying, 'controls-visible': controlsVisible }"
      @mousemove="bumpControls"
      @touchstart="bumpControls"
    >
      <video
        ref="videoRef"
        playsinline
        preload="auto"
        @click="togglePlay"
        @dblclick="toggleFullscreen"
        @play="onPlay"
        @pause="onPause"
        @timeupdate="onTimeUpdate"
        @loadedmetadata="onLoadedMetadata"
        @waiting="isBuffering = true"
        @playing="isBuffering = false"
        @ended="$emit('ended')"
      ></video>

      <!-- Loading spinner -->
      <div
        v-if="isBuffering && !hlsError"
        style="
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          background: rgba(0, 0, 0, 0.25);
        "
      >
        <i class="fas fa-spinner fa-spin fa-3x" style="color: #ff5722"></i>
      </div>

      <!-- HLS Error Overlay with Embed Switch -->
      <div
        v-if="hlsError"
        style="
          position: absolute;
          inset: 0;
          background: rgba(12, 12, 16, 0.94);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 20px;
          text-align: center;
          gap: 12px;
          z-index: 20;
        "
      >
        <span class="material-icons" style="font-size: 46px; color: #f87171">error_outline</span>
        <div style="font-size: 1rem; font-weight: 700; color: #fff">{{ hlsError }}</div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center">
          <button type="button" class="btn-outline-action" @click="initHls">
            <span class="material-icons" style="font-size: 18px">refresh</span> Thử lại M3U8
          </button>
          <button
            v-if="embedUrl"
            type="button"
            class="btn-primary-watch"
            @click="$emit('switch-mode', 'embed')"
          >
            <span class="material-icons" style="font-size: 18px">picture_in_picture_alt</span>
            Chuyển sang Embed dự phòng
          </button>
        </div>
      </div>

      <!-- Custom Player Controls Overlay -->
      <div class="hls-controls-overlay">
        <div class="hls-controls-top">
          <div style="font-size: 0.85rem; font-weight: 600; color: rgba(255, 255, 255, 0.9)">
            {{ title }}
          </div>
          <div v-if="embedUrl" style="display: flex; gap: 6px">
            <button
              type="button"
              class="hls-ctrl-btn"
              style="background: rgba(0, 0, 0, 0.55); border: 1px solid rgba(255, 255, 255, 0.2)"
              @click.stop="$emit('switch-mode', 'embed')"
            >
              <span class="material-icons" style="font-size: 16px">swap_horiz</span>
              Dùng Embed
            </button>
          </div>
        </div>

        <button
          v-if="!isPlaying && !hlsError"
          type="button"
          class="hls-center-play"
          aria-label="Phát video"
          @click.stop="togglePlay"
        >
          <i class="fas fa-play" style="margin-left: 4px"></i>
        </button>

        <div class="hls-controls-bottom" @click.stop>
          <div class="hls-progress-wrap" @click="seekByClick">
            <div class="hls-progress-track">
              <div class="hls-progress-buffered" :style="{ width: bufferedPct + '%' }"></div>
              <div class="hls-progress-fill" :style="{ width: progressPct + '%' }"></div>
            </div>
          </div>

          <div class="hls-bar-row">
            <div class="hls-bar-group">
              <button type="button" class="hls-ctrl-btn" @click="togglePlay" title="Phát / Tạm dừng (Space)">
                <span class="material-icons">{{ isPlaying ? 'pause' : 'play_arrow' }}</span>
              </button>

              <button type="button" class="hls-ctrl-btn" @click="seekRelative(-10)" title="Lùi 10 giây">
                <span class="material-icons" style="font-size: 20px">replay_10</span>
              </button>

              <button type="button" class="hls-ctrl-btn" @click="seekRelative(10)" title="Tua tới 10 giây">
                <span class="material-icons" style="font-size: 20px">forward_10</span>
              </button>

              <button type="button" class="hls-ctrl-btn" @click="toggleMute" title="Tắt/Bật tiếng (M)">
                <span class="material-icons" style="font-size: 20px">
                  {{ isMuted || volume === 0 ? 'volume_off' : volume < 0.5 ? 'volume_down' : 'volume_up' }}
                </span>
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="isMuted ? 0 : volume"
                class="hls-volume-slider"
                aria-label="Âm lượng"
                @input="onVolumeChange"
              />

              <span class="hls-time-label">
                {{ formatTime(currentTime) }} / {{ formatTime(duration) }}
              </span>
            </div>

            <div class="hls-bar-group">
              <select
                v-if="levels.length > 0"
                v-model.number="selectedLevel"
                class="hls-select-mini"
                aria-label="Chất lượng video"
                @change="onLevelChange"
              >
                <option :value="-1">Tự động</option>
                <option v-for="lvl in levels" :key="lvl.index" :value="lvl.index">
                  {{ lvl.label }}
                </option>
              </select>

              <select
                v-model.number="playbackRate"
                class="hls-select-mini"
                aria-label="Tốc độ phát"
                @change="onRateChange"
              >
                <option :value="0.5">0.5x</option>
                <option :value="0.75">0.75x</option>
                <option :value="1">1.0x</option>
                <option :value="1.25">1.25x</option>
                <option :value="1.5">1.5x</option>
                <option :value="2">2.0x</option>
              </select>

              <button type="button" class="hls-ctrl-btn" @click="togglePip" title="Hình trong hình">
                <span class="material-icons" style="font-size: 19px">picture_in_picture_alt</span>
              </button>

              <button type="button" class="hls-ctrl-btn" @click="toggleFullscreen" title="Toàn màn hình (F)">
                <span class="material-icons" style="font-size: 21px">
                  {{ isFullscreen ? 'fullscreen_exit' : 'fullscreen' }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Hls from 'hls.js';

const props = defineProps({
  m3u8Url: {
    type: String,
    default: ''
  },
  embedUrl: {
    type: String,
    default: ''
  },
  mode: {
    type: String,
    default: 'hls'
  },
  title: {
    type: String,
    default: ''
  },
  resumeTime: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['progress', 'ended', 'switch-mode']);

const videoRef = ref(null);
const playerRootRef = ref(null);

const isPlaying = ref(false);
const isBuffering = ref(false);
const hlsError = ref('');
const currentTime = ref(0);
const duration = ref(0);
const bufferedPct = ref(0);
const volume = ref(1);
const isMuted = ref(false);
const playbackRate = ref(1);
const levels = ref([]);
const selectedLevel = ref(-1);
const isFullscreen = ref(false);
const controlsVisible = ref(true);

let hlsInstance = null;
let controlsTimer = null;
let lastEmitTime = 0;
let appliedResume = false;

const activeMode = computed(() => {
  if (props.mode === 'embed' && props.embedUrl) return 'embed';
  if (!props.m3u8Url && props.embedUrl) return 'embed';
  return 'hls';
});

const progressPct = computed(() => {
  if (!duration.value) return 0;
  return Math.min(100, (currentTime.value / duration.value) * 100);
});

function formatTime(sec) {
  if (!sec || !Number.isFinite(sec)) return '00:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function destroyHls() {
  if (hlsInstance) {
    hlsInstance.destroy();
    hlsInstance = null;
  }
}

function initHls() {
  destroyHls();
  hlsError.value = '';
  levels.value = [];
  selectedLevel.value = -1;
  currentTime.value = 0;
  duration.value = 0;
  bufferedPct.value = 0;
  appliedResume = false;

  if (activeMode.value !== 'hls' || !props.m3u8Url || !videoRef.value) {
    return;
  }

  const video = videoRef.value;
  isBuffering.value = true;

  if (Hls.isSupported()) {
    hlsInstance = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      backBufferLength: 60
    });
    hlsInstance.loadSource(props.m3u8Url);
    hlsInstance.attachMedia(video);

    hlsInstance.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
      isBuffering.value = false;
      levels.value = (data.levels || []).map((lvl, index) => ({
        index,
        label: lvl.height ? `${lvl.height}p` : `Mức ${index + 1}`
      }));
      video.playbackRate = playbackRate.value;
      video.play().catch(() => {});
    });

    let fatalRecoveryCount = 0;
    hlsInstance.on(Hls.Events.ERROR, (_, data) => {
      if (!data.fatal) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && fatalRecoveryCount < 2) {
        fatalRecoveryCount += 1;
        hlsInstance.recoverMediaError();
        return;
      }
      isBuffering.value = false;
      hlsError.value = 'Không thể phát luồng HLS (.m3u8) trực tiếp. Bạn có thể chuyển sang Embed dự phòng.';
      destroyHls();
    });
  } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = props.m3u8Url;
    video.addEventListener(
      'canplay',
      () => {
        isBuffering.value = false;
        video.play().catch(() => {});
      },
      { once: true }
    );
    video.addEventListener(
      'error',
      () => {
        isBuffering.value = false;
        hlsError.value = 'Trình duyệt không phát được luồng video này. Hãy chuyển sang Embed dự phòng.';
      },
      { once: true }
    );
  } else {
    isBuffering.value = false;
    hlsError.value = 'Trình duyệt không hỗ trợ HLS. Vui lòng sử dụng Embed dự phòng.';
  }
}

function togglePlay() {
  const video = videoRef.value;
  if (!video) return;
  if (video.paused) {
    video.play().catch(() => {});
  } else {
    video.pause();
  }
  bumpControls();
}

function seekRelative(delta) {
  const video = videoRef.value;
  if (!video || !duration.value) return;
  video.currentTime = Math.max(0, Math.min(duration.value, video.currentTime + delta));
  bumpControls();
}

function seekByClick(e) {
  const video = videoRef.value;
  if (!video || !duration.value) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  video.currentTime = ratio * duration.value;
}

function onVolumeChange(e) {
  const val = Number(e.target.value);
  volume.value = val;
  isMuted.value = val === 0;
  if (videoRef.value) {
    videoRef.value.volume = val;
    videoRef.value.muted = val === 0;
  }
}

function toggleMute() {
  isMuted.value = !isMuted.value;
  if (videoRef.value) {
    videoRef.value.muted = isMuted.value;
  }
}

function onLevelChange() {
  if (hlsInstance) {
    hlsInstance.currentLevel = selectedLevel.value;
  }
}

function onRateChange() {
  if (videoRef.value) {
    videoRef.value.playbackRate = playbackRate.value;
  }
}

async function togglePip() {
  const video = videoRef.value;
  if (!video || !document.pictureInPictureEnabled) return;
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else {
      await video.requestPictureInPicture();
    }
  } catch {
    // ignore pip errors
  }
}

async function toggleFullscreen() {
  const root = playerRootRef.value;
  if (!root) return;
  try {
    if (!document.fullscreenElement) {
      await root.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    // ignore fullscreen errors
  }
}

function onLoadedMetadata() {
  const video = videoRef.value;
  if (!video) return;
  duration.value = video.duration || 0;
  if (!appliedResume && props.resumeTime > 5 && (!duration.value || props.resumeTime < duration.value - 10)) {
    appliedResume = true;
    video.currentTime = props.resumeTime;
  }
}

function onTimeUpdate() {
  const video = videoRef.value;
  if (!video) return;
  currentTime.value = video.currentTime || 0;
  duration.value = video.duration || duration.value || 0;
  if (video.buffered.length > 0 && duration.value > 0) {
    const end = video.buffered.end(video.buffered.length - 1);
    bufferedPct.value = Math.min(100, (end / duration.value) * 100);
  }
  const now = Date.now();
  if (now - lastEmitTime > 4000) {
    lastEmitTime = now;
    emit('progress', { currentTime: currentTime.value, duration: duration.value });
  }
}

function onPlay() {
  isPlaying.value = true;
  isBuffering.value = false;
  bumpControls();
}

function onPause() {
  isPlaying.value = false;
  controlsVisible.value = true;
  if (videoRef.value) {
    emit('progress', { currentTime: videoRef.value.currentTime, duration: videoRef.value.duration });
  }
}

function bumpControls() {
  controlsVisible.value = true;
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => {
    if (isPlaying.value) controlsVisible.value = false;
  }, 2600);
}

function onFullscreenChange() {
  isFullscreen.value = Boolean(document.fullscreenElement);
}

function onKeydown(e) {
  if (activeMode.value !== 'hls') return;
  const tag = document.activeElement?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
    e.preventDefault();
    togglePlay();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    seekRelative(-10);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    seekRelative(10);
  } else if (e.key.toLowerCase() === 'f') {
    e.preventDefault();
    toggleFullscreen();
  } else if (e.key.toLowerCase() === 'm') {
    e.preventDefault();
    toggleMute();
  }
}

watch(
  () => [props.m3u8Url, props.mode],
  () => {
    initHls();
  }
);

onMounted(() => {
  initHls();
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  clearTimeout(controlsTimer);
  destroyHls();
  document.removeEventListener('fullscreenchange', onFullscreenChange);
  document.removeEventListener('keydown', onKeydown);
});
</script>
