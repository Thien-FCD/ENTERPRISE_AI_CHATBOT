# ENTERPRISE_AI_CHATBOT

Repository GitHub: [Thien-FCD/ENTERPRISE_AI_CHATBOT](https://github.com/Thien-FCD/ENTERPRISE_AI_CHATBOT)

Repository đang ở chế độ private. Thành viên cần được cấp quyền truy cập trước
khi xem hoặc clone mã nguồn.

## Yêu cầu

- Git
- Node.js bản LTS hỗ trợ `--env-file` (Node.js 20.6 trở lên)
- npm

## Thiết lập lần đầu trên máy mới

```powershell
# Tải repository về máy
git clone https://github.com/Thien-FCD/ENTERPRISE_AI_CHATBOT.git

# Đi vào thư mục dự án
Set-Location .\ENTERPRISE_AI_CHATBOT

# Cài đúng các phiên bản dependency trong package-lock.json
npm ci

# Tạo file cấu hình môi trường trên máy này
Copy-Item .env.example .env
```

Chỉ cấu hình khóa bí mật trong file `.env` trên máy của bạn; không commit file
này. Khung dự án hiện tại không cần API key để chạy kiểm tra hoặc endpoint
health.

## Chạy ứng dụng

```powershell
npm start
```

Mặc định, server lắng nghe tại `127.0.0.1:8000`. Thay đổi `HOST` và `PORT`
trong `.env` nếu muốn đổi địa chỉ hoặc cổng.

## Kiểm tra

```powershell
npm run check
npm test
```

Endpoint kiểm tra trạng thái có tại `http://127.0.0.1:8000/health` và trả về
`{"status":"ok"}`.

## Quy trình phát triển

Thành viên cần quyền **Write** trên repository private này để push nhánh làm
việc. Không push trực tiếp lên `main`.

Bắt đầu mỗi việc từ `main` mới nhất:

```powershell
# Kiểm tra thay đổi còn dang dở trên máy
git status

# Cập nhật main trên máy từ GitHub
git switch main
git pull --ff-only origin main

# Tạo nhánh riêng cho việc này và chuyển sang nhánh đó
git switch -c feat/short-task-name
```

Sau khi sửa file, chạy kiểm tra, stage đúng các file liên quan, xem lại thay đổi
đã stage, tạo commit rồi push nhánh:

```powershell
# Chạy kiểm tra của dự án
npm run check
npm test

# Thay các đường dẫn ví dụ và tên nhánh bằng giá trị của việc bạn đang làm
git add src\app.js tests\api\health.test.js
git diff --cached
git commit -m "feat: mo ta thay doi"
git push -u origin feat/short-task-name
```

Tạo PR (pull request) từ nhánh làm việc vào `main`. Chờ được review và CI đạt
rồi mới merge. Nếu cần tạo thêm commit khi PR còn mở, push lên cùng nhánh bằng
`git push`; PR sẽ tự cập nhật. Sau khi PR được merge, cập nhật `main` rồi tạo
nhánh mới cho việc tiếp theo.
