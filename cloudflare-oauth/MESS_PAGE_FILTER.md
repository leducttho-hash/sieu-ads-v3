# MESS: Page riêng trong Nhân sự

## Phạm vi

Chỉ nguồn CRM MESS. Nhân sự → chọn Page cho từng người → Lưu; bộ chọn theo hồ sơ + kho + MESS. Giữ nguyên BC Thứ 2/Thứ 5, khoảng ngày thủ công, công thức, mã, nguồn Meta/link và mẫu xuất Siêu Báo Cáo. Không tự lấy API khi render/đổi kỳ/đổi kho.

## Cách dùng

1. Cập nhật toàn bộ extension lên **3.2.20** bằng ZIP đầy đủ, giữ cùng thư mục/ID rồi Tải lại extension. F5 Pilot sau khi bản build được triển khai.
2. Chọn đúng hồ sơ, kho và MESS → Siêu Báo Cáo → API CRM → **⚙ Nhân sự**.
3. Tìm/thêm nhân sự, bấm **N Page** hoặc **Tất cả Page** tại người cần sửa. Chọn **Chọn Page**, tìm theo tên/ID và tích nhiều Page. Lưu. Không giới hạn cứng 5 Page.
4. Chọn kỳ **BC Thứ 2 / BC Thứ 5** hoặc khoảng ngày khớp nguồn Meta → **Lấy CRM**. Các lần sau giữ bộ Page của đúng kho này.
5. Tải CRM hoặc xuất Siêu Báo Cáo như trước. Cả hai dùng dữ liệu đã lấy; bấm tải không gọi lại CRM.

Cấu hình nhân sự cũ được sao chép riêng vào từng kho khi dùng lần đầu và hiện rõ **Tất cả Page**. Nhân sự mới mặc định **Chọn Page** và không được lưu bộ Page rỗng. Đổi bộ lọc hoặc lấy lỗi thì chặn dùng dữ liệu cũ để xuất; vẫn giữ snapshot để kiểm tra, không biến lỗi thành 0. Dán/File dự phòng giữ nguyên.

## Thực hiện

Adapter crm-mess-pages.js chỉ bọc nhánh MESS của khối CRM hiện tại. Không sửa index.html gốc hoặc crm-api-panel.js. Cấu hình sử dụng namespace crmApiProfilesV1 hiện có, khóa mới gồm hồ sơ/kho/MESS; khóa cũ của CĐ giữ nguyên. Backup toàn bộ giữ cả hai.

Cầu nối mới dùng message SIEUADS_PILOT_MESS_PAGES_V1, chỉ nhận đúng origin Pilot và frame chính, không nhận URL tùy ý hoặc gửi token về trang. /fanpages được cache theo phiên, tìm cục bộ, ↻ để tải lại. /report/export được gọi theo cặp nhân sự/Page duy nhất, kiểm đủ số dòng và đối chiếu 6 chỉ số gốc, giữ nguyên chuỗi mã/Content ID. Một Page lỗi thì nguồn CRM của lượt đó không được chấp nhận; số 0 hợp lệ vẫn được cộng. Có kiểm tra phiên CRM trước khi trả kết quả.

CĐ, OAuth backend, Daily/Ads, công thức ghép mã và ngân sách không đổi. Extension 3.2.20 chỉ bổ sung cầu nối Page cho Pilot vào nền 3.2.19; giao diện Xem nhanh/Excel và Auto không đổi.

## Kiểm thử

355 ca Node đạt (gồm 317 ca hồi quy và 38 ca mới). 5 ca DOM bổ sung đạt với jsdom: tìm/chọn nhiều Page và Lưu, chế độ tất cả, chặn bộ rỗng, nhân sự mới không kế thừa Page người khác, modal CĐ giữ nguyên. Build Pilot thành công và cả 6 script tạo ra đều qua kiểm tra cú pháp. API/CRM/Sheet được giả lập, không ghi dữ liệu thật; cần nghiệm thu trên Chrome/CRM thật sau triển khai.

Chạy: node --test cloudflare-oauth/tests/*.test.mjs && node cloudflare-oauth/prepare.mjs. DOM tùy chọn: cài jsdom cục bộ hoặc đặt JSDOM_PATH, rồi chạy cloudflare-oauth/tests/pilot-mess-pages-dom.check.mjs.
