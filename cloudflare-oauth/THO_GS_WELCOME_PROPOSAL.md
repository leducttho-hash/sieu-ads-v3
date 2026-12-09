# Đề xuất lời chào GS MESS của Thọ · 09/12/2026

Trạng thái: phương án để xem xét, CHƯA áp dụng thay đổi cách gán hoặc nội dung lời chào. Lượt hiện tại chỉ thiết lập Page 3 môn sang Page ID 728323133706364.

## Cách chọn mẫu

Giữ nguyên thư viện mẫu hiện có. Với riêng Thọ / kho GIA SƯ TOÁN - KHTN / MESS, đề xuất đổi bảng “Gán mẫu cho Page” thành “Gán mẫu theo loại Page”. Mỗi loại chọn một mẫu bằng dropdown, có thể mở xem trước/sửa mẫu. Một mẫu dùng cho nhiều loại được.

| Loại Page của dòng Daily | Mẫu đề xuất |
|---|---|
| Page 3 môn | GS 3 môn |
| Toán KHTN Page chung | GS 3 môn |
| Page Toán 1 kèm 1 | GS Toán 1 kèm 1 |
| Page Toán - KHTN 1 kèm 1 | GS Toán - KHTN 1 kèm 1 |
| Page Toán | GS Toán tổng quát |

Bốn mẫu cho năm loại. Loại Page Toán - KHTN 1 kèm 1 chưa có trong bộ clone ban đầu; cần thêm riêng khi triển khai phương án, với danh sách Page được phép xác định rõ theo cấu hình đã chốt.

Khi xuất: kiểm tra Page Facebook được chọn còn thuộc loại Page đó → lấy mẫu đã gán cho đúng type ID của dòng → xuất Page Welcome Message. Cùng Page Facebook, loại khác nhau có thể cho lời chào khác nhau.

Cột Page trong kho là bằng chứng loại. K1/GM/GMK1 giữ vai trò nhận diện mã/sản phẩm; không thêm bộ luật dò hậu tố để đoán mẫu. GM có thể xuất hiện ở hai loại Page nhưng cả hai đều dùng GS 3 môn.

Nếu loại chưa được chọn, không còn hoạt động, không thuộc Page đã chọn hoặc chưa có mẫu hợp lệ: hiện cảnh báo ngay tại dòng và yêu cầu chọn, không âm thầm quay về mẫu 1 kèm 1 của Page. Title quảng cáo tiếp tục theo cơ chế loại Page hiện có, độc lập với lời chào.

## Nội dung dự thảo

Dựa theo file người dùng gửi. Giữ biến `{{user_first_name}}` đang dùng trong template thay cho tên khách minh họa “ĐôLa”. Phần “Câu hỏi và câu trả lời” được cấu hình thành ba nút gợi ý, không chèn nguyên nhãn này vào đoạn chào.

### GS 3 môn

Chào ba mẹ {{user_first_name}}! Lớp Gia Sư 3 môn Toán - Tiếng Anh - KHTN:
✨ Lộ trình cá nhân hóa - Giáo trình bám sát SGK của Bộ
✨ Giáo viên chuyên môn cao - Cam kết đầu ra bằng văn bản
👉 Ba mẹ đăng ký cho con tham gia vui lòng để lại SĐT. Nếu chưa tiện nghe máy, ba mẹ để lại số Zalo để thầy cô hỗ trợ nhé!

Nút gợi ý:
- Khóa gia sư Toán
- Khóa gia sư KHTN
- Khóa gia sư Tiếng Anh

### GS Toán 1 kèm 1

VUIHOC xin chào ba mẹ {{user_first_name}},
Lớp Gia sư Toán 1 kèm 1 tại VUIHOC – Chương trình học cá nhân hóa giúp con tiến bộ nhanh.
👉 Học 1 thầy/cô kèm 1 học sinh
👉 Giáo trình chuẩn SGK của Bộ
👉 Cam kết đầu ra
📌 Ba mẹ vui lòng để lại SĐT để thầy cô hỗ trợ kiểm tra học lực miễn phí nhé!

Nút gợi ý:
- Tư vấn lớp Gia sư Toán 1 kèm 1
- Đăng ký kiểm tra học lực miễn phí Gia sư Toán 1 kèm 1
- Học phí Gia sư Toán 1 kèm 1 và ưu đãi

### GS Toán - KHTN 1 kèm 1

VUIHOC xin chào ba mẹ {{user_first_name}}!
Lớp Gia sư Toán - KHTN 1 kèm 1 tại VUIHOC – Chương trình học cá nhân hóa giúp con tiến bộ nhanh.
👉 Học 1 thầy/cô kèm 1 học sinh
👉 Giáo trình chuẩn SGK của Bộ
👉 Cam kết đầu ra
📌 Ba mẹ vui lòng để lại SĐT để thầy cô hỗ trợ kiểm tra học lực miễn phí nhé!

Nút gợi ý:
- Tư vấn lớp Gia sư Toán - KHTN 1 kèm 1
- Đăng ký kiểm tra học lực miễn phí Gia sư Toán - KHTN 1 kèm 1
- Học phí Gia sư Toán - KHTN 1 kèm 1 và ưu đãi

### GS Toán tổng quát

VUIHOC xin chào ba mẹ {{user_first_name}}!
Lớp Gia sư Toán Online tại VUIHOC:
👉 Giáo trình chuẩn SGK của Bộ
👉 Cam kết đầu ra
📌 Ba mẹ vui lòng để lại SĐT để thầy cô hỗ trợ con tham gia kiểm tra học lực miễn phí nhé!

Nút gợi ý:
- Tư vấn lộ trình học cá nhân hóa cho con
- Đăng ký kiểm tra học lực miễn phí
- Học phí và ưu đãi

Bản đề xuất rút gọn câu “hơn 91% phụ huynh Việt Nam…” do file chưa kèm nguồn của tỷ lệ này. Chỉ là nội dung dự thảo, không thay nội dung đang chạy.

## Phạm vi nếu được triển khai

- Chỉ Thọ / GS / MESS; My/Huyền và Thọ THCS/MOET giữ nguyên cách gán.
- Không thêm API, quyền Google hay thay cách lấy Kho.
- Giữ các mẫu/assignments cũ trong bản sao cấu hình; không mất chỉnh sửa sau reload, backup/restore hoặc đổi scope.
- Không thay ngân sách, tệp, nội dung quảng cáo, media, mã/campaign owner THOLD, Title hoặc logic Scale.

## Nghiệm thu dự kiến

Cùng một Page dùng hai loại phải xuất được hai lời chào khác nhau. Hai loại 3 môn phải dùng cùng mẫu; các nút gợi ý và biến tên khách giữ nguyên trong XLSX. Kiểm tra thiếu loại/mẫu, đổi Page, lưu/sửa mẫu, tải lại, backup/restore và chuyển qua lại giữa các hồ sơ. Đối chiếu byte dữ liệu của các scope ngoài phạm vi.
