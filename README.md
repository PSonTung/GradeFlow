# Gradeflow

Demo SPA rà soát điểm AI bằng React, Vite và Lucide.

## Chạy Web

Cần cài Node.js 18 trở lên. Trong thư mục dự án, chạy:

```bash
npm install
npm run dev
```

Mở địa chỉ Vite in trong terminal (thường là `http://localhost:5173`). Web khởi động ở màn hình chọn bài, không gắn sẵn môn học hay kỳ kiểm tra. Không mở `index.html` trực tiếp bằng trình duyệt vì ứng dụng dùng module của Vite.

## Dữ liệu demo và kiểm tra

- Dữ liệu demo nằm riêng trong `src/data/demoAssessment.js` và chỉ được tải khi chọn **Mở dữ liệu demo** trên Web.
- Định dạng JSON để nhập dữ liệu thật nằm tại `public/assessment-template.json`.
- Chạy `npm run build` để kiểm tra Web có thể đóng gói.

## Kiểm tra bản build

```bash
npm run build
npm run preview
```

## Thao tác

- Chọn câu ở danh sách bên trái; lọc theo dạng lỗi và sắp xếp hàng đợi.
- Dùng **Nạp bài kiểm tra** để mở một tệp JSON; dùng **Tải mẫu JSON** để lấy cấu trúc dữ liệu.
- Dùng **Nạp bài** để mở một tệp JSON của bài kiểm tra. Có thể khai báo `questionCount` là 10, 40 hoặc tổng số câu thực tế; mảng `items` chứa các câu cần rà soát. Muốn rà soát toàn bộ 40 câu, thêm đủ 40 câu vào `items`; nếu chỉ có cảnh báo, chỉ thêm các câu đó. Không giới hạn ở 3 câu demo.
- Bài kiểm tra đang dùng và tiến độ được lưu trong `localStorage`, nên vẫn còn sau khi tải lại trang. **Reset** chỉ đặt lại tiến độ của bài hiện tại; **Demo** chuyển về bộ demo 3 cảnh báo.
- Đối chiếu bài làm với đáp án/rubric; chọn **Thêm** để dùng gợi ý nhận xét theo từng tiêu chí, hoặc nhập/chỉnh sửa nhận xét giáo viên.
- Giữ điểm AI, sửa điểm, hoặc tick tiêu chí để tính điểm rubric.
- `Space` hoặc `Enter`: duyệt câu; `↑` / `↓`: chuyển câu; `?`: mở hướng dẫn phím tắt.
- Điểm cuối được gắn trạng thái giữ nguyên/tăng/giảm so với AI. Tiến độ, quyết định, trạng thái điểm, nhận xét và thời gian được lưu trong `localStorage`.
- Khi hoàn tất các câu cần rà soát, xem báo cáo rồi công bố điểm.

### Định dạng tệp bài kiểm tra

Tệp JSON cần có thông tin bài kiểm tra và mảng `items`. Các trường bắt buộc cho mỗi câu: `student`, `question`, `subject`, `score`, `maxScore`. Mỗi mục trong `items` tương ứng với một câu cần đưa vào hàng đợi. Rubric, đáp án, lý do cảnh báo, độ tin cậy và các trường nhận xét có thể điền theo mẫu để bật đối chiếu đầy đủ.
