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

## Kiểm tra phân phối và log

Hai giao diện dùng URL riêng: Matchwise tại `/`, cửa hàng tại `/templates/football-fashion/index.html`. Không chọn giao diện theo bot, IP, ngôn ngữ hoặc nguồn truy cập. HTML và metadata nằm trong các file HTML do route trả trực tiếp; metadata trong `app/layout.tsx` không ghi đè các tài liệu này.

HTML, chuyển hướng và lỗi dùng `Cache-Control: no-store`, kèm chỉ thị không lưu cache CDN. Tài nguyên template vẫn dùng `no-cache` để trình duyệt phải kiểm tra lại trước khi dùng bản đã lưu.

Mỗi phản hồi GET/HEAD của hai route có `X-Request-ID`. HTML, chuyển hướng và lỗi ghi một dòng JSON vào console gồm `event`, `route`, `requestId`, `status`, `durationMs`. Trên Vercel, dùng Runtime Logs để tra mã request này. Lỗi bất ngờ ghi `request_error` và trả 500 chung; không ghi IP, cookie, user-agent, URL hoặc nội dung tìm kiếm. Không có tác vụ theo dõi tự động hay cảnh báo bên ngoài được tạo.

```sh
npm test
npm run check:delivery
npm run check:delivery -- https://www.skybet.work
```

`npm test` dùng khả năng đọc TypeScript tích hợp của Node.js 22.18+; đã kiểm tra bằng Node.js 24. Lệnh kiểm tra phân phối cần website đang chạy. Lệnh thứ ba dùng sau khi deploy bản cập nhật: kiểm tra 20 trang, đối chiếu HTML giữa hai ngôn ngữ và AdsBot, metadata cửa hàng, CSP, cache, tài nguyên, chuyển hướng, 404 và tìm kiếm. Các trang được kiểm tra phải trả cùng HTML ở mọi profile; bộ kiểm thử không thay đổi cách website phân phối nội dung.

Bộ kiểm thử cũng kiểm tra mô tả trang chủ, một H1 cho mỗi trang cửa hàng, GET/HEAD, `/robots.txt` và `/sitemap.xml`. Sitemap liệt kê cả 439 trang Matchwise và 16 trang cửa hàng đang được phục vụ. Việc các kiểm tra kỹ thuật đạt không xác nhận website đã được Google lập chỉ mục hoặc quảng cáo đã được duyệt.

## Tải lại từ nguồn

```sh
node scripts/mirror-site.mjs
```

Script đọc sitemap, tải trang công khai và tài nguyên, chuyển URL sang cục bộ, bỏ script theo dõi và ghi các chỉ mục. Cache tạm nằm trong `.clone-source/` (không đưa vào Git). Chạy lại sẽ ghi đè các HTML đã chỉnh sửa; đổi tên hoặc sao lưu file cần giữ trước khi chạy. Xóa cache nếu muốn lấy nội dung mới từ nguồn.
