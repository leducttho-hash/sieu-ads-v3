# Lời chào GS MESS của Thọ · triển khai 09/12/2026


**Cấu hình Page mới nhất đã duyệt:** chỉ dùng `728323133706364` (3 môn, KHTN chung, Toán 1 kèm 1) và `107782810582724` (Toán, Toán 1 kèm 1, Toán–KHTN 1 kèm 1). Giữ các mẫu/lời chào bên dưới. Tệp loại trừ để trống một lần; các tệp người dùng thêm sau đó được giữ nguyên. Bộ ba Page và bước cleanup ghi dưới đây là lịch sử, đã được thay thế bởi `pilotApplyThoGsApprovedConfig`; xem `THO_GS_MESS_SPEC.md` để biết quy tắc hiện hành.

Trạng thái: người dùng đã duyệt triển khai gán theo loại Page, giữ nguyên nội dung lời chào trong file, bao gồm câu “hơn 91% phụ huynh Việt Nam tin tưởng và lựa chọn”. Chỉ thay tên ví dụ “ĐôLa” bằng biến tên khách đang dùng. Phạm vi duy nhất: `ThoLD / gia-su-toan-khtn / MESS`.

## Quy tắc

| Loại Page đã chọn của dòng Daily | Mẫu |
|---|---|
| Page 3 môn | GS 3 môn |
| Toán KHTN Page chung | GS 3 môn |
| Page Toán 1 kèm 1 | GS Toán 1 kèm 1 |
| Page Toán - KHTN 1 kèm 1 | GS Toán - KHTN 1 kèm 1 |
| Page Toán | GS Toán tổng quát |

- Bốn mẫu dùng cho năm loại; chỉnh mẫu GS 3 môn cập nhật cả hai loại đang cùng gán mẫu đó.
- Lấy type ID đã xác nhận trên dòng, kiểm tra Page Facebook còn hoạt động và còn thuộc loại đó, rồi chọn preset theo type ID. Không dò K1/GM/GMK1 để đoán lời chào. Không dùng Page-level fallback trong phạm vi này.
- Thiếu loại, sai membership, loại/Page bị tắt, mẫu chưa gán, JSON lỗi hoặc thiếu ba nút đều chặn xuất dòng đó. Không coi mẫu mặc định cũ là lời chào đã xác nhận.
- Gán mẫu theo loại lưu ngay. Chỉnh/nhân bản mẫu dùng thư viện hiện có; GS MESS yêu cầu đúng ba nút gợi ý. Mẫu đang được gán không được xóa.
- Trong Xuất Ads có nút “Xem lời chào”: chọn dòng để xem Page, loại, mẫu, nội dung và ba nút từ chính payload chuẩn bị xuất. Bản xem trước thay biến tên bằng [Tên khách]; XLSX giữ nguyên biến.
- Title quảng cáo tiếp tục cơ chế hiện tại. Không sửa tên/mã camp THOLD, ngân sách, tệp, Body, media, Scale, báo cáo, OAuth hoặc quyền Google.

## Dữ liệu và nâng cấp

`pilotInitThoGsTypeWelcome` chạy một lần sau khởi tạo GS và sửa Page 3 môn. Nó giữ nguyên các preset và assignments theo Page cũ, thêm bốn preset custom mới, bật `assignmentMode: PAGE_TYPE` và ghi `typeAssignments` trong cấu hình welcome của đúng kho này. Marker `pilotThoGsTypeWelcomeV1` lưu bản trước gồm thư viện welcome, active registry và registry draft. Có marker thì không ghi đè chỉnh sửa sau này; khôi phục backup hiện tại giữ mapping/preset đã sửa.

Loại mới Toán - KHTN 1 kèm 1 lấy Title khởi tạo từ loại Toán 1 kèm 1 đang có. Giữ loại và mẫu này để người dùng có thể tự gán sau; không suy luận membership hoặc thêm Facebook Page khi khởi tạo lời chào.

## Sửa phạm vi Page đã chốt · 09/12/2026

Ghi chú “cả 4 Page” trong file đã bị diễn giải quá rộng ở bản đầu. Yêu cầu được xác nhận lại: chỉ dùng bộ ba Page của Huyền, thay Page lớp 1–9 bằng Page của Thọ tương ứng:

| Page ID | Loại theo bộ gốc |
|---|---|
| `105136344184283` | Page Toán 1 kèm 1; Page Toán |
| `621803714346488` | Toán KHTN Page chung |
| `728323133706364` | Page 3 môn |

- Bỏ danh sách tự thêm Page/membership khỏi khởi tạo lời chào. Không thêm `107782810582724` hoặc `175059809334230`.
- `pilotRepairThoGsPageExpansion` chạy một lần sau khởi tạo lời chào, sửa cả dữ liệu đã lưu từ bản đầu. Xóa đúng hai Page bị thêm thừa trong Thọ GS; bỏ membership loại mới bị tự thêm vào hai Page đang giữ, theo bản backup trước khi thêm lời chào. Giữ các mẫu, gán mẫu theo loại, Title, alias, trạng thái, các membership khác và chỉnh sửa draft không liên quan.
- Loại mới Toán - KHTN 1 kèm 1 chưa tự gán vào Page nào; không đoán thay người dùng. Dòng dùng loại này khi chưa có Page hợp lệ phải chặn xuất và yêu cầu chọn cấu hình.
- Dọn default Page, gán welcome theo Page và lựa chọn Daily/Link Object ID chỉ khi trỏ đúng hai Page bị bỏ. Không chuyển quảng cáo sang Page khác một cách ngầm định. Giữ nội dung, media, Title, ngân sách và các sửa trường khác.
- Marker `pilotThoGsPageCleanupV1` lưu active registry, draft, welcome và các lựa chọn bị đổi để đối chiếu. Chạy lại hoặc tải lại không ghi đè các chỉnh sửa người dùng thực hiện sau lần sửa này.
- Không khôi phục toàn bộ registry từ backup và không đặt lại mọi cấu hình; các Page tùy chỉnh ngoài đúng hai ID lỗi không thuộc phạm vi dọn này.

My, Huyền và Thọ THCS/MOET tiếp tục giao diện và cơ chế theo Page như cũ. Không đổi dữ liệu của các scope đó. Không sửa root index; tích hợp qua prepare của Pilot.

## Nguồn nội dung đã duyệt

File: `cấu hình gs toán thold.xlsx`, SHA-256 `c798ca10435f475a3b40ae59d80bb8daeafbb66e082f2ec6cf5614731947e4cb`.
Nội dung dưới đây lấy từ G11–G14, giữ lời văn và tỷ lệ 91%. Nhãn “Câu hỏi và câu trả lời” và chú thích loại Page trong file không chèn vào lời chào/nút.

### GS 3 môn

Chào ba mẹ {{user_first_name}}! Lớp Gia Sư 3 môn Toán-Tiếng Anh-KHTN:
✨ Lộ trình cá nhân hóa - Giáo trình bám sát SGK của Bộ
✨ Giáo viên chuyên môn cao => Cam kết đầu ra bằng văn bản
👉 Ba mẹ đký cho con tham gia để lại SĐT, nếu ba mẹ không tiện nghe máy thì để lại số zalo, thầy cô sẽ liên hệ sớm ạ!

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

Vuihoc xin chào ba mẹ {{user_first_name}}! Lớp Gia sư Toán Online tại Vuihoc - Tự hào chất lượng được hơn 91% phụ huynh Việt Nam tin tưởng và lựa chọn:
👉 Giáo trình chuẩn SGK của Bộ
👉 Cam kết đầu ra
📌 Ba mẹ vui lòng để lại SĐT để thầy cô hỗ trợ con tham gia kiểm tra học lực miễn phí nhé!

Nút gợi ý:
- Tư vấn lộ trình học cá nhân hóa cho con
- Đăng ký kiểm tra học lực miễn phí
- Học phí và ưu đãi

## Kiểm tra

Kiểm tra cùng Page dùng các loại khác nhau; hai loại chia sẻ một mẫu; khởi tạo mới với đúng ba Page; nâng cấp phiên cũ có năm Page; loại mới chỉ dùng sau khi gán Page rõ ràng; lỗi thiếu/sai loại/mẫu; giữ dữ liệu gốc ngoài phạm vi; sửa/gán/nhân bản/xóa; lưu/tải lại/khôi phục; xem trước và XLSX đọc lại. Kiểm tra serialize bằng cùng realm JavaScript cho exporter và ExcelJS để mô phỏng môi trường trình duyệt chính xác. Các kiểm tra mã và file không thay thế bước xem bản nháp nhập vào Meta; không đăng quảng cáo tự động.
