# Hướng dẫn cài đặt Mộc Tệp

Tài liệu này đi từ lúc tạo repo tới lúc cả nhóm dùng được web. Phần 1 đến phần 5 chỉ làm một lần. Phần 6 làm mỗi khi có dự án mới.

## 1. Tạo repo và cho Claude quyền đẩy code

Bỏ qua phần này nếu bạn tự đưa code lên GitHub bằng tệp nén.

1. Vào github.com/new. Đặt tên repo là `file-team`, chọn **Private**. Không tick README, .gitignore hay license vì code đã có sẵn. Bấm **Create repository**.
2. Vào https://github.com/apps/claude/installations/select_target, chọn tài khoản của bạn rồi bấm **Configure**.
3. Ở mục **Repository access**, nếu đang chọn **Only select repositories** thì bấm **Select repositories**, thêm `file-team` rồi bấm **Save**. Nếu đang chọn **All repositories** thì không cần làm gì.
4. Nhắn Claude là đã tạo xong repo để Claude đẩy code lên.

Chỉ tạo repo thôi thì chưa đủ: thiếu bước 3, Claude sẽ không thấy repo và không đẩy code được.

## 2. Tạo bảng trên Supabase

1. Đăng nhập Supabase, mở project của bạn.
2. Ở thanh bên trái, chọn **SQL Editor**.
3. Mở tệp `supabase/setup.sql` trong repo. Tìm dòng có `adminexample.com` và thay bằng Gmail của bạn. Gmail này sẽ là tài khoản quản trị viên duy nhất.
4. Dán toàn bộ nội dung tệp vào SQL Editor rồi bấm **Run**.
5. Thấy dòng "Success. No rows returned" là xong.

Tệp này chạy lại nhiều lần cũng không mất dữ liệu. Mỗi khi app có bản cập nhật cơ sở dữ liệu, bạn chỉ cần chạy lại tệp mới. Ví dụ bản có tab Họp nhóm cần thêm bảng mới, nên bạn phải chạy lại tệp thì phần bỏ phiếu và góp ý mới dùng được.

Tệp cũng tạo sẵn kho chứa tệp tên `team-files`, nên bạn không cần vào mục Storage.

## 3. Cài đặt đăng nhập

Vào **Authentication** ở thanh bên trái.

**Xác nhận email.** Mở **Sign In / Providers**, chọn **Email**. Gói miễn phí chỉ gửi được vài email xác nhận mỗi giờ. Nếu muốn cả nhóm tạo tài khoản nhanh, hãy tắt **Confirm email** rồi bấm **Save**. Nếu giữ bật, mỗi người phải bấm vào link trong email trước khi đăng nhập.

**Địa chỉ web.** Phần này làm sau khi có link web ở phần 4. Mở **URL Configuration**, điền link web vào ô **Site URL**, thêm cùng link đó vào **Redirect URLs** rồi bấm **Save**. Nhờ vậy link xác nhận trong email sẽ mở đúng trang của bạn.

## 4. Đưa web lên GitHub Pages

GitHub Pages miễn phí chỉ chạy với repo công khai. Repo công khai không lộ gì quan trọng: tệp `.env` và tệp SQL có Gmail thật của bạn không bao giờ được đưa lên.

1. Mở repo trên GitHub, vào **Settings**.
2. Kéo xuống cuối trang **General**, tới mục **Danger Zone**. Bấm **Change visibility**, chọn **Public** và xác nhận.
3. Vào **Settings**, chọn **Pages**. Ở ô **Source**, chọn **GitHub Actions**.
4. Vào **Settings**, chọn **Secrets and variables** rồi **Actions**. Chuyển sang tab **Variables** và bấm **New repository variable** hai lần để tạo:
   - `VITE_SUPABASE_URL`: Project URL của Supabase.
   - `VITE_SUPABASE_ANON_KEY`: anon key hoặc publishable key của Supabase.
5. Mở tab **Actions**, chọn **Deploy to GitHub Pages**, bấm **Run workflow**.
6. Chờ khoảng hai phút. Link web có dạng `https://<tên-tài-khoản>.github.io/file-team/`.

Hai biến ở bước 4 chỉ là khóa công khai, ai mở web cũng thấy được. Tuyệt đối không dùng khóa `service_role` ở đây.

Nếu bỏ trống hai biến, web vẫn chạy nhưng ở chế độ dùng thử với dữ liệu mẫu.

Sau bước này, quay lại phần 3 để điền **Site URL**.

## 5. Tạo tài khoản quản trị viên

1. Mở link web, chọn **Tạo tài khoản**.
2. Nhập đúng Gmail bạn đã điền ở phần 2 và đặt mật khẩu từ 6 ký tự trở lên.
3. Nếu vẫn bật xác nhận email, mở hộp thư và bấm vào link xác nhận.
4. Đăng nhập. App hỏi tên hiển thị, đây là tên cả nhóm sẽ thấy.

Bạn phải là người tạo tài khoản đầu tiên. Ai đăng ký bằng Gmail khác sẽ chỉ là người dùng thường.

## 6. Lập một dự án mới

Làm phần này mỗi khi bắt đầu một dự án.

**Tạo dự án.** Bấm dấu cộng cạnh chữ Dự án ở thanh bên trái. Nhập tên dự án và mã viết tắt, ví dụ WEB. Mã này đứng trước số thứ tự của từng việc, ví dụ WEB-12. App tạo sẵn ba nhóm tệp: Tài liệu, Thiết kế và Mã nguồn.

**Thêm thành viên.** Bảng Thành viên tự mở sau khi tạo dự án. Nhập Gmail của từng người và bấm Thêm. Muốn mở lại bảng này, bấm vào dãy ảnh đại diện ở góc trên.

**Chọn trưởng dự án.** Trong bảng Thành viên, đổi vai trò của một người sang Trưởng dự án. Chỉ quản trị viên được chọn trưởng dự án.

**Sắp nhóm tệp.** Trong tab Tệp, bạn đổi tên, đổi màu hoặc thêm nhóm cho hợp với dự án. Nhóm nào đã nộp xong, không được sửa nữa thì khóa lại.

**Gửi link cho nhóm.** Gửi link web cho mọi người. Mỗi người tạo tài khoản bằng đúng Gmail bạn đã thêm. Đăng nhập xong là họ thấy dự án.

**Lên việc tuần đầu.** Trưởng dự án mở tab Công việc, chọn Bảng kiểm rồi Theo tuần. Ở mỗi ngày, bấm Thêm việc, gõ tên, chọn người làm và độ khó. Hạn chót tự điền theo ngày đó.

## 7. Mỗi tuần

1. Thành viên làm xong việc thì chuyển sang Chờ duyệt.
2. Trưởng dự án lọc Chờ duyệt trong Bảng kiểm rồi bấm Duyệt hoặc Trả lại kèm ghi chú.
3. Việc của trưởng dự án thì quản trị viên duyệt.
4. Cuối tuần, mở tab Đóng góp để xem điểm. Điểm chỉ tính cho việc đã duyệt: Dễ 1, Vừa 2, Khó 4, Rất khó 8.
5. Lên việc cho tuần sau bằng nút chuyển tuần trong Bảng kiểm.

## 8. Khi gặp lỗi

**Báo sai email hoặc mật khẩu.** Kiểm tra lại mật khẩu. Nếu đang bật xác nhận email, xem người đó đã bấm link xác nhận chưa.

**Đăng nhập được nhưng không thấy dự án.** Gmail dùng để đăng nhập chưa được thêm vào dự án, hoặc gõ sai một chữ. Mở bảng Thành viên để kiểm tra.

**Không có nút Tạo dự án.** Bạn đang đăng nhập bằng Gmail không phải quản trị viên. Kiểm tra lại Gmail đã điền ở phần 2, sửa trong tệp SQL rồi chạy lại.

**Không nhận được email xác nhận.** Gói miễn phí đã hết lượt gửi trong giờ đó. Chờ một lúc, hoặc tắt Confirm email như ở phần 3.

**Tải tệp lên bị lỗi.** Gói miễn phí của Supabase chỉ nhận tệp tối đa 50 MB.
