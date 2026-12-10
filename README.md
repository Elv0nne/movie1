# Movie47 - Web Xem Phim Online (KKPhim API)

Ứng dụng web xem phim trực tuyến xây dựng bằng **Vue 3 + Vite + HLS.js**, tái hiện giao diện dark theme hiện đại, mượt mà trên Desktop, Tablet và Mobile, tích hợp dữ liệu phim thời gian thực từ **KKPhim API (`phimapi.com`)**.

## Tính năng chính

- **Trang chủ**: Hero Banner Slider tự động chuyển slide kèm thumbnail progress, Carousel phim thịnh hành, lưới phim mới cập nhật theo chuyên mục (Tất cả, Phim bộ, Phim lẻ, Hoạt hình, TV Shows), khu vực "Hôm nay xem gì" ngẫu nhiên, Phim chiếu rạp & Bảng xếp hạng Top 10 Sidebar.
- **Tìm kiếm trực tiếp (Live Search)**: Gợi ý phim tức thì với debounce 300ms.
- **Lọc & Phân loại nâng cao**: Lọc theo Loại phim, Thể loại, Quốc gia, Năm phát hành, Ngôn ngữ (Vietsub / Thuyết Minh / Lồng Tiếng), Sắp xếp và Phân trang đầy đủ.
- **Trang Chi tiết phim**: Poster, backdrop mờ, thông tin đầy đủ (đạo diễn, diễn viên, thời lượng, trạng thái, chất lượng, TMDB/IMDb rating), danh sách tập theo từng Server, Trailer và phim đề xuất.
- **Trình phát Video chuyên nghiệp (`hls.js`)**:
  - Hỗ trợ phát trực tiếp `.m3u8` với chọn chất lượng (Auto, 1080p, 720p...), tốc độ phát (0.5x - 2x), tua ±10s, phím tắt, toàn màn hình, tự động chuyển tập.
  - Chế độ chuyển nhanh sang **Embed Player dự phòng** nếu luồng M3U8 gặp sự cố.
  - Chế độ **Tắt đèn (Cinema Mode)** và **Phóng to khung hình**.
- **Tủ phim & Lịch sử xem (`localStorage`)**: Tự động lưu tập đang xem, mốc thời gian (hỗ trợ xem tiếp), danh sách phim yêu thích.

## Cài đặt & Chạy cục bộ

```bash
npm install
npm run dev
```

## Build Production

```bash
npm run build
npm run preview
```
