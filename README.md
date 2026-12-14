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
| Ctrl+Shift+C | Quét nhận dạng (đọc tên) một lần |

Ngoài phím tắt, overlay có nút trên taskbar (bấm để thu nhỏ hoặc hiện lại) và icon 🪐 ở khay hệ thống (góc dưới bên phải, có thể nằm trong mũi tên ^). Bấm chuột phải vào icon ở khay để mở gameta, quét nhận dạng, bật xuyên chuột, đưa overlay về góc màn hình hoặc thoát.

Lưu ý: trong lúc overlay chạy, các phím tắt trên dùng cho toàn hệ thống, nên chúng không còn tác dụng trong app khác (ví dụ Ctrl+Shift+F trong VS Code). Nếu một app khác đã giữ phím trước, overlay sẽ hiện thanh cảnh báo màu đỏ.

## Nhận dạng sinh vật vừa nhặt (📷)

Có hai cách, chọn trong ⚙:

### Đọc tên (mặc định, khuyên dùng)

Game hiện thông báo nhặt đồ ở cột bên trái giữa màn hình, ví dụ "Tôm Sú Vằn" kèm biểu tượng. App đọc dòng tên đó bằng OCR (Tesseract, tiếng Việt, chạy ngay trên máy, không cần mạng) rồi so với 317 tên sinh vật.

1. Bấm **📷** trên thanh tiêu đề để quét liên tục, hoặc nhấn **Ctrl+Shift+C** ngay khi thông báo hiện ra để quét một lần.
2. Vùng quét mặc định là cột bên trái, giữa màn hình. Nếu không ra, vào ⚙ → **Chọn vùng quét** và kéo khung quanh chỗ thông báo hiện trên PC (chừa rộng cho vài dòng).

Cách hoạt động:

- **Phát hiện:** quét 2 lần mỗi giây. App chỉ đọc khi vùng quét có chữ trắng, đứng yên khoảng 1 giây, và phần chữ khác lần đọc trước. Nhờ vậy thông báo còn trên màn hình không bị ghi hai lần, còn nhặt lại cùng món sau đó vẫn nhận ra.
- **Đọc chữ:** OCR ảnh gốc phóng to. Nếu không khớp, đọc lại ảnh đã tách riêng chữ trắng.
- **So khớp mờ:** bỏ dấu, bỏ ký tự rác do biểu tượng, thử từng đoạn từ trong dòng và trừ điểm cho từ thừa.
- **Kết quả:**
  - Độ giống từ 85% trở lên: tự ghi, có nút Hoàn tác.
  - Từ 60% đến 85%: hỏi "Có phải là…" kèm 3 gợi ý. Khi bạn chọn, app nhớ cách đọc sai đó để lần sau khớp thẳng.
  - Dưới 60% (gỗ, quặng, hoa…): chỉ ghi vào "Vừa nhặt gần đây".

### So hình

1. ⚙ → **Thu thập ảnh mẫu từ gameta**: app mở các trang Cá, Côn trùng, Sinh vật bờ biển trên gameta.gg và lưu ảnh nhỏ của từng loài vào `%APPDATA%/petit-planet-overlay/refs.json`. Ảnh chỉ lưu trên máy bạn, không đưa lên GitHub.
2. Bấm **Chọn vùng quét** và kéo khung quanh hình sinh vật trong thông báo.
3. App so màu sắc, hình dáng, hoa văn với ảnh mẫu. Mỗi lần bạn xác nhận, app học thêm ảnh thật trong game (tối đa 5 ảnh mỗi loài).

Khi đang quét, overlay bị ẩn khỏi ảnh chụp màn hình để không lẫn vào vùng quét. App chỉ đọc hình trên màn hình, không đọc bộ nhớ hay can thiệp vào game.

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
2. Chạy **một lệnh**:

   ```bash
   npm run data:release
   ```

   Lệnh này kiểm tra file (cú pháp JSON, ID trùng, mục đã phát hành bị xoá hoặc đổi ID, giá trị `time`/`seasons`/`weather`/`type`/`category` sai), tự tăng `version`, ghi ngày vào `updated`, rồi commit và push lên `main`. Nếu có lỗi, nó dừng lại và không phát hành gì.

   - `npm run data:check`: chỉ kiểm tra, không sửa file, không commit.
   - `npm run data:release -- --no-push`: commit nhưng chưa push.
   - `npm run data:release -- -m "Thêm cá mùa Thu"`: đặt nội dung commit.

Nếu sửa trực tiếp trên web GitHub thì phải tự **tăng `version`** thêm 1. App chỉ tải về khi `version` lớn hơn bản đang dùng.

Quy tắc ID:

- Mỗi mục có `id` cố định dạng `c-ten-sinh-vat`, `r-ten-mon`, `n-ten-hang-xom`.
- **Không đổi ID của mục đã phát hành**, vì tiến độ "đã bắt", độ thân thiết... được lưu theo ID. Muốn đổi tên hiển thị thì chỉ sửa `name`.
- `legacyIds` dùng để chuyển dữ liệu từ bản đầu tiên, đừng xóa.

Trong app: bấm nút **⟳** trên thanh tiêu đề (hoặc chuột phải icon ở khay → **Cập nhật dữ liệu game**, hoặc ⚙ → *Dữ liệu game* → **Kiểm tra cập nhật**) để tải ngay. App báo kết quả ngay dưới thanh tiêu đề và vẽ lại dữ liệu mới, không cần mở lại app.

Cập nhật code app (tính năng mới) thì kéo code mới về và chạy lại `npm install` rồi `npm start`, hoặc build lại file .exe.

## Lưu ý

- Game phải chạy ở chế độ **Borderless** hoặc **Windowed**. Ở chế độ Fullscreen độc quyền, game sẽ che mất overlay.
- App không đọc bộ nhớ, không can thiệp vào game. Mọi dữ liệu do bạn nhập hoặc có sẵn trong app.
- Dữ liệu gốc (`data/game-data.json`) tổng hợp từ gameta.gg và các wiki cộng đồng vào tháng 12/2026. Có đủ tên tiếng Việt (theo gameta.gg) của 139 cá, 96 côn trùng, 82 sinh vật bờ biển; mùa/giờ/nơi sống mới đầy đủ cho 57 loài cá. 31 công thức, 15 hàng xóm/NPC.
- Dữ liệu cá nhân được lưu ở `%APPDATA%/petit-planet-overlay/overlay-state.json`. Nếu không lưu được, overlay sẽ hiện cảnh báo màu đỏ.
- Chỉ chạy được một overlay cùng lúc: mở file .exe lần nữa sẽ hiện lại overlay đang chạy.
