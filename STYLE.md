# STYLE.md – Tâm hồn ăn uống

Mọi lần sửa app phải đọc và theo đúng file này.

## Cảm giác
Thế giới đại dương mơ màng, ngọt ngào, hơi tếu. Mọi thứ tròn mềm như cục bột, không góc nhọn, không viền đen. Lấy cảm hứng từ ảnh mẫu công chúa gửi (cảnh biển xanh tím, mây trắng, vỏ sò, bong bóng).

## Bảng màu
| Vai trò | Mã |
|---|---|
| Nền trên (trời) | `#B4C8F2` |
| Nền chính (biển periwinkle) | `#8FA3DC` |
| Xanh đậm (nút phụ, số lượng) | `#4E62AE` |
| Xanh đêm (tiêu đề) | `#2B3A78` |
| Chữ chính | `#22305E` |
| Chữ phụ | `#4A5585` / `#6B76A0` |
| Thẻ | `#FFFFFF` |
| Bọt biển (nền nhạt) | `#F4F6FF` |
| Đường kẻ | `#DCE3F7` |
| Hồng san hô (nút chính) | `#F49A8E`, chữ trên nút `#3A1410` |
| Vàng nắng (nút nổi, nhấn) | `#F7D46A`, chữ `#2B3A78` |
| Xanh ngọc | `#9FDDEB` |
| Da đào | `#F6D8B6` |
| Nâu rái cá | `#A97B57` |
| Đỏ tim (cảnh báo) | `#E5484D` |
| Đủ đồ / ổn | nền `#E3F6EA`, chữ `#1F6B42` |
| Thiếu ít | nền `#FFF1D6`, chữ `#8A5A00` |
| Thiếu nhiều / hết hạn | nền `#FDE6E4`, chữ `#A3221B` |

Quy tắc tương phản: chữ dài luôn là xanh than `#22305E` trên thẻ trắng. Chữ trắng chỉ dùng cho tiêu đề lớn đặt trên nền xanh, có bóng chữ nhẹ.

## Font
- Tiêu đề: **Baloo 2** (600/800)
- Nội dung: **Nunito** (600–900)
- Cỡ chữ tối thiểu 16px (nhãn phụ 13–15px, chỉ cho chú thích ngắn). Tiêu đề trang 30px.

## Hình khối
- Bo góc: thẻ 24px, bảng trượt 28px, ô nhập 16px, nút tròn hoàn toàn (999px).
- Bóng đổ: `0 6px 18px rgba(43,58,120,.14)`.
- Nút cao tối thiểu 44–56px, bấm được bằng một tay.
- Thanh tab dưới cùng trắng, bo 26px phía trên, chừa vùng thanh home iPhone (`env(safe-area-inset-bottom)`); thanh trên chừa tai thỏ.
- Trang trí: bong bóng nổi chậm phía sau (tắt khi máy bật "giảm chuyển động").

## Linh vật (vẽ riêng bằng SVG trong index.html, không chép nhân vật có sẵn)
| Linh vật | Dùng ở |
|---|---|
| Hải cẩu xám trắng (`#m-seal`) | Tab Tủ nhà |
| Nàng tiên cá đầu đào, đuôi ngọc, kẹp sao biển (`#m-mermaid`) | Tab Công thức |
| Rái cá ôm ngọc trai (`#m-otter`) | Tab Lịch, logo, icon app |
| Cá mập con xách giỏ (`#m-shark`) | Tab Đi chợ |
| Ngọc trai trong vỏ sò (`#m-pearl`) | Nút nổi "Hôm nay nấu gì?" |
| San hô hồng (`#m-coral`) | Bảng gợi ý món |

Mặt linh vật: 2 chấm mắt `#22305E`, má hồng `#F49A8E` mờ 70%, miệng 1 nét cong.

## Ngôn ngữ & định dạng
- Giao diện tiếng Việt, xưng "em" với người dùng ở các câu thông báo.
- Ngày `dd/mm/yyyy`, tuần bắt đầu thứ Hai. Tiền VNĐ. Số thập phân dùng dấu phẩy (0,5 kg).
- Loại món: Mặn (hồng), Canh (ngọc), Rau (xanh lá), Khác (tím nhạt).
