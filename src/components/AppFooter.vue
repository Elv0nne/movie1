<template>
  <footer class="anime-footer dim-on-cinema">
    <div class="footer-gradient-border"></div>
    <div class="footer-container">
      <div class="footer-main">
        <div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px">
            <i class="fas fa-play-circle" style="color: #e53935; font-size: 24px"></i>
            <span style="font-size: 1.35rem; font-weight: 800; color: #fff">Koha<span style="color: #e53935">Vie</span></span>
          </div>
          <p style="color: #94a3b8; font-size: 0.875rem; line-height: 1.6; margin: 0">
            Nền tảng xem phim trực tuyến chất lượng cao miễn phí với kho phim bộ, phim lẻ, hoạt hình và TV Shows cập nhật liên tục Vietsub, Thuyết Minh, Lồng Tiếng.
          </p>
        </div>

        <div>
          <div class="footer-section-title">Danh mục phim</div>
          <ul class="footer-links-list">
            <li><router-link to="/danh-sach/phim-moi-cap-nhat" class="footer-link">Phim mới cập nhật</router-link></li>
            <li><router-link to="/danh-sach/phim-bo" class="footer-link">Phim bộ</router-link></li>
            <li><router-link to="/danh-sach/phim-le" class="footer-link">Phim lẻ</router-link></li>
            <li><router-link to="/danh-sach/hoat-hinh" class="footer-link">Hoạt hình</router-link></li>
            <li><router-link to="/danh-sach/tv-shows" class="footer-link">TV Shows</router-link></li>
          </ul>
        </div>

        <div>
          <div class="footer-section-title">Khám phá nhanh</div>
          <ul class="footer-links-list">
            <li><router-link to="/danh-sach/phim-chieu-rap" class="footer-link">Phim chiếu rạp</router-link></li>
            <li><router-link to="/the-loai/hanh-dong" class="footer-link">Phim Hành Động</router-link></li>
            <li><router-link to="/the-loai/tinh-cam" class="footer-link">Phim Tình Cảm</router-link></li>
            <li><router-link to="/quoc-gia/han-quoc" class="footer-link">Phim Hàn Quốc</router-link></li>
            <li><router-link to="/quoc-gia/nhat-ban" class="footer-link">Anime Nhật Bản</router-link></li>
          </ul>
        </div>

        <div>
          <div class="footer-section-title">Tiện ích cá nhân</div>
          <ul class="footer-links-list">
            <li><router-link to="/profile" class="footer-link">Tủ phim yêu thích</router-link></li>
            <li><router-link to="/profile?tab=history" class="footer-link">Lịch sử đã xem</router-link></li>
            <li><router-link to="/filter" class="footer-link">Bộ lọc phim nâng cao</router-link></li>
            <li><router-link to="/nam/2026" class="footer-link">Phim mới năm 2026</router-link></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        © {{ new Date().getFullYear() }} KohaVie — Xem phim trực tuyến chất lượng cao, trình phát HLS mượt mà, không quảng cáo.
      </div>
    </div>
  </footer>
</template>
