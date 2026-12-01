# STYLE.md – Tâm hồn ăn uống

Mọi lần sửa app phải đọc và theo đúng file này.

## Cảm giác
Thế giới đại dương mơ màng, ngọt ngào, hơi tếu. Mọi thứ tròn mềm như cục bột, không góc nhọn, không viền đen. Lấy cảm hứng từ ảnh mẫu công chúa gửi (cảnh biển xanh tím, mây trắng, vỏ sò, bong bóng).

## Bảng màu
| Vai trò | Mã |
|---|---|
| Nền chuyển màu (trên → dưới) | `#5E95EC` → `#7EA6F0` → `#93ABEA` → `#8C9CDD` |
| Thanh trên cùng | `#689CEE` → `#82AAF0` (hơi trong) |
| Xanh đậm (nút phụ, số lượng) | `#3F5DB0` |
| Xanh đêm (tiêu đề, chữ trên thanh trên) | `#1F2C66` |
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
- Tiêu đề trang 30px. Tiêu đề thẻ 20px.
- Theo yêu cầu công chúa (01/12/2026): trong các dòng danh sách: **tên món 14px** (đậm 700), **số lượng 12px**, ghi chú 12px, nhãn nhỏ 11px; chữ trên nút và chip (Thêm đồ, Dán danh sách, bộ lọc) **13px**. Số lượng **không in đậm** (Nunito 400).
- Ô nhập liệu giữ 16px (nhỏ hơn thì iPhone tự phóng to màn hình khi gõ).
- Khoảng cách gọn: thẻ cách nhau 8px, dòng danh sách đệm 6px, nút cao 38px, chip cao 34px.
- Thanh tab dưới cao ~54px, sát đáy (chỉ chừa phần thanh home iPhone bớt 18px).

## Hình khối
- Bo góc: thẻ 24px, bảng trượt 28px, ô nhập 16px, nút tròn hoàn toàn (999px).
- Bóng đổ: `0 6px 18px rgba(43,58,120,.14)`.
- Nút cao tối thiểu 44–56px, bấm được bằng một tay.
- Thanh tab dưới cùng trắng, bo 26px phía trên, chừa vùng thanh home iPhone (`env(safe-area-inset-bottom)`); thanh trên chừa tai thỏ.
- Trang trí: bong bóng nổi chậm phía sau (tắt khi máy bật "giảm chuyển động").

## Linh vật & hình
| Linh vật | Dùng ở | Nguồn |
|---|---|---|
| Hải cẩu trắng vẫy tay (`seal.png`, `#m-seal`) | Logo, tab Tủ nhà, icon app | Hình công chúa gửi (27/11/2026), đã tách nền |
| 4 chim cánh cụt đội mũ xanh (`peng1–4.png`: cầm bản đồ, vẫy tay, cầm điện thoại, ôm quà) | Đứng trên đáy cát của cảnh biển (điện thoại: 2 con; màn hình rộng: 4 con) | Hình công chúa gửi (27/11/2026), đã tách nền |
| Nàng tiên cá tóc cam, đuôi ngọc (`mermaid.png`, `#m-mermaid`) | Tab Công thức | Hình công chúa gửi (27/11/2026), đã tách nền |
| Vỏ sò ngọc trai + san hô (`pearl.png`, `#m-pearl`) | Nút "Hôm nay nấu gì?", bảng gợi ý món, icon app | Hình công chúa gửi (27/11/2026), đã tách nền |
| Rái cá ôm sao biển (`#m-otter`) | Tab Lịch | Vẽ SVG |
| Cá mập con xách giỏ rau (`#m-shark`) | Tab Đi chợ | Vẽ SVG |

Icon app: nền xanh chuyển màu có tia nắng, bong bóng, cát; vỏ ngọc trai bên phải, hải cẩu trắng vẫy tay bên trái, cá cam bơi phía trên, sao biển góc dưới.

Cảnh biển phía sau (cố định, không bấm được): tia nắng mờ, bong bóng nổi, 3 con cá bơi ngang (cam `#FFB86B`, hồng `#F49AC1`, ngọc `#7EDCF0`), đáy cát `#FBE7C2`→`#EBC98F` với rong biển xanh đung đưa, san hô đỏ `#F2735E` và tím `#B26BC8`, sao biển cam/hồng/ngọc, vỏ sò hồng/tím. Tắt chuyển động khi máy bật "giảm chuyển động".

Các linh vật vẽ có chuyển màu nhẹ, mắt có chấm sáng trắng. Mặt linh vật: 2 chấm mắt `#22305E`, má hồng `#F49A8E` mờ 70%, miệng 1 nét cong.

## Ngôn ngữ & định dạng
- Giao diện tiếng Việt, xưng "em" với người dùng ở các câu thông báo.
- Ngày `dd/mm/yyyy`, tuần bắt đầu thứ Hai. Tiền VNĐ. Số thập phân dùng dấu phẩy (0,5 kg).
- Loại món: Mặn (hồng), Canh (ngọc), Rau (xanh lá), Khác (tím nhạt).
