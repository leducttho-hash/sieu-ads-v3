# Mẫu tin nhắn MESS theo Page

Trong kênh MESS, mở **Cấu hình → Tin nhắn MESS**. Mục Page cũng có nút mở cùng màn hình.

1. Chọn **Thêm mẫu** hoặc **Nhân bản** một mẫu đang có.
2. Nhập tên, lời chào và các nút gợi ý (mỗi dòng một nút). Xem trước nội dung bên cạnh. Giữ `{{user_first_name}}` nếu cần chèn tên khách.
3. **Lưu mẫu**. Mẫu mới chưa tự gán vào bất kỳ loại Page nào.
4. Chọn mẫu ở bảng **Gán mẫu cho Page**; lựa chọn được lưu ngay. Mỗi Page chọn một mẫu; nhiều Page có thể dùng chung mẫu. Tên và ID Page cùng hiện để phân biệt các Page trùng tên.

Mỗi hồ sơ/kho có thư viện và bảng gán riêng. Title vẫn theo quy tắc loại Page hiện có; lời chào không thay Title, caption, media, ngân sách hoặc danh tính Page.

## Giữ hành vi hiện tại

Lần khởi tạo đầu tạo mẫu **Đang dùng** và gán cho những Page đã có, kể cả Page tạm tắt. Đây là liên kết với cột `Page Welcome Message` trong mẫu xuất hiện tại: không viết lại JSON, không thay cờ tùy chọn, không loại bỏ sửa riêng từng dòng. Nếu sau này sửa mẫu xuất gốc, chế độ Đang dùng tiếp tục theo mẫu xuất đó.

Khi chuyển dữ liệu từ bản gán theo loại Page, các loại của một Page cùng gán một mẫu thì chuyển mẫu đó sang Page. Nếu các loại đang gán khác nhau, hoặc có loại chưa gán, Page được đánh dấu để chọn lại một mẫu và chưa thể xuất MESS cho Page đó. Không tự chọn một trong các mẫu xung đột. Bảng gán cũ được lưu đối chiếu trong `legacyTypeAssignments` nhưng không còn tham gia chọn lời chào. Việc chuyển chỉ chạy một lần.

Sau khi sửa nội dung của một mẫu và lưu, mẫu đó trở thành mẫu độc lập. Đổi nội dung của mẫu đang được nhiều Page sử dụng sẽ áp dụng cho tất cả các Page đó. Có thể nhân bản trước khi sửa để tách sản phẩm. Mẫu còn được gán không thể xóa; cần đổi lựa chọn trước.

Page thêm sau nâng cấp phải được gán mẫu rõ ràng; dòng MESS được tích có Page chưa gán hoặc mẫu lỗi sẽ bị chặn xuất. Mẫu tự tạo được đưa vào cột Page Welcome Message của dòng có đúng Page ID, độc lập với loại Page. Đổi tên hay thêm loại cho cùng Page ID không làm đổi mẫu tin nhắn đã gán. Mẫu cũ có JSON không hỗ trợ biểu mẫu vẫn được giữ nguyên khi dùng chế độ Đang dùng; có thể tạo mẫu mới từ biểu mẫu thông thường.

## Lưu trữ và kiểm tra

`user.messWelcomeByWarehouseV1[warehouseId]` có `version:2`, chứa presets và assignments theo Page ID; dữ liệu đi cùng bản sao lưu DB hiện có. Giữ tên khóa để đọc và chuyển dữ liệu bản trước. Không thay schema/RLS/backend, không gọi Meta, không thêm quyền Google, không thêm polling hoặc dependency chạy mới. CD không có màn hình và không dùng bước áp mẫu này.

Khởi tạo chạy sau các lần sửa cấu hình My/Huyền trước đó. Việc sửa tin nhắn giữ các phần JSON không liên quan; khi nội dung đổi, bỏ template_id/template_version cũ để không trỏ tới nội dung trước sửa.

Kiểm tra nằm trong `tests/mess-welcome.test.mjs`: giữ nguyên file đầu nâng cấp, chuyển dữ liệu v1 và phát hiện xung đột, cô lập hồ sơ/kho, gán theo Page ID, cùng Page khác loại/cùng loại khác Page, nhân bản/lưu/hủy, dữ liệu lỗi/chưa gán, escaping, biến tên khách, chuyển sang CD, bản sao lưu và file XLSX qua luồng Build/xuất thật. Chưa kiểm tra nhập quảng cáo thực tế vào Meta.
