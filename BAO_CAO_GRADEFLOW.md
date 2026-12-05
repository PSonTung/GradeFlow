# Báo cáo dự án Gradeflow

**Ngày báo cáo:** 05/12/2026<br>
**Loại sản phẩm:** Ứng dụng web SPA mô phỏng quy trình rà soát điểm AI<br>
**Trạng thái:** Demo tương tác, build thành công

## 1. Tóm tắt

Gradeflow hỗ trợ giáo viên rà soát các câu trả lời bị AI gắn cờ, lọc hàng đợi theo dạng lỗi, đối chiếu bài làm với đáp án và thang điểm gốc, sau đó giữ điểm AI hoặc nhập điểm cuối. Giáo viên có thể chọn gợi ý nhận xét theo rubric hoặc tự chỉnh sửa ghi chú. Tiến độ, quyết định, trạng thái chênh lệch điểm, ghi chú, điểm cuối và thời gian rà soát được lưu trên trình duyệt bằng `localStorage`.

Giao diện được thiết kế theo hướng workspace sáng, gọn, chia cột. Danh sách câu hỏi, bài làm, rubric và thanh thao tác nằm trong ứng dụng một màn hình; các vùng nội dung có thể cuộn độc lập để không phải cuộn toàn trang.

## 2. Mục tiêu nghiệp vụ

- Tập trung các câu có cảnh báo AI vào một hàng đợi để giáo viên xử lý.
- Cung cấp đề bài, bài làm, đáp án và tiêu chí chấm để đối chiếu.
- Cho phép giữ điểm AI, dùng điểm tính từ rubric hoặc nhập điểm khác.
- Ghi nhận tiến độ và thời gian từng câu; tổng hợp kết quả sau khi xử lý đủ câu.
- Cho phép chạy lại cùng một kịch bản demo bằng chức năng reset.

## 3. Công nghệ và cấu trúc

- React 18 và Vite 6 để chạy ứng dụng SPA.
- Lucide React cho các biểu tượng giao diện.
- Tailwind CSS có trong bộ phụ thuộc; phong cách workspace hiện tại được định nghĩa chủ yếu trong stylesheet riêng.
- `localStorage` lưu trạng thái demo trên trình duyệt hiện tại.

Các tệp chính:

- [`src/ReviewDashboard.jsx`](./src/ReviewDashboard.jsx) — dữ liệu mock, logic chấm/duyệt, trạng thái, phím tắt và các màn hình.
- [`src/workspace.css`](./src/workspace.css) — bố cục, màu sắc, responsive và kiểu hiển thị.
- [`src/main.jsx`](./src/main.jsx) — điểm khởi chạy React.
- [`index.html`](./index.html) — tài liệu HTML gốc, metadata và tiêu đề tab.
- [`README.md`](./README.md) — hướng dẫn cài đặt và chạy demo.

## 4. Dữ liệu demo

Ứng dụng có đúng ba câu cảnh báo, thuộc hai học sinh:

| Học sinh | Câu / môn | Dạng lỗi | Điểm AI | Tin cậy | Cảnh báo | Tình huống cần rà soát |
|---|---|---|---:|---:|---|---|
| Nguyễn Văn A | Câu 4 · Đại số | Gạch xóa / Chữ mờ | 0.5 / 1.0 | 65% | Cao | Dòng phân tích có dấu gạch xóa, chưa xác định rõ đáp án sau khi sửa. |
| Nguyễn Văn A | Câu 7 · Hình học | Thiếu căn cứ / Bước giải | 1.0 / 2.0 | 80% | Trung bình | Bài làm thiếu căn cứ đầy đủ để kết luận hai tam giác đồng dạng. |
| Trần Thị B | Câu 2 · Văn / Tự luận | Lập luận / Dẫn chứng mơ hồ | 1.5 / 2.0 | 50% | Cao | Luận điểm thứ hai khái quát, thiếu dẫn chứng và lập luận cụ thể. |

Mỗi câu có đề bài, bài làm mô phỏng, rubric chia theo từng tiêu chí và mức điểm thành phần. Riêng câu Hình học có ghi chú giải thích rằng AI có thể nhận diện chữ và cấu trúc rõ, nhưng vẫn cần giáo viên xác minh tính chặt chẽ của chứng minh.

## 5. Luồng rà soát

1. Giáo viên lọc hàng đợi theo dạng lỗi, sắp xếp cảnh báo và chọn một câu trong danh sách bên trái.
2. Khu vực làm việc hiển thị thông tin học sinh, đề bài, bài làm, điểm AI và lý do gắn cờ.
3. Giáo viên đối chiếu từng tiêu chí rubric; điểm tick được cộng và so sánh với điểm AI. Mỗi tiêu chí hiển thị gợi ý nhận xét tương ứng trạng thái đạt/chưa đạt; nút **Thêm** đưa gợi ý vào ghi chú giáo viên, ghi chú cũng có thể nhập hoặc sửa trực tiếp.
4. Giáo viên có thể:
   - **Giữ điểm AI** để lưu điểm AI làm điểm cuối và hoàn tất câu.
   - **Sửa điểm** bằng cách nhập số thập phân hoặc chọn một mốc nhanh theo thang điểm câu hỏi.
   - **Duyệt & Câu tiếp theo** để lưu điểm hiện tại và chuyển tới câu đang chờ tiếp theo.
5. Khi hoàn tất 3/3 câu, báo cáo tổng quan tự mở. Giáo viên có thể công bố điểm hoặc bắt đầu lại demo ngay tại báo cáo.

Điểm nhập phải nằm trong khoảng từ 0 đến điểm tối đa của câu. Ô điểm bỏ trống hoặc giá trị ngoài khoảng sẽ không được lưu và hiển thị thông báo lỗi. Điểm cuối đã duyệt được cập nhật ở danh sách và trong báo cáo, kèm trạng thái **Giữ điểm AI**, **Tăng điểm** hoặc **Giảm điểm** theo so sánh với điểm AI.

## 6. Báo cáo, thời gian và lưu trạng thái

- Timer đo thời gian từ lúc mở câu đang chờ tới khi giáo viên xác nhận.
- Thời lượng câu đã duyệt được lưu lại. Nếu dữ liệu đã hoàn tất nhưng không có mẫu đo, giao diện thể hiện là chưa đo thay vì đưa ra `00:00` giả.
- Báo cáo tổng hợp số câu đã duyệt, thời gian trung bình/câu, trạng thái mục tiêu `<15 giây` và điểm cuối từng câu.
- Báo cáo phân biệt số câu giữ nguyên điểm AI và số câu điều chỉnh; trong nhóm điều chỉnh còn có số tăng/giảm, đồng thời hiển thị điểm cuối, trạng thái và ghi chú giáo viên theo từng câu.
- Báo cáo tự mở khi hoàn thành. Nếu tải lại trang khi đã duyệt đủ câu nhưng chưa công bố, báo cáo có thể được mở lại từ trạng thái lưu.
- Sau khi công bố, hành động công bố được khóa để tránh bấm lại; báo cáo vẫn có thể mở lại từ header.
- Nút **Reset Demo** xóa trạng thái đã lưu và khôi phục ba câu ban đầu. Reset cũng có thể thực hiện trực tiếp trong báo cáo.

Thông tin rà soát, điểm cuối, trạng thái chênh lệch và ghi chú tồn tại trong `localStorage` của trình duyệt. Trạng thái tick rubric chỉ phục vụ đối chiếu trong phiên, không được lưu như quyết định cuối. Reset xóa ghi chú, trạng thái điểm, tiến độ và lựa chọn bộ lọc để khôi phục demo ban đầu.

## 7. Phím tắt

| Phím | Tác vụ |
|---|---|
| `Space` hoặc `Enter` | Duyệt câu và chuyển tiếp. Khi đang nhập điểm, `Enter` xác nhận điểm. |
| `↑` / `↓` | Chuyển câu trong hàng đợi. |
| `?` | Mở hướng dẫn phím tắt. |
| `Esc` | Đóng hộp thoại hoặc thoát chế độ sửa điểm. |

Phím tắt điều hướng và duyệt không chạy khi con trỏ đang ở ô nhập điểm, ô chọn hoặc vùng nhập văn bản.

## 8. Giao diện và khả năng sử dụng

- Tông sáng tối giản: nền off-white, chữ than, đường kẻ mảnh; xanh cobalt làm màu hành động chính và đỏ dùng cho cảnh báo.
- Header cao 52px hiển thị tên bài kiểm tra, tiến độ dạng đoạn, timer và reset.
- Bố cục desktop chia thành hàng đợi 320px và khu vực làm việc; nội dung bài làm được trình bày như phiếu trả lời.
- Ở màn hình nhỏ, hàng đợi chuyển thành danh sách ngang; phần bài làm và rubric có thể chuyển bằng tab.
- Hộp thoại báo cáo và hướng dẫn phím tắt có nhãn trợ năng, trạng thái công bố rõ ràng và điều khiển bằng bàn phím.

## 9. Hướng dẫn chạy

Cần Node.js 18 trở lên. Trong thư mục dự án:

```bash
npm install
npm run dev
```

Mở URL được Vite in ra trong terminal, thường là `http://localhost:5173/`. Không mở `index.html` trực tiếp bằng trình duyệt.

Tạo và xem thử bản build production:

```bash
npm run build
npm run preview
```

## 10. Kiểm tra đã thực hiện

- `npm.cmd run build` hoàn tất thành công.
- Kiểm tra trên trình duyệt bộ lọc dạng lỗi và chuyển câu theo danh sách đã lọc; cập nhật gợi ý nhận xét khi tick/bỏ tick tiêu chí.
- Kiểm tra luồng sửa điểm, chặn điểm rỗng, lưu trạng thái tăng/giảm/giữ nguyên, ghi chú, báo cáo thống kê, công bố và reset.
- Kiểm tra tải lại trang sau khi hoàn tất: trạng thái điểm, ghi chú và báo cáo được khôi phục; Reset trả dữ liệu về ban đầu.
- Kiểm tra reset sau khi tải lại trang: tiến độ trở về `0/3` và báo cáo không tự mở.
- Kiểm tra giao diện ở độ rộng 320px, 390px, 768px và 1366px; không phát hiện tràn chiều rộng hoặc cuộn toàn trang.

Trong `package.json` hiện chưa có script test tự động; kiểm tra tương tác được thực hiện trên trình duyệt và build production.

## 11. Phạm vi và giới hạn

Đây là demo frontend với dữ liệu giả lập. Điểm AI, nội dung bài làm và việc công bố điểm không kết nối tới dịch vụ thật. Trạng thái chỉ lưu trên cùng trình duyệt/thiết bị; chưa có đăng nhập, API, cơ sở dữ liệu dùng chung, OCR hoặc đồng bộ nhiều người dùng. Khi triển khai thực tế, cần bổ sung các thành phần này cùng xác thực và kiểm soát quyền phù hợp.

## 12. Kết luận

Gradeflow hiện minh họa trọn luồng rà soát ba cảnh báo: đối chiếu với rubric, chọn hoặc nhập điểm, lưu tiến độ, xem báo cáo và chạy lại demo. Bản build và các thao tác chính đã được kiểm tra; dự án có hướng dẫn khởi chạy để thuận tiện trình diễn.
