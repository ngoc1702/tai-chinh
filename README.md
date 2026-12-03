# Matchwise HTML copy

Bản sao giao diện công khai của https://1cwinzz.com, chạy trong dự án Next.js hiện tại. HTML, CSS, font, ảnh và SVG được lưu cục bộ để giữ giao diện gốc trên desktop và mobile.

## Chạy dự án

```sh
npm ci
npm run dev
```

Mở http://localhost:3000. Để chạy production:

Template thời trang bóng đá xem riêng tại http://localhost:3000/templates/football-fashion/index.html. Trang chủ vẫn là Matchwise.

```sh
npm run build
npm start
```

## Nội dung

- `content/matchwise/pages/index.html`: HTML trang chủ, có thể sửa trực tiếp.
- `content/matchwise/pages/`: 439 trang HTML công khai, bao gồm bài viết, trận đấu, áo đấu, chuyên mục và trang thông tin.
- `public/matchwise/`: CSS, JavaScript, font, hình ảnh, biểu tượng gốc và favicon cục bộ.
- `app/[[...slug]]/route.ts`: phục vụ tài liệu HTML đầy đủ tại URL gốc, tìm kiếm cục bộ và bộ lọc áo đấu.
- `content/matchwise/source.json`: nguồn, thời điểm tải và kết quả tải tài nguyên.

Các liên kết nội bộ trỏ về dự án cục bộ. Menu mobile, bộ lọc môn thể thao và định dạng odds sử dụng JavaScript của giao diện gốc. Font và hình ảnh không cần kết nối tới website nguồn khi xem.

Đây là bản chụp HTML của nội dung công khai; lịch trận và số liệu không tự cập nhật. Đăng nhập, tạo tài khoản, đăng tip và đánh giá cần backend WordPress, chưa được triển khai. Nút đăng nhập mở trang thông báo cục bộ. Các liên kết tham khảo bên ngoài vẫn giữ nguyên.

## Tải lại từ nguồn

```sh
node scripts/mirror-site.mjs
```

Script đọc sitemap, tải trang công khai và tài nguyên, chuyển URL sang cục bộ, bỏ script theo dõi và ghi các chỉ mục. Cache tạm nằm trong `.clone-source/` (không đưa vào Git). Chạy lại sẽ ghi đè các HTML đã chỉnh sửa; đổi tên hoặc sao lưu file cần giữ trước khi chạy. Xóa cache nếu muốn lấy nội dung mới từ nguồn.
