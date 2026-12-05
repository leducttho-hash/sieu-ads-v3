# Huyền / Gia sư / MESS — sửa vị trí theo Meta export 05/12

## Phạm vi và nguồn đúng

Người dùng xác nhận `export_20261205_1057.xlsx` là cấu hình đã chỉnh đúng trên Meta; `MESS_GS_05-12.xlsx` là file Pilot sai. Đối chiếu cùng campaign cho thấy sai lệch cố định ở Cities, Regions, Neighborhoods và Excluded Custom Audiences. Tuổi 26–50, Location Types, Advantage Audience, mục tiêu, ngân sách và các thiết lập khác đã khớp. Không dùng sự khác biệt về lời chào/media/ID giữa hai file để ghi đè nội dung đang dùng.

Chỉ sửa `Huyenbtt / gia-su-toan-khtn / MESS`. Không thay My, Thọ, CĐ, kho Tiểu học của Huyền, Scale, ngân sách, nội dung/media, Title, Page hoặc thư viện mẫu tin nhắn và bảng gán theo Page.

## Bốn trường được sửa

- **Cities:** chép nguyên chuỗi của file đúng, 32 mục. Bắc Ninh +23km, Bến Tre +24km, Cần Thơ/Hải Dương +25km; thêm thành phố Hải Phòng. Bỏ các mục thành phố cũ không thuộc chuỗi mới. Không tự sửa chính tả/tỉnh trong chuỗi địa danh do Meta xuất.
- **Regions:** chép nguyên chuỗi 19 mục; phân biệt tỉnh với thành phố + bán kính. Không coi city/radius là toàn bộ tỉnh.
- **Neighborhoods:** bổ sung cột và giá trị `Binh Hoa, Bình Dương Province, Vietnam`. Không thay bằng toàn bộ Bình Dương Province.
- **Excluded Custom Audiences:** chép nguyên chuỗi 7 tệp từ bản đúng, thay bộ 8 tệp cũ.

Giá trị máy đọc và SHA-256 file tham chiếu nằm trong `huyen-mess-targeting.json`. Không đưa workbook đầy đủ, token, dữ liệu CRM hoặc các dòng quảng cáo vào repository.

## Triển khai

Migration một lần chạy sau Huyền MESS V1, My Website và khởi tạo thư viện tin nhắn. Cập nhật bốn trường trong Active và draft của scope, thêm Neighborhoods nếu thiếu; giữ metadata và các field khác. Xóa receipt kiểm tra cũ của đúng scope.

Gỡ các override từng dòng của đúng bốn trường để dữ liệu cũ không ghi đè mẫu vừa sửa; lưu payload, draft, receipt và override cũ trong `pilotHuyenMessTargetingV2.before`. Giữ override ngân sách, Title, media và lời chào. Chạy lại không ghi đè chỉnh sửa chủ động sau nâng cấp. Không thay global messOverrides vì chúng được dùng bởi nhiều kho.

## Nghiệm thu

1. Active/draft chứa đúng bốn chuỗi, không trùng header; các field khác giữ nguyên. Các scope và thư viện tin nhắn không đổi.
2. Pipeline Build thật xuất mọi loại Page ở kho Gia sư với đủ Cities/Regions/Neighborhoods/tệp loại trừ. Tuổi, ngân sách, Title, lời chào, Page, nội dung và media giữ giá trị trước migration.
3. XLSX qua exporter thật và đọc lại phải giữ nguyên dấu tiếng Việt, bán kính, delimiter và ID tệp dưới dạng chuỗi.
4. Kiểm tra tính một lần, backup và dữ liệu override cũ. Chốt hash root index.html và các bài hồi quy khác.
5. Nghiệm thu trực tiếp trên Meta bản nháp: CHƯA THỰC HIỆN. Cần đối chiếu mục Vị trí và tệp loại trừ sau nhập; không tự đăng quảng cáo. Bản sửa đặt giá trị nhắm mục tiêu trong Excel, không khẳng định Meta sẽ hiển thị tên một Saved Audience cụ thể.
