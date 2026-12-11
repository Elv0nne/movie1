const API_BASE = 'https://phimapi.com';
export const IMAGE_CDN = 'https://phimimg.com';

export const FALLBACK_POSTER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><rect width="300" height="450" fill="#1e1e26"/><circle cx="150" cy="200" r="36" fill="#2a2a35" stroke="#00d4ff" stroke-width="2"/><polygon points="140,185 170,200 140,215" fill="#00d4ff"/><text x="150" y="275" text-anchor="middle" fill="#94a3b8" font-family="Arial,sans-serif" font-size="16">Movie47</text></svg>'
  );

export const FALLBACK_BACKDROP =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#141414"/><stop offset="100%" stop-color="#1e1e2e"/></linearGradient></defs><rect width="1280" height="720" fill="url(#g)"/></svg>'
  );

const cache = new Map();
const CACHE_TTL = 120 * 1000;

export function normalizeImageUrl(url, domain = IMAGE_CDN) {
  if (!url || typeof url !== 'string') return FALLBACK_POSTER;
  const trimmed = url.trim();
  if (!trimmed) return FALLBACK_POSTER;
  if (trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  const cleanDomain = (domain || IMAGE_CDN).replace(/\/+$/, '');
  const cleanPath = trimmed.replace(/^\/+/, '');
  return `${cleanDomain}/${cleanPath}`;
}

export function decodeHtmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function stripHtml(html) {
  if (!html || typeof html !== 'string') return '';
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}

export function formatTypeLabel(type) {
  const map = {
    series: 'Phim bộ',
    single: 'Phim lẻ',
    hoathinh: 'Hoạt hình',
    tvshows: 'TV Shows'
  };
  return map[type] || 'Phim';
}

export function getRatingScore(item) {
  const tmdb = Number(item?.tmdb?.vote_average || 0);
  if (tmdb > 0) return Number(tmdb.toFixed(1));
  const imdb = Number(item?.imdb?.vote_average || 0);
  if (imdb > 0) return Number(imdb.toFixed(1));
  return 0;
}

export function normalizeMovieItem(item, domain = IMAGE_CDN) {
  if (!item) return null;
  const poster = normalizeImageUrl(item.poster_url || item.thumb_url, domain);
  const thumb = normalizeImageUrl(item.thumb_url || item.poster_url, domain);
  return {
    ...item,
    name: decodeHtmlEntities(item.name || ''),
    origin_name: decodeHtmlEntities(item.origin_name || ''),
    poster_url: poster,
    thumb_url: thumb,
    rating: getRatingScore(item),
    typeLabel: formatTypeLabel(item.type),
    episode_current: item.episode_current || (item.type === 'single' ? 'Full' : ''),
    quality: item.quality || 'HD',
    lang: item.lang || 'Vietsub',
    time: /\d/.test(item.time || '') ? String(item.time).trim() : ''
  };
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function fetchJson(path, { signal, useCache = true } = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  if (useCache && cache.has(url)) {
    const entry = cache.get(url);
    if (Date.now() - entry.ts < CACHE_TTL) {
      return entry.data;
    }
    cache.delete(url);
  }
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  if (useCache) {
    cache.set(url, { ts: Date.now(), data });
  }
  return data;
}

const BLOCKED_CATEGORY_SLUGS = new Set([
  'phim-18',
  '18-cong',
  '18+',
  'nguoi-lon',
  'phim-nguoi-lon',
  'adult',
  'nsfw',
  'hentai',
  'ecchi-18',
  'phim-cap-3',
  'cap-3',
  'jav',
  'erotic',
  'sex',
  'porn',
  'xxx'
]);

const BLOCKED_ADULT_REGEX =
  /(?:^|[\s\-_([/])(?:18\+|18-cong|phim[\s-]*18|c18|r18|hentai|nsfw|jav|xxx|porn|erotic|phim[\s-]*sex|người\s*lớn|nguoi[\s-]*lon|cấp\s*3|cap[\s-]*3)(?:$|[\s\-_)\]/,.!?])/i;

export function isBlockedCategory(cat) {
  if (!cat) return false;
  const slug = String(cat.slug || '').trim().toLowerCase();
  const name = String(cat.name || '').trim().toLowerCase();
  if (BLOCKED_CATEGORY_SLUGS.has(slug) || BLOCKED_CATEGORY_SLUGS.has(name)) return true;
  if (BLOCKED_ADULT_REGEX.test(`${slug} ${name}`)) return true;
  return false;
}

export function isBlockedSearchQuery(keyword) {
  const q = String(keyword || '').trim().toLowerCase();
  if (!q) return false;
  if (BLOCKED_CATEGORY_SLUGS.has(q)) return true;
  if (BLOCKED_ADULT_REGEX.test(q)) return true;
  return false;
}

export function isBlockedMovie(movie) {
  if (!movie) return false;
  if (Array.isArray(movie.category) && movie.category.some((c) => isBlockedCategory(c))) {
    return true;
  }
  const text = `${movie.slug || ''} ${movie.name || ''} ${movie.origin_name || ''}`;
  if (BLOCKED_ADULT_REGEX.test(text)) return true;
  return false;
}

function emptyBlockedResponse() {
  return {
    items: [],
    pagination: { currentPage: 1, totalItems: 0, totalItemsPerPage: 24, totalPages: 1 },
    titlePage: 'Thể loại không khả dụng',
    seoOnPage: null
  };
}

function extractListResponse(raw) {
  if (raw?.data) {
    const domain = raw.data.APP_DOMAIN_CDN_IMAGE || IMAGE_CDN;
    const items = Array.isArray(raw.data.items)
      ? raw.data.items
          .map((i) => normalizeMovieItem(i, domain))
          .filter((item) => item && !isBlockedMovie(item))
      : [];
    const pag = raw.data.params?.pagination || {
      currentPage: 1,
      totalItems: items.length,
      totalItemsPerPage: items.length || 24,
      totalPages: 1
    };
    return {
      items,
      pagination: {
        currentPage: Number(pag.currentPage || 1),
        totalItems: Number(pag.totalItems || items.length),
        totalItemsPerPage: Number(pag.totalItemsPerPage || 24),
        totalPages: Math.max(1, Number(pag.totalPages || 1))
      },
      titlePage: raw.data.titlePage || '',
      seoOnPage: raw.data.seoOnPage || null
    };
  }

  const items = Array.isArray(raw?.items)
    ? raw.items
        .map((i) => normalizeMovieItem(i, IMAGE_CDN))
        .filter((item) => item && !isBlockedMovie(item))
    : [];
  const pag = raw?.pagination || {
    currentPage: 1,
    totalItems: items.length,
    totalItemsPerPage: 24,
    totalPages: 1
  };
  return {
    items,
    pagination: {
      currentPage: Number(pag.currentPage || 1),
      totalItems: Number(pag.totalItems || items.length),
      totalItemsPerPage: Number(pag.totalItemsPerPage || 24),
      totalPages: Math.max(1, Number(pag.totalPages || 1))
    },
    titlePage: 'Phim mới cập nhật',
    seoOnPage: null
  };
}

export async function getNewUpdates(page = 1, options = {}) {
  try {
    const raw = await fetchJson(`/danh-sach/phim-moi-cap-nhat-v3${buildQuery({ page })}`, options);
    if (Array.isArray(raw?.items) && raw.items.length > 0) {
      return extractListResponse(raw);
    }
  } catch {
    // fallback to v1 endpoint
  }
  const fallback = await fetchJson(`/danh-sach/phim-moi-cap-nhat${buildQuery({ page })}`, options);
  return extractListResponse(fallback);
}

export async function getMovieList(typeList = 'phim-bo', params = {}, options = {}) {
  if (isBlockedCategory({ slug: typeList }) || isBlockedCategory({ slug: params.category })) {
    return emptyBlockedResponse();
  }
  if (typeList === 'phim-moi-cap-nhat') {
    const hasFilter = params.category || params.country || params.year || params.sort_lang;
    if (!hasFilter) {
      return getNewUpdates(params.page || 1, options);
    }
    typeList = 'phim-vietsub';
  }
  const query = buildQuery({
    page: params.page || 1,
    sort_field: params.sort_field || 'modified.time',
    sort_type: params.sort_type || 'desc',
    sort_lang: params.sort_lang,
    category: params.category,
    country: params.country,
    year: params.year,
    limit: params.limit || 24
  });
  const raw = await fetchJson(`/v1/api/danh-sach/${encodeURIComponent(typeList)}${query}`, options);
  return extractListResponse(raw);
}

export async function searchMovies(keyword, params = {}, options = {}) {
  if (isBlockedSearchQuery(keyword) || isBlockedCategory({ slug: params.category })) {
    return emptyBlockedResponse();
  }
  const q = (keyword || '').trim();
  if (!q) {
    return {
      items: [],
      pagination: { currentPage: 1, totalItems: 0, totalItemsPerPage: 24, totalPages: 1 },
      titlePage: 'Tìm kiếm'
    };
  }
  const query = buildQuery({
    keyword: q,
    page: params.page || 1,
    sort_field: params.sort_field,
    sort_type: params.sort_type,
    sort_lang: params.sort_lang,
    category: params.category,
    country: params.country,
    year: params.year,
    limit: params.limit || 24
  });
  const raw = await fetchJson(`/v1/api/tim-kiem${query}`, options);
  return extractListResponse(raw);
}

export async function getCategories(options = {}) {
  const raw = await fetchJson('/the-loai', options);
  const list = Array.isArray(raw) ? raw : raw?.data?.items || raw?.items || [];
  return list.filter((c) => c && !isBlockedCategory(c));
}

export async function getCountries(options = {}) {
  const raw = await fetchJson('/quoc-gia', options);
  if (Array.isArray(raw)) return raw;
  return raw?.data?.items || raw?.items || [];
}

export async function getMoviesByCategory(slug, params = {}, options = {}) {
  if (isBlockedCategory({ slug })) {
    return emptyBlockedResponse();
  }
  const query = buildQuery({
    page: params.page || 1,
    sort_field: params.sort_field || 'modified.time',
    sort_type: params.sort_type || 'desc',
    sort_lang: params.sort_lang,
    country: params.country,
    year: params.year,
    limit: params.limit || 24
  });
  const raw = await fetchJson(`/v1/api/the-loai/${encodeURIComponent(slug)}${query}`, options);
  return extractListResponse(raw);
}

export async function getMoviesByCountry(slug, params = {}, options = {}) {
  if (isBlockedCategory({ slug: params.category })) {
    return emptyBlockedResponse();
  }
  const query = buildQuery({
    page: params.page || 1,
    sort_field: params.sort_field || 'modified.time',
    sort_type: params.sort_type || 'desc',
    sort_lang: params.sort_lang,
    category: params.category,
    year: params.year,
    limit: params.limit || 24
  });
  const raw = await fetchJson(`/v1/api/quoc-gia/${encodeURIComponent(slug)}${query}`, options);
  return extractListResponse(raw);
}

export async function getMoviesByYear(year, params = {}, options = {}) {
  if (isBlockedCategory({ slug: params.category })) {
    return emptyBlockedResponse();
  }
  const query = buildQuery({
    page: params.page || 1,
    sort_field: params.sort_field || 'modified.time',
    sort_type: params.sort_type || 'desc',
    sort_lang: params.sort_lang,
    category: params.category,
    country: params.country,
    limit: params.limit || 24
  });
  const raw = await fetchJson(`/v1/api/nam/${encodeURIComponent(year)}${query}`, options);
  return extractListResponse(raw);
}

export async function getMovieDetail(slug, options = {}) {
  const raw = await fetchJson(`/phim/${encodeURIComponent(slug)}`, options);
  if (!raw || raw.status === false || !raw.movie) {
    throw new Error(raw?.msg || 'Không tìm thấy phim');
  }
  const movie = normalizeMovieItem(raw.movie, IMAGE_CDN);
  if (isBlockedMovie(movie)) {
    throw new Error('Nội dung 18+ đã bị chặn trên hệ thống.');
  }
  movie.contentText = stripHtml(raw.movie.content);
  const episodes = Array.isArray(raw.episodes)
    ? raw.episodes.map((srv) => ({
        server_name: srv.server_name || 'Vietsub',
        server_data: Array.isArray(srv.server_data)
          ? srv.server_data.filter((ep) => ep && (ep.link_m3u8 || ep.link_embed))
          : []
      })).filter((srv) => srv.server_data.length > 0)
    : [];
  return { movie, episodes };
}

export const TYPE_OPTIONS = [
  { slug: 'phim-moi-cap-nhat', label: 'Mới cập nhật', icon: 'fas fa-bolt' },
  { slug: 'phim-bo', label: 'Phim bộ', icon: 'fas fa-tv' },
  { slug: 'phim-le', label: 'Phim lẻ', icon: 'fas fa-film' },
  { slug: 'hoat-hinh', label: 'Hoạt hình', icon: 'fas fa-dragon' },
  { slug: 'tv-shows', label: 'TV Shows', icon: 'fas fa-broadcast-tower' },
  { slug: 'phim-chieu-rap', label: 'Phim chiếu rạp', icon: 'fas fa-ticket-alt' },
  { slug: 'phim-vietsub', label: 'Vietsub', icon: 'fas fa-closed-captioning' },
  { slug: 'phim-thuyet-minh', label: 'Thuyết minh', icon: 'fas fa-microphone' },
  { slug: 'phim-long-tieng', label: 'Lồng tiếng', icon: 'fas fa-volume-up' }
];

export const YEAR_OPTIONS = Array.from({ length: 16 }, (_, idx) => new Date().getFullYear() - idx);
