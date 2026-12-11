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

    <!-- CUSTOM PRO HLS PLAYER -->
    <div
      v-else
      ref="playerRootRef"
      class="hls-player-root"
      :class="{ 'is-paused': !isPlaying, 'controls-visible': controlsVisible }"
      @mousemove="bumpControls"
      @mouseleave="hideControls"
      @touchstart="bumpControls"
    >
      <video
        ref="videoRef"
        playsinline
        preload="auto"
        @click="onVideoTap"
        @dblclick="onVideoDblClick"
        @touchend="onVideoTouchEnd"
        @play="onPlay"
        @pause="onPause"
        @canplay="isBuffering = false"
        @loadeddata="isBuffering = false"
        @seeked="onSeeked"
        @timeupdate="onTimeUpdate"
        @loadedmetadata="onLoadedMetadata"
        @waiting="isBuffering = true"
        @playing="isBuffering = false"
        @error="onNativeVideoError"
        @ended="onEnded"
      ></video>

      <!-- Double-tap seek indicator -->
      <div
        v-if="seekBadge.visible"
        :style="{
          position: 'absolute',
          top: '50%',
          left: seekBadge.side === 'left' ? '18%' : 'auto',
          right: seekBadge.side === 'right' ? '18%' : 'auto',
          transform: 'translateY(-50%)',
          background: 'rgba(0, 0, 0, 0.72)',
          color: '#fff',
          padding: '10px 16px',
          borderRadius: '999px',
          fontWeight: '700',
          fontSize: '0.95rem',
          pointerEvents: 'none',
          zIndex: 25
        }"
      >
        {{ seekBadge.text }}
      </div>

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

      <!-- Resume Modal (Xem tiếp / Từ đầu) -->
      <div
        v-if="showResumeModal"
        style="
          position: absolute;
          inset: 0;
          z-index: 35;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        "
        @click.stop
      >
        <div
          class="hls-resume-card"
          style="
            background: #242428;
            border: 1px solid rgba(255, 255, 255, 0.14);
            border-radius: 16px;
            padding: 24px 26px;
            max-width: 380px;
            width: 100%;
            text-align: center;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
          "
        >
          <div
            class="hls-resume-icon"
            style="
              width: 48px;
              height: 48px;
              border-radius: 50%;
              background: #ef2323;
              color: #fff;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 14px;
              box-shadow: 0 6px 18px rgba(239, 35, 35, 0.45);
            "
          >
            <i class="fas fa-play" style="margin-left: 3px; font-size: 18px"></i>
          </div>
          <div class="hls-resume-text" style="color: #e5e7eb; font-size: 0.92rem; line-height: 1.5; margin-bottom: 6px">
            Hệ thống ghi nhận bạn đã từng xem phim này trước đó!<br />
            Bạn có muốn xem tiếp từ đoạn:
          </div>
          <div class="hls-resume-time" style="color: #ef4444; font-size: 1.35rem; font-weight: 800; margin: 8px 0 18px">
            {{ formatTimeFull(resumeTime) }}
          </div>
          <div class="hls-resume-actions" style="display: flex; gap: 10px; justify-content: center">
            <button
              type="button"
              style="
                flex: 1;
                height: 40px;
                border-radius: 8px;
                border: none;
                background: #ef2323;
                color: #fff;
                font-weight: 700;
                font-size: 0.92rem;
                cursor: pointer;
              "
              @click="confirmResume(true)"
            >
              Xem tiếp
            </button>
            <button
              type="button"
              style="
                flex: 1;
                height: 40px;
                border-radius: 8px;
                border: 1px solid rgba(255, 255, 255, 0.16);
                background: #3a3a40;
                color: #f3f4f6;
                font-weight: 700;
                font-size: 0.92rem;
                cursor: pointer;
              "
              @click="confirmResume(false)"
            >
              Từ đầu
            </button>
          </div>
        </div>
      </div>

      <!-- Next Episode Floating Card (End of Episode) -->
      <div
        v-if="showNextEpisodeCard"
        style="
          position: absolute;
          top: 52px;
          right: 16px;
          z-index: 28;
          background: rgba(24, 24, 28, 0.94);
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 14px;
          padding: 14px 16px;
          min-width: 195px;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.65);
          pointer-events: auto;
        "
        @click.stop
      >
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px">
          <div style="display: flex; align-items: center; gap: 6px; color: #cbd5e1; font-size: 0.84rem">
            <span class="material-icons" style="font-size: 18px">tv</span>
            <span>Tập tiếp theo</span>
          </div>
          <button
            type="button"
            style="background: transparent; border: none; color: #94a3b8; cursor: pointer; padding: 0; display: inline-flex"
            aria-label="Đóng"
            @click="nextCardDismissed = true"
          >
            <span class="material-icons" style="font-size: 18px">close</span>
          </button>
        </div>
        <div style="color: #ef4444; font-size: 1.05rem; font-weight: 800; margin-bottom: 10px">
          {{ nextEpisodeName || 'Tập sau' }}
        </div>
        <button
          type="button"
          style="
            width: 100%;
            height: 36px;
            border-radius: 8px;
            border: none;
            background: #ef2323;
            color: #fff;
            font-weight: 700;
            font-size: 0.88rem;
            cursor: pointer;
          "
          @click="$emit('go-next')"
        >
          Xem ngay
        </button>
      </div>

      <!-- Skip / Resume / Screenshot Toast -->
      <div v-if="toastState.visible" class="a47-skip-toast">
        <span>{{ toastState.message }}</span>
        <button
          v-if="toastState.actionLabel"
          type="button"
          class="a47-toast-undo"
          @click.stop="runToastAction"
        >
          {{ toastState.actionLabel }}
        </button>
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
          <button
            type="button"
            class="btn-outline-action"
            @click="$emit('report-error')"
          >
            <span class="material-icons" style="font-size: 18px">flag</span>
            Báo lỗi phim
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
          <div
            ref="progressBarRef"
            class="hls-progress-wrap"
            @pointerdown="startScrub"
          >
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
              <button type="button" class="hls-ctrl-btn hls-hide-mobile" @click="seekRelative(-5)" title="Tua lại 5s (←)">
                <span class="material-icons" style="font-size: 21px">replay_5</span>
              </button>

              <button type="button" class="hls-ctrl-btn hls-hide-mobile" @click="seekRelative(5)" title="Tua tiếp 5s (→)">
                <span class="material-icons" style="font-size: 21px">forward_5</span>
              </button>

              <button
                type="button"
                class="hls-ctrl-btn hls-hide-narrow"
                :title="`Skip OP/ED (+${introDuration}s) (Phím S)`"
                aria-label="Skip OP/ED"
                @click="quickSkipIntroJump"
              >
                <span class="material-icons" style="font-size: 23px">skip_next</span>
              </button>

              <button
                type="button"
                class="hls-ctrl-btn hls-hide-mobile"
                title="Chụp ảnh màn hình"
                @click="captureScreenshot"
              >
                <span class="material-icons" style="font-size: 19px">photo_camera</span>
              </button>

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

              <button type="button" class="hls-ctrl-btn hls-hide-narrow" @click="togglePip" title="Hình trong hình">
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
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue';

let hlsModulePromise = null;
function loadHlsClass() {
  if (!hlsModulePromise) {
    hlsModulePromise = import('hls.js').then((mod) => mod.default || mod);
  }
  return hlsModulePromise;
}

const props = defineProps({
  m3u8Url: { type: String, default: '' },
  embedUrl: { type: String, default: '' },
  mode: { type: String, default: 'hls' },
  title: { type: String, default: '' },
  episodeSlug: { type: String, default: '' },
  resumeTime: { type: Number, default: 0 },
  hasNext: { type: Boolean, default: false },
  nextEpisodeName: { type: String, default: '' },
  introDuration: { type: Number, default: 90 }
});

const emit = defineEmits(['progress', 'ended', 'switch-mode', 'go-next', 'report-error']);

const videoRef = ref(null);
const playerRootRef = ref(null);
const progressBarRef = ref(null);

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
const showResumeModal = ref(false);
const nextCardDismissed = ref(false);
const seekBadge = reactive({ visible: false, side: 'left', text: '' });
let seekBadgeTimer = null;
let lastTapTime = 0;
let lastTapSide = '';

const toastState = reactive({
  visible: false,
  message: '',
  actionLabel: '',
  actionFn: null
});
let toastTimer = null;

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

const showNextEpisodeCard = computed(() => {
  if (activeMode.value !== 'hls' || hlsError.value || !props.hasNext || nextCardDismissed.value) {
    return false;
  }
  return duration.value > 180 && currentTime.value >= duration.value - 60 && currentTime.value < duration.value;
});

function showToast(message, actionLabel = '', actionFn = null, durationMs = 5000) {
  clearTimeout(toastTimer);
  toastState.message = message;
  toastState.actionLabel = actionLabel;
  toastState.actionFn = actionFn;
  toastState.visible = true;
  toastTimer = setTimeout(() => {
    toastState.visible = false;
  }, durationMs);
}

function runToastAction() {
  if (typeof toastState.actionFn === 'function') {
    toastState.actionFn();
  }
  toastState.visible = false;
}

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

function formatTimeFull(sec) {
  if (!sec || !Number.isFinite(sec)) return '00:00:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function confirmResume(resume) {
  showResumeModal.value = false;
  const video = videoRef.value;
  if (!video) return;
  const target = resume ? props.resumeTime : 0;
  video.currentTime = target;
  currentTime.value = target;
  video.play().catch(() => {});
}
function quickSkipIntroJump() {
  const video = videoRef.value;
  if (!video) return;
  const prevTime = video.currentTime;
  const target = duration.value
    ? Math.min(duration.value - 2, video.currentTime + props.introDuration)
    : video.currentTime + props.introDuration;
  video.currentTime = target;
  showToast(
    `Đã tua nhanh +${props.introDuration}s`,
    'Hoàn tác',
    () => {
      if (videoRef.value) videoRef.value.currentTime = prevTime;
    },
    4000
  );
}

function captureScreenshot() {
  const video = videoRef.value;
  if (!video || !video.videoWidth) return;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `KohaVie_${formatTime(video.currentTime).replace(/:/g, '-')}.png`;
    a.click();
    showToast('Đã chụp ảnh khung hình!', '', null, 2500);
  } catch {
    showToast('Nguồn phát này không hỗ trợ xuất ảnh trực tiếp.', '', null, 3000);
  }
}

function safeNum(val) {
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function destroyHls() {
  if (hlsInstance) {
    hlsInstance.destroy();
    hlsInstance = null;
  }
}

function onNativeVideoError() {
  if (activeMode.value !== 'hls' || hlsInstance) return;
  isBuffering.value = false;
  hlsError.value = 'Trình duyệt không phát được luồng video này. Hãy chuyển sang Embed dự phòng.';
}

let hlsLoadToken = 0;
let lastTrackedMediaTime = null;
const pendingWatchedBuckets = new Set();

function drainWatchedBuckets() {
  if (pendingWatchedBuckets.size === 0) return [];
  const arr = Array.from(pendingWatchedBuckets);
  pendingWatchedBuckets.clear();
  return arr;
}

async function initHls() {
  const token = ++hlsLoadToken;
  lastTrackedMediaTime = null;
  pendingWatchedBuckets.clear();
  destroyHls();
  isPlaying.value = false;
  isBuffering.value = false;
  hlsError.value = '';
  levels.value = [];
  selectedLevel.value = -1;
  currentTime.value = 0;
  duration.value = 0;
  bufferedPct.value = 0;
  appliedResume = false;
  showResumeModal.value = false;
  nextCardDismissed.value = false;

  if (activeMode.value !== 'hls' || !videoRef.value) {
    return;
  }
  if (!props.m3u8Url) {
    hlsError.value = 'Tập này không có nguồn phát HLS (.m3u8).';
    return;
  }

  const video = videoRef.value;
  video.volume = volume.value;
  video.muted = isMuted.value;
  isBuffering.value = true;

  let Hls;
  try {
    Hls = await loadHlsClass();
  } catch {
    if (token !== hlsLoadToken) return;
    isBuffering.value = false;
    hlsError.value = 'Không thể tải trình phát HLS. Vui lòng thử lại hoặc chuyển sang Embed dự phòng.';
    return;
  }

  if (token !== hlsLoadToken || activeMode.value !== 'hls' || !videoRef.value) {
    return;
  }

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
      const willShowResume = props.resumeTime > 10 && !appliedResume;
      if (!willShowResume && !showResumeModal.value) {
        video.play().catch(() => {});
      }
    });

    let fatalMediaRecoveryCount = 0;
    let fatalNetworkRecoveryCount = 0;
    hlsInstance.on(Hls.Events.ERROR, (_, data) => {
      if (!data.fatal) return;
      if (data.type === Hls.ErrorTypes.NETWORK_ERROR && fatalNetworkRecoveryCount < 3) {
        fatalNetworkRecoveryCount += 1;
        isBuffering.value = true;
        setTimeout(() => {
          hlsInstance?.startLoad();
        }, 1200 * fatalNetworkRecoveryCount);
        return;
      }
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && fatalMediaRecoveryCount < 2) {
        fatalMediaRecoveryCount += 1;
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
        const willShowResume = props.resumeTime > 10 && !appliedResume;
        if (!willShowResume && !showResumeModal.value) {
          video.play().catch(() => {});
        }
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

function showSeekBadge(side, text) {
  clearTimeout(seekBadgeTimer);
  seekBadge.side = side;
  seekBadge.text = text;
  seekBadge.visible = true;
  seekBadgeTimer = setTimeout(() => {
    seekBadge.visible = false;
  }, 750);
}

function onVideoTap() {
  togglePlay();
}

function onVideoDblClick(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  const relX = (e.clientX - rect.left) / rect.width;
  if (relX < 0.3) {
    seekRelative(-10);
    showSeekBadge('left', '-10s');
  } else if (relX > 0.7) {
    seekRelative(10);
    showSeekBadge('right', '+10s');
  } else {
    toggleFullscreen();
  }
}

function onVideoTouchEnd(e) {
  const touch = e.changedTouches?.[0];
  const target = e.currentTarget;
  if (!touch || !target) return;
  const rect = target.getBoundingClientRect();
  const relX = (touch.clientX - rect.left) / rect.width;
  const side = relX < 0.35 ? 'left' : relX > 0.65 ? 'right' : 'center';
  const now = Date.now();
  if (now - lastTapTime < 280 && lastTapSide === side && side !== 'center') {
    e.preventDefault();
    if (side === 'left') {
      seekRelative(-10);
      showSeekBadge('left', '-10s');
    } else {
      seekRelative(10);
      showSeekBadge('right', '+10s');
    }
    lastTapTime = 0;
    return;
  }
  lastTapTime = now;
  lastTapSide = side;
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
  const dur = safeNum(video?.duration) || safeNum(duration.value);
  if (!video || !dur) return;
  video.currentTime = Math.max(0, Math.min(dur, video.currentTime + delta));
  bumpControls();
}

function seekToClientX(clientX) {
  const video = videoRef.value;
  const bar = progressBarRef.value;
  const dur = safeNum(video?.duration) || safeNum(duration.value);
  if (!video || !bar || !dur) return;
  const rect = bar.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  video.currentTime = ratio * dur;
  currentTime.value = video.currentTime;
}

function startScrub(e) {
  seekToClientX(e.clientX);
  const onMove = (ev) => seekToClientX(ev.clientX);
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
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
      if (window.innerWidth <= 900 && screen.orientation?.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      await document.exitFullscreen();
      if (screen.orientation?.unlock) {
        try {
          screen.orientation.unlock();
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore fullscreen errors
  }
}

function onSeeked() {
  isBuffering.value = false;
  if (videoRef.value) {
    lastTrackedMediaTime = safeNum(videoRef.value.currentTime);
  }
}

function onLoadedMetadata() {
  const video = videoRef.value;
  if (!video) return;
  duration.value = safeNum(video.duration);
  lastTrackedMediaTime = safeNum(video.currentTime);
  if (!appliedResume && props.resumeTime > 10 && (!duration.value || props.resumeTime < duration.value - 15)) {
    appliedResume = true;
    video.pause();
    showResumeModal.value = true;
  }
}

function onTimeUpdate() {
  const video = videoRef.value;
  if (!video) return;
  const cur = safeNum(video.currentTime);
  if (!video.paused && !video.seeking && lastTrackedMediaTime !== null) {
    const delta = cur - lastTrackedMediaTime;
    const rate = Math.min(2.2, Math.max(1, safeNum(video.playbackRate) || 1));
    const maxDelta = Math.max(2.5, rate * 1.5);
    if (delta > 0 && delta <= maxDelta) {
      const startB = Math.floor(lastTrackedMediaTime / 5);
      const endB = Math.floor(cur / 5);
      for (let b = startB; b <= endB; b++) {
        if (b >= 0) pendingWatchedBuckets.add(b);
      }
    }
  }
  lastTrackedMediaTime = cur;
  currentTime.value = cur;
  duration.value = safeNum(video.duration) || duration.value;

  if (video.buffered.length > 0 && duration.value > 0) {
    const end = video.buffered.end(video.buffered.length - 1);
    bufferedPct.value = Math.min(100, (end / duration.value) * 100);
  }

  const now = Date.now();
  if (now - lastEmitTime > 4000) {
    lastEmitTime = now;
    emit('progress', {
      episodeSlug: props.episodeSlug,
      currentTime: currentTime.value,
      duration: duration.value,
      watchedBuckets: drainWatchedBuckets()
    });
  }
}

function onPlay() {
  isPlaying.value = true;
  isBuffering.value = false;
  if (videoRef.value) {
    lastTrackedMediaTime = safeNum(videoRef.value.currentTime);
  }
  bumpControls();
}

function onPause() {
  isPlaying.value = false;
  controlsVisible.value = true;
  if (videoRef.value) {
    emit('progress', {
      episodeSlug: props.episodeSlug,
      currentTime: safeNum(videoRef.value.currentTime),
      duration: safeNum(videoRef.value.duration),
      watchedBuckets: drainWatchedBuckets()
    });
  }
}

function onEnded() {
  if (videoRef.value) {
    emit('progress', {
      episodeSlug: props.episodeSlug,
      currentTime: safeNum(videoRef.value.currentTime),
      duration: safeNum(videoRef.value.duration),
      watchedBuckets: drainWatchedBuckets()
    });
  }
  emit('ended');
}

function hideControls() {
  clearTimeout(controlsTimer);
  if (isPlaying.value) {
    controlsVisible.value = false;
  }
}

function bumpControls() {
  controlsVisible.value = true;
  clearTimeout(controlsTimer);
  controlsTimer = setTimeout(() => {
    if (isPlaying.value) controlsVisible.value = false;
  }, 2200);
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
    if (document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
    togglePlay();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    seekRelative(-5);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    seekRelative(5);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    const nextVol = Math.min(1, Number((volume.value + 0.1).toFixed(2)));
    onVolumeChange({ target: { value: nextVol } });
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    const nextVol = Math.max(0, Number((volume.value - 0.1).toFixed(2)));
    onVolumeChange({ target: { value: nextVol } });
  } else if (e.key.toLowerCase() === 'j') {
    e.preventDefault();
    seekRelative(-10);
  } else if (e.key.toLowerCase() === 'l') {
    e.preventDefault();
    seekRelative(10);
  } else if (e.key.toLowerCase() === 's') {
    e.preventDefault();
    quickSkipIntroJump();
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
  },
  { flush: 'post' }
);

function handleOnlineReconnect() {
  if (activeMode.value !== 'hls') return;
  if (hlsError.value) {
    initHls();
  } else if (hlsInstance) {
    hlsInstance.startLoad();
  }
}

onMounted(() => {
  initHls();
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('keydown', onKeydown);
  window.addEventListener('online', handleOnlineReconnect);
});

onBeforeUnmount(() => {
  if (videoRef.value && safeNum(videoRef.value.currentTime) > 0) {
    emit('progress', {
      episodeSlug: props.episodeSlug,
      currentTime: safeNum(videoRef.value.currentTime),
      duration: safeNum(videoRef.value.duration),
      watchedBuckets: drainWatchedBuckets()
    });
  }
  clearTimeout(controlsTimer);
  clearTimeout(toastTimer);
  clearTimeout(seekBadgeTimer);
  destroyHls();
  document.removeEventListener('fullscreenchange', onFullscreenChange);
  document.removeEventListener('keydown', onKeydown);
  window.removeEventListener('online', handleOnlineReconnect);
});
</script>
