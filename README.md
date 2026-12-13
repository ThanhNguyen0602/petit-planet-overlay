# Petit Planet Overlay

Cửa sổ nhỏ trong suốt, luôn nằm trên game, đặt ở góc phải trên màn hình.

## ⬇ Tải về (Windows)

### [👉 Bấm vào đây để tải PetitPlanetOverlay.exe](https://github.com/ThanhNguyen0602/petit-planet-overlay/releases/latest/download/PetitPlanetOverlay.exe)

Tải xong mở ra là dùng ngay, không cần cài đặt. Các bản cũ xem ở trang [Releases](https://github.com/ThanhNguyen0602/petit-planet-overlay/releases).

Lần đầu mở, nếu Windows hiện **"Windows protected your PC"**: bấm **More info** → **Run anyway** (app chưa có chữ ký số nên Windows cảnh báo).

## Dành cho người phát triển: chạy từ mã nguồn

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
| Ctrl+Shift+W | Mở gameta.gg ngay trong overlay và phóng to cửa sổ |
| Ctrl+Shift+C | Quét nhận dạng sinh vật một lần |

Ngoài phím tắt, overlay có nút trên taskbar (bấm để thu nhỏ hoặc hiện lại) và icon 🪐 ở khay hệ thống (góc dưới bên phải, có thể nằm trong mũi tên ^). Bấm chuột phải vào icon ở khay để mở gameta, quét nhận dạng, bật xuyên chuột, đưa overlay về góc màn hình hoặc thoát.

Lưu ý: trong lúc overlay chạy, các phím tắt trên dùng cho toàn hệ thống, nên chúng không còn tác dụng trong app khác (ví dụ Ctrl+Shift+F trong VS Code). Nếu một app khác đã giữ phím trước, overlay sẽ hiện thanh cảnh báo màu đỏ.

## Nhận dạng sinh vật vừa bắt (📷)

1. **⚙ → Thu thập ảnh mẫu từ gameta**: app mở lần lượt các trang Cá, Côn trùng, Sinh vật bờ biển của gameta.gg trong khung web, rồi lưu ảnh thu nhỏ của từng loài vào `%APPDATA%/petit-planet-overlay/refs.json`. Ảnh chỉ lưu trên máy bạn, không đưa lên GitHub.
2. Bắt một con trong game. Khi bảng "bắt được" hiện ra, bấm **Chọn vùng quét** rồi kéo khung bao quanh hình sinh vật.
3. Bấm **📷** trên thanh tiêu đề để quét liên tục (2 lần/giây), hoặc nhấn **Ctrl+Shift+C** để quét một lần.

Nguyên lý: khi vùng quét đứng yên khoảng 1 giây và khác cảnh lần trước, app tách hình sinh vật khỏi nền, rồi so màu sắc (biểu đồ màu HSV), hình dáng (độ trùng khớp viền) và hoa văn (tương quan độ sáng) với ảnh mẫu. Có thử cả ảnh lật ngang.

- Độ giống từ ngưỡng trở lên (mặc định 82%) và vượt xa lựa chọn thứ hai: tự ghi, có nút Hoàn tác.
- Thấp hơn một chút: hỏi "Đây là con nào?" kèm 3 gợi ý.
- Thấp hẳn: bỏ qua, vì nhiều khả năng đó không phải bảng "bắt được".

Mỗi lần bạn chọn hoặc sửa, app lưu ảnh chụp thật trong game làm mẫu (tối đa 5 ảnh mỗi loài), nên càng dùng càng chính xác. Khi đang quét, overlay bị ẩn khỏi ảnh chụp màn hình để không lẫn vào vùng quét.
| Ctrl+Shift+Q | Thoát |

## Tính năng

- **Hôm nay:** checklist việc hằng ngày, tự reset theo giờ bạn chọn (mặc định 4:00). Có danh sách tặng quà & trò chuyện cho từng hàng xóm đã chuyển đến, sinh nhật trong 14 ngày tới và đếm ngược sự kiện/hạn chót.
- **🌐 Web:** nhúng gameta.gg/petit-planet/vi ngay trong overlay, có menu đi nhanh tới mọi mục (cá, côn trùng, bờ biển, hoa, lai tạo hoa, nội thất, trang phục, bản đồ Biển Sao, chợ mỗi ngày, mã quà, sự kiện, cây Luca...). Có nút phóng to cửa sổ, chỉnh cỡ chữ, back/forward, mở bằng trình duyệt. Bôi đen tên sinh vật trên trang rồi bấm **✓ Đánh dấu đã bắt** để ghi vào bộ sưu tập; chưa có thì app tự tạo mục mới, loại cá/côn trùng/bờ biển tự nhận theo trang đang mở. Link ra ngoài gameta sẽ mở bằng trình duyệt.
- **Hàng xóm:** đánh dấu đã chuyển đến và độ thân thiết (0–8).
- **Sinh vật:** đánh dấu đã bắt, lọc theo đã bắt/chưa bắt và theo loại, thanh tiến độ trên tiêu đề.
- **Bắt được giờ:** chọn mùa, giờ, thời tiết, vùng hiện tại trong game để xem những con chưa bắt đang xuất hiện.
- **Công thức / Hàng xóm:** bấm vào một mục để xem chi tiết (nguyên liệu, buff, quà yêu thích, sinh nhật, cách mời...).
- **Tra cứu nhanh:** gõ không dấu cũng được, tìm trên cả 3 loại dữ liệu cùng lúc.
- Thêm, sửa, ẩn mọi mục. Xuất/nhập JSON để sao lưu hoặc chia sẻ.
- Nhớ vị trí, kích thước và độ trong suốt của cửa sổ.

## Cập nhật dữ liệu khi game thay đổi

Dữ liệu game nằm ở `data/game-data.json`. App kèm sẵn một bản, và khi mở (sau đó mỗi 6 giờ) sẽ tải bản trên GitHub về:

```
https://raw.githubusercontent.com/ThanhNguyen0602/petit-planet-overlay/main/data/game-data.json
```

Để phát hành dữ liệu mới:

1. Sửa `data/game-data.json`: thêm, sửa sinh vật, món ăn, hàng xóm.
2. **Tăng `version`** thêm 1 và sửa ngày ở `updated`. App chỉ tải về khi `version` lớn hơn bản đang dùng.
3. Commit và push lên nhánh `main`. Có thể sửa trực tiếp trên web GitHub.

Quy tắc ID:

- Mỗi mục có `id` cố định dạng `c-ten-sinh-vat`, `r-ten-mon`, `n-ten-hang-xom`.
- **Không đổi ID của mục đã phát hành**, vì tiến độ "đã bắt", độ thân thiết... được lưu theo ID. Muốn đổi tên hiển thị thì chỉ sửa `name`.
- `legacyIds` dùng để chuyển dữ liệu từ bản đầu tiên, đừng xóa.

Trong app: vào ⚙, mục *Dữ liệu game*, bấm **Kiểm tra cập nhật** để tải ngay.

Cập nhật code app (tính năng mới) thì kéo code mới về và chạy lại `npm install` rồi `npm start`, hoặc build lại file .exe.

## Lưu ý

- Game phải chạy ở chế độ **Borderless** hoặc **Windowed**. Ở chế độ Fullscreen độc quyền, game sẽ che mất overlay.
- App không đọc bộ nhớ, không can thiệp vào game. Mọi dữ liệu do bạn nhập hoặc có sẵn trong app.
- Dữ liệu gốc (`data/game-data.json`) tổng hợp từ gameta.gg và các wiki cộng đồng vào tháng 12/2026. Có đủ tên tiếng Việt (theo gameta.gg) của 139 cá, 96 côn trùng, 82 sinh vật bờ biển; mùa/giờ/nơi sống mới đầy đủ cho 57 loài cá. 31 công thức, 15 hàng xóm/NPC.
- Dữ liệu cá nhân được lưu ở `%APPDATA%/petit-planet-overlay/overlay-state.json`. Nếu không lưu được, overlay sẽ hiện cảnh báo màu đỏ.
- Chỉ chạy được một overlay cùng lúc: mở file .exe lần nữa sẽ hiện lại overlay đang chạy.
