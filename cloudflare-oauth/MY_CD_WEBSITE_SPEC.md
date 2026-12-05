# My CĐ: Website + pixel + Hoàn tất đăng ký trong ADS và Scale

Ngày chốt 05/12/2026. Phạm vi: `Mynnh / tieu-hoc / CD` trên nhánh Cloudflare Pilot.

## Yêu cầu đã chốt

Người dùng chấp thuận chuẩn hóa bộ Website/pixel/Hoàn tất đăng ký cho My, kể cả Scale; giữ ngân sách, tệp, nội dung và media của từng quảng cáo nguồn. Đây là ngoại lệ có giới hạn đối với quy tắc Scale giữ kỹ thuật của nguồn. Không áp dụng cho Thọ, Huyền, MESS hoặc kho khác.

File mẫu tham chiếu `My_CD (2) (1).xlsx` có Destination Type UNDEFINED, cần WEBSITE. File Pilot `CD_TH_05-12.xlsx` đã có WEBSITE nhưng người dùng vẫn thấy Dữ liệu sản phẩm bật. File Meta `export_20261205_0952.xlsx` được người dùng xác nhận vẫn là file lỗi, không dùng thay toàn bộ mẫu. Những workbook thực tế không đưa vào repository.

## Bảy trường của bộ thiết lập

| Trường | Giá trị mặc định được duyệt |
| --- | --- |
| Campaign Objective | Outcome Sales |
| Campaign Bid Strategy | Highest volume or value |
| Destination Type | WEBSITE |
| Optimization Goal | OFFSITE_CONVERSIONS |
| Optimized Conversion Tracking Pixels | tp:885764915601470 |
| Optimized Event | COMPLETE_REGISTRATION |
| Conversion Tracking Pixels | tp:885764915601470 |

Một lần nâng cấp V2 sửa bảy trường Active/draft và gỡ override cũ của đúng bảy trường, có bản sao trước sửa riêng. Không thay hoặc xóa bản sao V1. Sau đó xuất ADS và Scale đọc từ mẫu Active của My; thay pixel hợp lệ trong cấu hình được dùng cho cả hai luồng. Hai pixel phải khớp. Sai/mất/ẩn giá trị, nguồn động thay cho giá trị cố định, mục tiêu khác bộ Website/registration hoặc pixel sai định dạng sẽ chặn xuất và chỉ rõ cấu hình cần kiểm tra.

## Cách áp dụng

- ADS: chạy nguyên pipeline trước, chỉ thay bảy trường trong kết quả và bổ sung header thiếu. Giữ các lỗi và cảnh báo hiện có. Không thay các cột khác từ file mẫu.
- Scale: chạy nguyên bộ nhân bản và kiểm tra nguồn trước; sau đó chuẩn hóa bảy trường. Giữ nguyên ngân sách, audience/targeting, Page, Title/Body/Link, media, các cột không thuộc danh sách trên và quy tắc tên/ID/thời gian/trạng thái Scale hiện có. Không sửa dữ liệu nguồn hoặc danh sách yêu cầu.
- Nếu nguồn Scale hoàn toàn không có dấu vết nội dung/media/Post ID, chặn thay vì tự dựng creative bị thiếu. Đây là tình huống tái hiện từ file Meta 43 cột được gửi; trước sửa Scale vẫn cho xuất.
- Các scope ngoài My/Tiểu học/CĐ trả lại nguyên kết quả cũ. Không đổi root index.html, engine chung, OAuth, CRM, dữ liệu báo cáo, MESS welcome, Page routing hoặc dịch vụ ngoài.

## Catalog: giới hạn đã biết

Hai file Pilot/Meta ngày 05/12 không có cột bật/tắt catalog. Không đoán thêm cột hoặc giá trị để tắt Dữ liệu sản phẩm. Việc chuẩn hóa Website/pixel/event không là bằng chứng tắt catalog thành công. Nghiệm thu trên Meta bản nháp bắt buộc kiểm tra catalog, vị trí Website, pixel và event trước khi khẳng định lỗi catalog đã hết; không tự đăng quảng cáo.

## Nghiệm thu

1. My/Tiểu học/CĐ xuất ADS và Scale đều có đủ bảy cột và giá trị được cấu hình.
2. So sánh Scale đã chuẩn hóa với kết quả nhân bản thông thường: chỉ bảy trường được đổi; các trường khác giữ nguyên kết quả clone gốc.
3. XLSX xuất bằng exporter thật đọc lại phải giữ pixel dưới dạng chuỗi, budget nguồn và creative. Lỗi nguồn/cấu hình vẫn chặn xuất.
4. Nâng cấp lưu bản trước sửa, chạy lại không ghi đè chỉnh sửa hợp lệ sau nâng cấp. Thọ/Huyền/MESS/kho khác không đổi.
5. Meta bản nháp: CHƯA NGHIỆM THU trong môi trường phát triển. Không khẳng định catalog đã tắt dựa trên test tự động.
