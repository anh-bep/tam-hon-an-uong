# Tâm hồn ăn uống 🦦

App tủ lạnh, thực đơn tuần và danh sách đi chợ của nhà mình. Cài được lên màn hình chính iPhone và Android.

## Cách đưa app lên mạng (làm 1 lần)

### Bước 1 – Tạo bảng dữ liệu trên Supabase
1. Vào supabase.com, mở project `app-maker`.
2. Menu trái bấm **SQL Editor** rồi chọn **New query**.
3. Mở file `supabase.sql`, copy toàn bộ nội dung, dán vào, bấm **Run**. Thấy chữ "Success" là xong.

### Bước 2 – Cho phép đăng nhập bằng email
1. Vào **Authentication → URL Configuration**.
   - **Site URL**: `https://anh-bep.github.io/tam-hon-an-uong/`
   - **Redirect URLs**, bấm Add URL: `https://anh-bep.github.io/tam-hon-an-uong/**`
2. Không cần sửa mẫu email (gói miễn phí không cho sửa). Khi đăng nhập trên iPhone: mở email, **nhấn giữ** chữ "Sign in" → **Sao chép liên kết** → dán vào app. Không bấm vào link, vì link sẽ mở ra Safari chứ không mở vào app đã cài.

### Bước 3 – Đưa code lên GitHub Pages
1. Vào github.com, bấm **+ → New repository**. Đặt tên `tam-hon-an-uong`, chọn **Public**, bấm **Create repository**.
2. Trong repo mới, bấm **uploading an existing file**. Giải nén file zip, chọn **tất cả** file (không có thư mục con) để tải lên, rồi bấm **Commit changes**.
3. Vào **Settings → Pages**. Ở mục Source chọn **Deploy from a branch**, branch **main**, thư mục **/(root)**, bấm **Save**.
4. Đợi 1–2 phút, app sẽ có ở: https://anh-bep.github.io/tam-hon-an-uong/

## Cài lên điện thoại
- **iPhone**: mở link bằng **Safari**, bấm nút Chia sẻ ⬆️, chọn **Thêm vào MH chính**.
- **Android**: mở link bằng **Chrome**, bấm ⋮, chọn **Cài đặt ứng dụng** (hoặc **Thêm vào màn hình chính**).

## Dùng chung với chồng/vợ
1. Mở app, bấm ⚙️ → **Đăng nhập bằng email**, nhập mã trong email.
2. Bấm **Tạo nhà**. App sẽ hiện **mã mời** gồm 6 ký tự.
3. Người kia cài app, đăng nhập bằng email của họ, rồi nhập mã mời. Cách khác: vào ⚙️ → **Thành viên & mời**, nhập email của họ. Họ chỉ cần đăng nhập đúng email đó là tự vào nhà.

## Lưu ý
- Email đăng nhập miễn phí của Supabase chỉ gửi được vài email mỗi giờ. Nếu báo "gửi nhiều quá" thì đợi khoảng 1 tiếng rồi thử lại.
- Repo để Public nên code và danh sách công thức xem được công khai. Còn dữ liệu tủ lạnh và thực đơn nằm trên Supabase, chỉ người trong nhà xem được.
- Mất mạng vẫn dùng được bình thường, có mạng lại app tự đồng bộ.
- Nên thỉnh thoảng sao lưu: ⚙️ → **Xuất file JSON**.

## Cấu trúc file
| File | Là gì |
|---|---|
| `index.html` | Trang chính + hình vẽ linh vật |
| `styles.css` | Giao diện (theo STYLE.md) |
| `app.js` | Toàn bộ chức năng |
| `data.js` | 32 món từ Notion + 40 món cơm nhà |
| `config.js` | Địa chỉ Supabase + publishable key |
| `sw.js`, `manifest.webmanifest`, các file `.png` | Để cài lên điện thoại và dùng khi mất mạng |
| `supabase.sql` | Bảng dữ liệu + bảo mật (dán vào SQL Editor) |
| `STYLE.md` | Quy tắc giao diện |
