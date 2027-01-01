# Cách dùng và phân quyền

## Ba vai trò

| | Quản trị viên | Trưởng dự án | Thành viên |
|---|---|---|---|
| Xem dự án | Mọi dự án | Dự án mình tham gia | Dự án mình tham gia |
| Tạo, xóa, khóa dự án | Có | Không | Không |
| Đổi tên và mã dự án | Có | Có | Không |
| Thêm, bỏ thành viên | Có | Có, trừ trưởng dự án | Không |
| Chọn trưởng dự án | Có | Không | Không |
| Tạo việc, giao người làm, đặt độ khó và hạn | Có | Có | Không |
| Xem việc | Tất cả | Tất cả việc trong dự án | Chỉ việc giao cho mình |
| Chuyển việc sang Chờ duyệt | Có | Có | Việc của mình |
| Duyệt hoặc trả lại việc | Có, kể cả việc của trưởng dự án | Có, trừ việc của chính mình | Không |
| Xóa việc | Có | Có | Không |
| Mở phiên bỏ phiếu, lật bài, chốt độ khó | Có | Có | Không, chỉ bỏ phiếu |
| Tạo, kết thúc buổi góp ý, xóa thẻ | Có | Có | Không, chỉ viết thẻ và bấm đồng ý |
| Khóa nhóm tệp, khóa tệp | Có | Có | Không |
| Sửa tệp hoặc nhóm đang khóa | Có | Có | Không, chỉ xem và tải về |

Các vai trò này chồng lên nhau. Ai tham gia dự án cũng là thành viên: được giao việc và có tên trên bảng điểm. Trưởng dự án là thành viên có thêm quyền trong dự án đó. Vì vậy một người có thể làm trưởng ở dự án này và chỉ là thành viên ở dự án khác.

Quản trị viên chỉ có một người. Người này có toàn quyền ở mọi dự án, kể cả dự án mình không tham gia. Quản trị viên vẫn có thể tự thêm mình vào dự án để được giao việc như mọi người.

Giao diện chỉ ẩn hoặc làm mờ những nút bạn không được dùng. Cơ sở dữ liệu kiểm tra lại toàn bộ quyền ở bảng trên, nên không ai lách được bằng cách gọi thẳng vào máy chủ.

## Những việc thường làm

**Đăng nhập lần đầu.** Tạo tài khoản bằng đúng Gmail đã được thêm vào dự án, rồi đăng nhập. App hỏi tên hiển thị một lần duy nhất.

**Chưa có dự án nào.** Quản trị viên thấy nút Tạo dự án. Người khác thấy địa chỉ email của mình để gửi cho quản trị viên hoặc trưởng dự án.

**Tạo dự án.** Quản trị viên nhập tên và mã dự án, ví dụ WEB. App tạo sẵn ba nhóm tệp rồi mở bảng Thành viên để bạn thêm người và chọn trưởng dự án.

**Thêm người.** Trưởng dự án hoặc quản trị viên nhập Gmail của người đó. Người được thêm sẽ thấy dự án ngay khi đăng nhập bằng Gmail ấy.

**Giao việc.** Chỉ trưởng dự án hoặc quản trị viên được tạo việc. Khi tạo, bạn chọn người làm, độ khó và hạn chót. Thành viên chỉ thấy những việc được giao cho mình. Họ kéo việc từ Cần làm sang Đang làm, rồi sang Chờ duyệt. Thành viên không tự chuyển việc sang Đã xong được.

**Lên việc theo tuần.** Trong tab Công việc, chọn Bảng kiểm rồi chọn Theo tuần. Bảng chia từ thứ Hai đến Chủ nhật của tuần đang chọn, có nút chuyển sang tuần trước, tuần sau và nút Tuần này. Trưởng dự án bấm Thêm việc ở một ngày, gõ tên việc, chọn người làm và độ khó. Hạn chót tự điền đúng ngày đó. Bấm vào ảnh đại diện của ai thì bảng chỉ hiện việc của người đó.

**Duyệt việc.** Trưởng dự án mở Bảng kiểm, lọc Chờ duyệt rồi bấm Duyệt hoặc Trả lại. Khi trả lại, trưởng dự án ghi rõ cần sửa gì. Việc bị trả lại quay về Đang làm và người làm đọc được ghi chú. Việc của trưởng dự án do quản trị viên duyệt. Việc đã duyệt được khóa lại, chỉ trưởng dự án hoặc quản trị viên mở lại được.

**Quá hạn.** Việc chưa xong mà đã qua hạn có viền đỏ và dòng "Trễ n ngày". Bộ lọc Quá hạn gom các việc này lại một chỗ.

**Bỏ người khỏi dự án.** Những việc chưa xong của người đó chuyển về trạng thái chưa giao. Điểm cũ của họ vẫn được giữ.

**Lịch họp (sắp có).** Đăng nhập Google để tạo cuộc họp kèm link Meet. Cuộc họp được thêm vào lịch Google của từng người, nên Google tự nhắc.

**Nhắc việc qua Zalo (sắp có).** Mỗi người nhắn cho bot một lần để liên kết tài khoản. Mỗi sáng lúc 8 giờ, bot gửi một tin gộp các việc sắp đến hạn hoặc đã quá hạn. Bot nhắc họp vào tối hôm trước và 15 phút trước giờ họp. Từ 22 giờ đến 7 giờ sáng bot không gửi gì. Trưởng dự án có thể tắt nhắc hoặc đổi giờ.

## Họp nhóm

Tab Họp nhóm có hai phần, ai trong dự án cũng dùng được.

**Bỏ phiếu độ khó.** Trưởng dự án chọn một việc rồi mở phiên bỏ phiếu. Mỗi người chọn một lá bài: 1 là Dễ, 2 là Vừa, 4 là Khó, 8 là Rất khó, còn dấu hỏi là chưa rõ. Trong lúc bỏ phiếu, mọi người chỉ thấy ai đã chọn chứ không thấy chọn lá nào, kể cả trưởng dự án. Khi trưởng dự án lật bài, cả nhóm thấy lá của từng người. App gợi ý mức được chọn nhiều nhất, nếu hòa thì lấy mức khó hơn. Trưởng dự án chốt một mức và bấm một nút là việc đó được đặt độ khó luôn. Muốn bỏ phiếu lại thì bấm nút bỏ phiếu lại, các lá cũ bị xóa.

**Góp ý ẩn danh.** Trưởng dự án tạo một buổi góp ý. Mọi người viết thẻ vào ba cột: Điều làm tốt, Cần làm tốt hơn và Việc nên làm tiếp. Thẻ không lưu tên người viết, nên không ai biết ai viết thẻ nào, kể cả trưởng dự án và quản trị viên. Mỗi người bấm đồng ý cho những thẻ mình thấy đúng, thẻ nhiều người đồng ý được xếp lên trên. Trưởng dự án có thể biến một thẻ ở cột Việc nên làm tiếp thành việc mới, xóa thẻ không phù hợp và kết thúc buổi góp ý khi xong.

## Tổng quan và Đóng góp

Ai trong dự án cũng xem được hai tab này.

Tab Tổng quan cho biết dự án đang tới đâu. Tab này có tỉ lệ việc đã xong, số việc chưa xong, số việc trễ hạn và số việc xong trong 7 ngày so với tuần trước. Bên dưới là biểu đồ việc xong mỗi ngày trong 14 ngày, danh sách việc cần để ý, số việc mỗi người đang làm và các tệp mới cập nhật. Bấm vào việc hay tệp nào thì mở thẳng chi tiết của nó. Thành viên chỉ thấy số liệu từ những việc được giao cho mình.

Tab Đóng góp xếp hạng mọi người theo điểm trong 7 ngày, 30 ngày hoặc toàn bộ thời gian. Điểm chỉ được tính cho việc đã duyệt và cộng cho người làm. Mỗi mức độ khó có số điểm riêng: Dễ 1 điểm, Vừa 2, Khó 4, Rất khó 8. Tải tệp lên không được tính điểm. Bảng còn cho biết mỗi người đã xong bao nhiêu việc ở từng mức và tỉ lệ xong đúng hạn. Thành viên vẫn thấy đủ bảng điểm của cả nhóm, dù không xem được việc của người khác.
