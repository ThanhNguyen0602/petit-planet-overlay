# Petit Planet Overlay

Cửa sổ nhỏ trong suốt, luôn nằm trên game, đặt ở góc phải trên màn hình.

## Chạy thử

Cần cài Node.js 18 trở lên.

```bash
npm install
npm start
```

## Đóng gói thành file .exe chạy trực tiếp (không cần cài)

```bash
npm run build
```

File nằm trong thư mục `dist/`.

## Phím tắt

| Phím | Chức năng |
| --- | --- |
| Ctrl+Shift+O | Ẩn/hiện overlay |
| Ctrl+Shift+F | Tra cứu nhanh (tự tắt xuyên chuột) |
| Ctrl+Shift+L | Bật/tắt xuyên chuột (click đi thẳng xuống game) |
| Ctrl+Shift+Q | Thoát |

Ngoài phím tắt, overlay có nút trên taskbar (bấm để thu nhỏ hoặc hiện lại) và icon 🪐 ở khay hệ thống (góc dưới bên phải, có thể nằm trong mũi tên ^). Bấm chuột phải vào icon ở khay để bật xuyên chuột, đưa overlay về góc màn hình hoặc thoát.

Lưu ý: trong lúc overlay chạy, các phím tắt trên dùng cho toàn hệ thống, nên chúng không còn tác dụng trong app khác (ví dụ Ctrl+Shift+F trong VS Code). Nếu một app khác đã giữ phím trước, overlay sẽ hiện thanh cảnh báo màu đỏ.

## Tính năng

- **Sinh vật:** đánh dấu đã bắt, lọc theo đã bắt/chưa bắt và theo loại, thanh tiến độ trên tiêu đề.
- **Bắt được giờ:** chọn mùa, giờ, thời tiết, vùng hiện tại trong game để xem những con chưa bắt đang xuất hiện.
- **Công thức / Hàng xóm:** bấm vào một mục để xem chi tiết (nguyên liệu, buff, quà yêu thích, sinh nhật, cách mời...).
- **Tra cứu nhanh:** gõ không dấu cũng được, tìm trên cả 3 loại dữ liệu cùng lúc.
- Thêm, sửa, ẩn mọi mục. Xuất/nhập JSON để sao lưu hoặc chia sẻ.
- Nhớ vị trí, kích thước và độ trong suốt của cửa sổ.
- Giao diện và dữ liệu bằng tiếng Việt. Tên riêng trong game (tên cá, món ăn, nhân vật, vật phẩm, vùng) giữ nguyên tiếng Anh để dễ đối chiếu. Tra cứu được cả bằng tiếng Việt lẫn tiếng Anh, ví dụ gõ "lò nướng" hoặc "Oven" đều ra.
- Khi thêm/sửa sinh vật, ô Mùa nhận cả Xuân, Hạ, Thu, Đông, Quanh năm (có hoặc không dấu).

## Lưu ý

- Game phải chạy ở chế độ **Borderless** hoặc **Windowed**. Ở chế độ Fullscreen độc quyền, game sẽ che mất overlay.
- App không đọc bộ nhớ, không can thiệp vào game. Mọi dữ liệu do bạn nhập hoặc có sẵn trong app.
- Dữ liệu gốc (`renderer/seed.js`) tổng hợp từ các wiki cộng đồng vào tháng 12/2026. Hiện có 57 loài cá, 31 công thức và 15 hàng xóm/NPC, chưa đủ toàn bộ game. Côn trùng chưa có sẵn, bạn thêm qua nút **+ Thêm**.
- Dữ liệu cá nhân được lưu ở `%APPDATA%/petit-planet-overlay/overlay-state.json`. Nếu không lưu được, overlay sẽ hiện cảnh báo màu đỏ.
- Chỉ chạy được một overlay cùng lúc: mở file .exe lần nữa sẽ hiện lại overlay đang chạy.
- Khi thêm dữ liệu gốc mới vào `renderer/seed.js`, hãy thêm vào **cuối** mỗi danh sách (xem chú thích đầu file).
