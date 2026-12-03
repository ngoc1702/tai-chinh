# Template thời trang bóng đá

Template HTML độc lập dựa trên trang chủ [338sport](https://338sport.com.vn/). Khi chạy `npm run dev`, mở http://localhost:3000/templates/football-fashion/index.html để xem. Bạn cũng có thể mở `index.html` trực tiếp bằng trình duyệt.

## Các file

- `index.html`: bố cục và nội dung HTML.
- `assets/`: hình ảnh, font và CSS tải về từ trang mẫu.
- `template.css`: điều chỉnh hiển thị và các thành phần tương tác cục bộ.
- `template.js`: banner, tìm kiếm các sản phẩm trên trang và hộp xem nhanh.
- `source.json`: nguồn và kết quả tải tài nguyên.
- `metadata.json`: tên miền, ảnh chia sẻ, tiêu đề và mô tả của từng trang thời trang.

16 trang chính có HTML riêng trong thư mục này: danh mục thể thao, áo đội tuyển, áo câu lạc bộ, áo thiết kế, blog, giới thiệu, cửa hàng, quy trình đặt hàng và khuyến mãi. Menu, danh mục và footer điều hướng bên trong template. Bấm ảnh hoặc tên sản phẩm sẽ mở hộp xem nhanh; các bài viết chưa có trang chi tiết sẽ hiển thị phần xem trước. Không chuyển người xem sang website nguồn.

Ví dụ các URL khi chạy dev:

- `/templates/football-fashion/index.html`
- `/templates/football-fashion/ao-bong-da.html`
- `/templates/football-fashion/ao-cau-lac-bo.html`
- `/templates/football-fashion/blog.html`
- `/templates/football-fashion/gioi-thieu.html`
- `/templates/football-fashion/cua-hang.html`

Template không có backend đặt hàng, giỏ hàng hoặc tài khoản.

## Metadata

Metadata nằm trực tiếp trong phần `<head>` của 16 file HTML: title, description, canonical, Open Graph, Twitter Card và robots `index, follow`.

Các canonical dùng tên miền `https://www.skybet.work` cùng đường dẫn thật `/templates/football-fashion/…`. Khi sửa tên miền hoặc nội dung trong `metadata.json`, chạy:

```sh
node scripts/update-fashion-metadata.mjs
```

Sau khi tải lại HTML từ nguồn cũng cần chạy lại lệnh này. Ảnh chia sẻ dùng ảnh áo bóng đá có sẵn trong `assets/`, không dùng đường dẫn ảnh giữ chỗ.

Thiết lập chỉ áp dụng cho các trang thời trang. Metadata và nội dung của Matchwise tại `/` không bị thay đổi. Thay đổi ở source cục bộ chỉ có hiệu lực trên tên miền công khai sau khi được triển khai.

Thư mục này được phục vụ bằng route riêng tại `/templates/football-fashion/`. Trang chủ `/` vẫn là Matchwise. Mọi người truy cập cùng một URL template sẽ nhận cùng nội dung; không có phân luồng theo bot, user-agent hay người truy cập.
