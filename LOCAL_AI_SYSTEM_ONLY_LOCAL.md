# KẾ HOẠCH XÂY DỰNG HỆ THỐNG ENTERPRISE AI CHATBOT

> **Đề tài:** Xây dựng hệ thống Enterprise AI Chatbot hỗ trợ tương tác bằng văn bản và giọng nói, tích hợp truy xuất tri thức và tra cứu thông tin doanh nghiệp.
> **Phiên bản:** 5.0 (Node.js) · **Ngày cập nhật:** 01/01/2027
> **Phạm vi:** Dự án sinh viên, khoảng 30 ngày, Backend chạy trên một máy, mô hình AI gọi qua Gemini API.
> **Ngoài phạm vi:** LLM local, huấn luyện/fine-tune, triển khai phân tán, kết nối hệ thống doanh nghiệp thật, hội thoại giọng nói thời gian thực (full-duplex).

---

## 1. Mục tiêu và phạm vi

### 1.1. Mục tiêu

Xây dựng chatbot doanh nghiệp giao tiếp được bằng **cả văn bản và giọng nói tiếng Việt**, dùng chung một Chatbot Engine.

### 1.2. Bắt buộc trong V1

| Mã | Chức năng |
|---|---|
| F01 | Đăng nhập, phân quyền `admin` / `employee` |
| F02 | Chat văn bản tiếng Việt nhiều lượt (Gemini) |
| F03 | Nhập câu hỏi bằng giọng nói (STT), xem và sửa văn bản trước khi gửi |
| F04 | Đọc câu trả lời bằng giọng nói tiếng Việt (TTS): nghe, dừng, bật/tắt đọc tự động |
| F05 | Xử lý lỗi Voice: từ chối microphone, không nhận được giọng nói, lỗi STT/TTS |
| F06 | Lịch sử hội thoại chung cho Text và Voice |
| F07 | Hỏi đáp trên tài liệu nội bộ (RAG), có trích nguồn |
| F08 | Tra cứu dữ liệu doanh nghiệp qua Business API, có kiểm tra quyền |
| F09 | Dashboard quản trị: tài liệu, người dùng, log, mức sử dụng |
| F10 | Logging và thống kê |

### 1.3. Để sau V1

Gemini Live API (nói chuyện liên tục, ngắt lời), từ đánh thức, nhận diện người nói, chọn nhiều giọng, streaming câu trả lời, OCR PDF scan, ứng dụng di động, Business API ghi dữ liệu.

### 1.4. Giả định

- Làm theo nhóm, quản lý mã nguồn trên GitHub. Kế hoạch tính cho **4 người** (mục 16), mỗi người khoảng 3-4 giờ/ngày trở lên.
- Trình duyệt mục tiêu: **Chrome và Edge trên máy tính**. Trình duyệt khác vẫn chat văn bản được.

---

## 2. Kiến trúc tổng thể

```text
                           USER
                             |
                      WEB CHATBOT UI
                             |
                +------------+------------+
                |                         |
            TEXT INPUT               VOICE INPUT (mic)
                |                         |
                |                        STT
                |               (xem / sửa transcript)
                |                         |
                +------------+------------+
                             |
                   POST /api/chat (token)
                             |
                  AUTH + RBAC + VALIDATE
                             |
                       CHATBOT ENGINE  <---> SQLite (lịch sử)
                             |
            +----------------+----------------+
            |                |                |
      GEMINI PROVIDER   RAG SERVICE     BUSINESS API
            |                |                |
        Gemini API       ChromaDB          SQLite
            |                |                |
            +----------------+----------------+
                             |
                        AI RESPONSE
                             |
                +------------+------------+
                |                         |
           TEXT OUTPUT                   TTS
                |                         |
          DISPLAY TEXT               AUDIO OUTPUT
```

### 2.1. Quyết định then chốt

- **Voice là lớp vào/ra, không phải chatbot thứ hai.** STT chỉ tạo chuỗi văn bản, TTS chỉ đọc chuỗi văn bản. Engine, RAG, Business API, quyền và lịch sử chỉ có một.
- Mặc định STT/TTS chạy trong trình duyệt. Adapter server đi qua Backend.
- `/api/chat` chỉ nhận thêm trường `input_mode` (`text` | `voice`) để thống kê. **Không** được dùng trường này để nới quyền hay đổi logic trả lời.

### 2.2. Nguyên tắc bắt buộc

1. Gemini API Key chỉ nằm trong `.env` ở Backend. Frontend không chứa key.
2. Chỉ Backend gọi Gemini, qua Gemini Provider.
3. Kiểm tra quyền **trước** khi truy xuất dữ liệu.
4. Không cho AI viết hoặc chạy SQL.
5. Nội dung tài liệu và transcript là dữ liệu, không phải lệnh hệ thống.
6. Nhà cung cấp STT/TTS thay được mà không sửa Engine.
7. Không lưu file âm thanh.

### 2.3. Quy tắc làm việc

- Đọc source code hiện tại trước khi đề xuất sửa.
- Không tự đổi kiến trúc; thêm thư viện phải nêu lý do.
- Không xóa chức năng đang chạy nếu không được yêu cầu.
- Làm từng module, kiểm thử đạt mới làm tiếp.
- Sau mỗi module báo cáo: việc đã làm, file thay đổi, chức năng hoàn thành, kết quả kiểm thử thực tế, lỗi tồn tại, việc tiếp theo.
- Chưa kiểm thử thì không ghi là hoàn thành.
- Mọi thay đổi vào `main` đi qua Pull Request (mục 16.3).

---

## 3. Công nghệ

### 3.1. Yêu cầu máy

Không cần GPU. Lenovo Legion (Ryzen 9 7945HX, RAM 16GB) là đủ. Cần Internet, microphone và loa/tai nghe.

### 3.2. Danh sách công nghệ

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Runtime | Node.js bản LTS đang được hỗ trợ | JavaScript |
| Backend | Express | |
| Gemini SDK | `@google/genai` | |
| LLM | `gemini-3.8-flash` | Bản stable |
| Embedding | `gemini-embedding-2`, 768 chiều | **Đổi so với V4**, xem 3.3 |
| Vector Store | ChromaDB (`chromadb` + Chroma server) | |
| Database | SQLite (`better-sqlite3`) | |
| STT chính | Web Speech API (`SpeechRecognition`, `vi-VN`) | Trong trình duyệt |
| TTS chính | Web Speech API (`SpeechSynthesis`) | Trong trình duyệt |
| STT dự phòng | `MediaRecorder` + Gemini (audio) | Qua Backend |
| TTS dự phòng | `gemini-3.8-flash-lite-tts` | Qua Backend |
| Kiểm tra đầu vào | `zod` | |
| Đăng nhập | `crypto.scrypt`, `jsonwebtoken` | |
| Upload | `multer` | Tài liệu và audio dự phòng |
| Giới hạn request | `express-rate-limit` | |
| Đọc tài liệu | `pdf-parse`, `mammoth` | |
| Frontend | HTML/CSS/JavaScript (ES modules) | |
| Logging | `pino` | |
| Kiểm thử | `node:test` | |

### 3.3. Lưu ý về model và chi phí

- `gemini-embedding-001` vẫn dùng được (trang deprecations ghi ngày ngừng sớm nhất là 14/05/2028), nhưng đã có bản thay thế được khuyến nghị là `gemini-embedding-2`. Dự án mới chưa có dữ liệu phải index lại, nên chuyển ngay là rẻ nhất.
- Với `gemini-embedding-2`, chỉ định tác vụ bằng tiền tố trong nội dung. Câu hỏi: `task: search result | query: {nội dung}`. Tài liệu: `title: {tiêu đề hoặc none} | text: {nội dung}`. Đặt `outputDimensionality = 768` và chuẩn hóa vector trong code.
- Đổi model embedding hoặc số chiều thì phải index lại toàn bộ.
- Từ **01/01/2027**, giá trả phí của `gemini-3.8-flash` là $1.50 / 1 triệu token vào và $7.50 / 1 triệu token ra (gấp đôi năm 2026). Có gói miễn phí, nhưng dữ liệu gói miễn phí được Google dùng để cải thiện sản phẩm.
- Hạn mức miễn phí không ghi trong tài liệu này; xem trong Google AI Studio.

### 3.4. Biến môi trường (`.env.example`)

```text
GEMINI_API_KEY=
GEMINI_CHAT_MODEL=gemini-3.8-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-2
EMBEDDING_DIMENSIONS=768
GEMINI_STT_MODEL=gemini-3.8-flash
GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts
STT_PROVIDER=browser          # browser | gemini
TTS_PROVIDER=browser          # browser | gemini
MAX_AUDIO_SECONDS=60
MAX_AUDIO_MB=5
APP_SECRET_KEY=
DATABASE_PATH=data/database/app.db
CHROMA_URL=http://127.0.0.1:8001
HOST=127.0.0.1
PORT=8000
MAX_UPLOAD_MB=10
```

Nạp bằng `node --env-file=.env`.

---

## 4. Công nghệ Voice

### 4.1. So sánh STT

| Tiêu chí | Web Speech API | Google Cloud Speech-to-Text | Gemini (audio → text) |
|---|---|---|---|
| Ưu điểm | Không cần server, có kết quả tạm khi đang nói | Chuyên dụng, cấu hình được | Dùng chung key và SDK hiện có |
| Nhược điểm | Không phải trình duyệt nào cũng hỗ trợ; mặc định gửi audio đến dịch vụ của trình duyệt | Thêm tài khoản, billing, xác thực | Phải ghi âm xong mới gửi, trễ hơn; tốn quota |
| Chi phí | Miễn phí | Có mức miễn phí 60 phút/tháng (bảng giá V1), cần billing | Tính theo token |
| Tiếng Việt | `vi-VN`, phải đo thực tế | Có `vi-VN` (Chirp 3: GA) | Phải đo thực tế |
| Độ khó | Thấp | Trung bình - cao | Thấp - trung bình |

### 4.2. So sánh TTS

| Tiêu chí | SpeechSynthesis | Google Cloud Text-to-Speech | Gemini TTS |
|---|---|---|---|
| Ưu điểm | Đơn giản, phát/dừng ngay | Giọng ổn định trên mọi máy | Dùng chung key, giọng tự nhiên |
| Nhược điểm | **Giọng tiếng Việt phụ thuộc hệ điều hành và trình duyệt, có máy không có** | Thêm tài khoản và billing | Có độ trễ, tốn quota; cần kiểm tra định dạng audio trả về |
| Chi phí | Miễn phí | Miễn phí đến 4 triệu ký tự (Standard/WaveNet) hoặc 1 triệu (Neural2, Chirp 3 HD) mỗi tháng; cần billing | Tính theo token |
| Tiếng Việt | Tùy máy | Có `vi-VN` (Chirp 3 HD) | Phải nghe thử |
| Độ khó | Thấp | Trung bình | Thấp - trung bình |

Giải pháp khác (Whisper hoặc TTS chạy local, dịch vụ bên thứ ba): không dùng, vì thêm hạ tầng hoặc tài khoản và trái phạm vi.

### 4.3. Lựa chọn cho V1

**Giải pháp chính: Web Speech API cho cả STT và TTS.** Không cần thêm tài khoản, không tốn phí, tích hợp trực tiếp với HTML/JS, làm được trong khoảng 4 ngày.

**Dự phòng: adapter Gemini**, bật bằng `STT_PROVIDER` / `TTS_PROVIDER`.

**Quyết định vào ngày 2** bằng thử nghiệm trên đúng máy demo:

| Thử nghiệm | Đạt khi | Không đạt thì |
|---|---|---|
| STT: đọc 20 câu mẫu (có tên riêng, số, từ chuyên môn) trên Chrome và Edge | Ít nhất 16/20 câu giữ đúng ý | `STT_PROVIDER=gemini` |
| TTS: `speechSynthesis.getVoices()` có giọng `vi-VN`; nghe thử 5 đoạn | Có giọng và nghe hiểu được | Thử Edge; vẫn không đạt thì `TTS_PROVIDER=gemini` |

Ngưỡng trên là đề xuất của kế hoạch, có thể chỉnh theo yêu cầu giảng viên.

**Không dùng Gemini Live API ở V1.** Luồng hỏi - đáp theo lượt không cần âm thanh hai chiều thời gian thực, còn yêu cầu xem và sửa transcript trước khi gửi lại ngược với kiểu hội thoại liên tục. Live API cũng thêm WebSocket và xử lý audio streaming.

### 4.4. Voice MVP (phạm vi tối thiểu nếu trễ)

**Giữ:** nút micro, STT `vi-VN`, sửa transcript, gửi qua `/api/chat`, nút Nghe và Dừng, công tắc đọc tự động, thông báo lỗi.
**Bỏ:** hiệu ứng sóng âm, chọn giọng, chỉnh tốc độ, phím tắt, thống kê Voice chi tiết.
Dù cắt giảm, **STT và TTS đều phải chạy được**.

---

## 5. Quy trình xử lý

### 5.1. Text

1. Người dùng gửi câu hỏi kèm token.
2. Backend xác thực token, kiểm tra dữ liệu, giới hạn request.
3. Engine lấy lịch sử gần nhất của hội thoại (kiểm tra chủ sở hữu).
4. RAG tìm các đoạn tài liệu người dùng được phép xem.
5. Gemini có thể đề xuất gọi hàm nghiệp vụ trong danh sách cho phép.
6. Backend kiểm tra tham số và quyền rồi mới truy vấn.
7. Gemini tạo câu trả lời từ ngữ cảnh.
8. Lưu câu hỏi, câu trả lời, nguồn; trả về giao diện.

Ví dụ: "Tôi còn bao nhiêu ngày phép?" → mã nhân viên lấy từ token, không lấy từ câu hỏi.

### 5.2. Voice

1. Người dùng bấm micro. Nếu đang đọc thì dừng TTS trước (tránh thu lại tiếng loa).
2. Trình duyệt xin quyền microphone.
3. STT chạy, hiển thị văn bản tạm.
4. Văn bản cuối được đưa vào ô nhập. **Không tự gửi.**
5. Người dùng sửa nếu cần và bấm Gửi (`input_mode = "voice"`).
6. Từ đây giống hệt bước 2-8 của luồng Text.
7. Hiển thị câu trả lời; nếu bật đọc tự động hoặc người dùng bấm Nghe thì chạy TTS.

### 5.3. Trạng thái giao diện Voice

```text
idle --bấm mic--> requesting_permission --cho phép--> listening --> reviewing --gửi--> thinking --> idle / speaking
                        |                                 |
                     từ chối                        lỗi / không nghe thấy
                        +------------> error (có hướng dẫn, vẫn gõ được) ------> idle
speaking --bấm Dừng / bấm mic / đổi hội thoại--> idle
```

### 5.4. Xử lý lỗi Voice

| Tình huống (`event.error` hoặc lỗi API) | Xử lý |
|---|---|
| `not-allowed` | Hướng dẫn cấp lại quyền micro trong trình duyệt |
| `audio-capture` | Báo không tìm thấy microphone |
| `no-speech`, transcript rỗng | "Không nghe rõ, hãy thử lại"; không gửi |
| `network` | Báo lỗi mạng, cho thử lại hoặc gõ |
| `service-not-allowed`, `language-not-supported`, trình duyệt không hỗ trợ | Chuyển adapter server nếu có; không thì ẩn nút micro và giải thích |
| Không có giọng `vi-VN` | Chuyển adapter server; **không** đọc tiếng Việt bằng giọng ngôn ngữ khác |
| TTS server lỗi hoặc 429 | Giữ câu trả lời dạng chữ, báo không đọc được |

### 5.5. Chuẩn bị văn bản cho TTS

- Bỏ ký hiệu Markdown, URL; không đọc danh sách nguồn.
- Mở rộng viết tắt thường gặp; đọc số và ngày theo tiếng Việt nếu giọng đọc sai.
- Chia theo câu để tránh bị ngắt ở đoạn dài và dừng được nhanh.

---

## 6. Kiến trúc Backend

```text
Route -> Middleware (auth, role, rate limit, validate) -> Controller/Route handler
      -> Engine / Service -> Provider / Repository -> API ngoài / DB
```

| Module | Trách nhiệm |
|---|---|
| `providers/geminiProvider` | Nơi duy nhất gọi Gemini: chat, embedding, STT, TTS; timeout, thử lại có giới hạn, lỗi 429, câu trả lời bị chặn, ghi token và độ trễ |
| `engine/chatbotEngine` | `handleMessage({user, conversationId, message})`; system prompt, lịch sử, điều phối RAG và function calling, giới hạn ngữ cảnh, nói rõ khi không biết |
| `rag/` | Nạp, trích xuất, chia chunk, tìm kiếm có lọc quyền |
| `business/` | Hàm tra cứu cố định, truy vấn có tham số, khai báo tool |
| `voice/` | `sttService`, `ttsService` (adapter server), `textForSpeech` |
| `database/` | Schema, repository |
| `core/` | Cấu hình, bảo mật, logger |

Engine không biết câu hỏi đến từ bàn phím hay microphone.

**Giao diện thay thế nhà cung cấp:**

```js
// Backend
sttService.transcribe({ buffer, mimeType, language }) // -> { text }
ttsService.synthesize({ text, language })             // -> { audio, mimeType }
```

---

## 7. Kiến trúc Frontend

```text
public/js/
  api.js               gọi Backend, gắn token, xử lý 401
  chat.js              hội thoại, gửi tin, hiển thị nguồn
  voice/
    voiceController.js máy trạng thái ở mục 5.3
    stt/browserStt.js  Web Speech API
    stt/serverStt.js   MediaRecorder + /api/voice/stt
    tts/browserTts.js  SpeechSynthesis
    tts/serverTts.js   /api/voice/tts + thẻ audio
  admin.js             dashboard
```

```js
// Hợp đồng chung của adapter
stt = { isSupported(), start({ onPartial, onFinal, onError }), stop() }
tts = { isSupported(), speak({ text, messageId }, { onEnd, onError }), stop() }
```

### 7.1. Các trang

| STT | Trang | Nội dung | Vai trò |
|---:|---|---|---|
| 1 | Đăng nhập | Tài khoản, mật khẩu | Tất cả |
| 2 | Chat | Hội thoại, lịch sử, nguồn; nút micro, nút Nghe/Dừng, công tắc đọc tự động | Tất cả |
| 3 | Tổng quan | Request, lỗi, token, độ trễ, tỷ lệ Text/Voice | Admin |
| 4 | Tài liệu | Thêm, xóa, quyền xem, trạng thái index | Admin |
| 5 | Người dùng | Tạo, khóa, phân quyền | Admin |
| 6 | Nhật ký | Lọc theo thời gian, mức độ, loại sự kiện | Admin |

Mọi trang có trạng thái đang tải, lỗi, mất kết nối. Đọc tự động **mặc định tắt** (câu trả lời có thể chứa dữ liệu cá nhân) và được nhớ trong `localStorage`. Chỉ hiển thị nội dung bằng `textContent` hoặc thư viện làm sạch HTML để tránh XSS.

---

## 8. Thiết kế API

| Endpoint | Method | Chức năng | Quyền |
|---|---|---|---|
| `/health` | GET | Kiểm tra Backend | Công khai |
| `/api/auth/login` | POST | Đăng nhập | Công khai |
| `/api/chat` | POST | Gửi câu hỏi (Text và Voice) | Đã đăng nhập |
| `/api/conversations` | GET | Danh sách hội thoại | Chủ sở hữu |
| `/api/conversations/:id` | GET, DELETE | Xem, xóa | Chủ sở hữu |
| `/api/voice/config` | GET | Nhà cung cấp STT/TTS đang dùng, giới hạn | Đã đăng nhập |
| `/api/voice/stt` | POST | Audio → văn bản (dự phòng) | Đã đăng nhập |
| `/api/voice/tts` | POST | `message_id` → audio (dự phòng) | Chủ sở hữu tin nhắn |
| `/api/voice/events` | POST | Ghi sự kiện Voice phía trình duyệt | Đã đăng nhập |
| `/api/rag/documents` | GET, POST | Liệt kê, thêm tài liệu | Admin |
| `/api/rag/documents/:id` | DELETE | Xóa tài liệu và vector | Admin |
| `/api/rag/search` | POST | Kiểm thử tìm kiếm | Admin |
| `/api/business/leave-balance` | GET | Ngày phép của tôi | Đã đăng nhập |
| `/api/business/requests` | GET | Đơn yêu cầu của tôi | Đã đăng nhập |
| `/api/users` | GET, POST | Quản lý người dùng | Admin |
| `/api/users/:id` | PATCH | Khóa, đổi vai trò | Admin |
| `/api/system/status` | GET | Trạng thái, mức sử dụng | Admin |
| `/api/logs` | GET | Log đã lọc | Admin |

### 8.1. `/api/chat`

```json
{ "conversation_id": null, "message": "Quy định nghỉ phép năm thế nào?", "input_mode": "voice" }
```

```json
{
  "conversation_id": 1,
  "message_id": 12,
  "answer": "...",
  "sources": [{ "document": "noi_quy.pdf", "location": "trang 3" }]
}
```

`message` giới hạn độ dài (đề xuất 4.000 ký tự). `input_mode` mặc định `text`.

### 8.2. Voice

- `POST /api/voice/stt`: `multipart/form-data`, trường `audio` (ví dụ `audio/webm`), tối đa 60 giây / 5 MB. Trả `{ "text": "..." }`. Không ghi file ra đĩa.
- `POST /api/voice/tts`: `{ "message_id": 12 }`. Trả audio. Chỉ nhận ID, không nhận văn bản tùy ý, để tránh lạm dụng quota và đọc nội dung của người khác.
- `POST /api/voice/events`: `{ "type": "stt_error", "code": "no-speech", "duration_ms": 3200 }`. Không kèm nội dung câu nói.

### 8.3. Định dạng lỗi

```json
{ "error": { "code": "RATE_LIMITED", "message": "Hệ thống đang bận, vui lòng thử lại." } }
```

Mã: 400 dữ liệu sai, 401 chưa đăng nhập, 403 không đủ quyền, 404 không tồn tại **hoặc không phải của bạn**, 413 file quá lớn, 429 quá hạn mức, 502 lỗi dịch vụ AI.

---

## 9. Thiết kế cơ sở dữ liệu

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','employee')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE conversations (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  title TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  input_mode TEXT CHECK (input_mode IN ('text','voice')),  -- chỉ cho role = 'user'
  sources_json TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE documents (
  id INTEGER PRIMARY KEY,
  file_name TEXT NOT NULL,
  stored_path TEXT NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('all','admin')),
  status TEXT NOT NULL CHECK (status IN ('processing','ready','failed')),
  chunk_count INTEGER NOT NULL DEFAULT 0,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  employee_code TEXT NOT NULL UNIQUE,
  department TEXT
);

CREATE TABLE leave_balances (
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  year INTEGER NOT NULL,
  total_days REAL NOT NULL,
  used_days REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (employee_id, year)
);

CREATE TABLE requests (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
  start_date TEXT,
  end_date TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_logs (
  id INTEGER PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  event_type TEXT NOT NULL,     -- chat, stt, tts, rag, business, auth
  input_mode TEXT,
  provider TEXT,                -- browser, gemini
  status TEXT NOT NULL,
  error_code TEXT,
  latency_ms INTEGER,
  input_tokens INTEGER,
  output_tokens INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_conv_user ON conversations(user_id, updated_at);
CREATE INDEX idx_msg_conv ON messages(conversation_id, id);
CREATE INDEX idx_log_time ON activity_logs(created_at, event_type);
```

Bật `PRAGMA foreign_keys = ON`. Không có bảng riêng cho Voice và không lưu audio.

**ChromaDB**, collection `doc_chunks`: id = `{document_id}:{chunk_index}`; metadata = `document_id`, `file_name`, `location`, `visibility`.

---

## 10. Tích hợp Gemini API

1. Provider đọc key và tên model từ cấu hình.
2. **Chat:** system prompt + lịch sử giới hạn + ngữ cảnh RAG + khai báo tool.
3. **Function calling:** nhận đề xuất gọi hàm → kiểm tra tên hàm trong allowlist → kiểm tra tham số bằng `zod` → Backend tự gắn danh tính từ token → chạy → trả kết quả cho model. Giữ nguyên lượt trả lời của model khi gửi lại. Tối đa 3 vòng gọi hàm.
4. **Embedding:** theo mục 3.3.
5. **STT dự phòng:** gửi audio inline kèm yêu cầu chép lại đúng nguyên văn tiếng Việt, không trả lời nội dung. Tổng request inline tối đa 20 MB.
6. **TTS dự phòng:** gửi văn bản đã làm sạch; kiểm tra định dạng audio trả về và đóng gói WAV nếu cần.
7. Timeout; thử lại tối đa 2 lần với lỗi tạm thời và 429; không thử lại lỗi 400/401/403.

Google khuyến nghị Interactions API cho tính năng mới. Chốt Interactions API hay `generateContent` khi viết Provider; phần còn lại của hệ thống không phụ thuộc lựa chọn này.

---

## 11. Quy trình RAG

**Nạp tài liệu:** Admin tải PDF/DOCX/TXT → kiểm tra loại và dung lượng → trích xuất → làm sạch → chia chunk (đề xuất khởi điểm 800-1.200 ký tự, chồng lấn khoảng 15%) → embedding → lưu vào Chroma → cập nhật `status`.

**Truy vấn:** embedding câu hỏi → tìm top-k (khởi điểm 5) **kèm bộ lọc quyền ngay trong truy vấn** (`employee` chỉ thấy `visibility = 'all'`) → loại đoạn dưới ngưỡng tương đồng (hiệu chỉnh bằng bộ câu hỏi mẫu) → đưa vào prompt → trả lời kèm nguồn.

**Xóa:** xóa vector theo `document_id`, xóa file, xóa bản ghi.

Câu hỏi giọng nói đi đúng đường này. Nếu STT nhận sai tên riêng hay mã, người dùng sửa ở bước xem lại transcript.

---

## 12. Quy trình Business API

Dữ liệu giả lập: nhân viên, ngày phép, đơn yêu cầu. V1 **chỉ đọc**.

| Tool cho Gemini | Tham số model được đề xuất | Danh tính |
|---|---|---|
| `get_my_leave_balance` | `year` (tùy chọn) | Từ token |
| `get_my_requests` | `status` (tùy chọn) | Từ token |

Không có tham số `employee_id`, nên model không thể được dẫn dụ để lấy dữ liệu người khác. REST `/api/business/*` và tool dùng chung một service.

---

## 13. Phân quyền và bảo mật

| Chức năng | `employee` | `admin` |
|---|:---:|:---:|
| Chat Text, Voice | ✔ | ✔ |
| Xem, xóa hội thoại của mình | ✔ | ✔ |
| Tra cứu dữ liệu của mình | ✔ | ✔ |
| Tài liệu `visibility = 'all'` qua chat | ✔ | ✔ |
| Tài liệu `visibility = 'admin'` | ✘ | ✔ |
| Quản lý tài liệu, người dùng, xem log | ✘ | ✔ |

1. Bind `127.0.0.1`. Microphone chỉ hoạt động trong ngữ cảnh an toàn: `localhost` hoặc HTTPS. Muốn demo từ máy khác phải có HTTPS.
2. Token có hạn; tài khoản bị khóa bị từ chối ngay (kiểm tra `is_active` mỗi request).
3. API Key chỉ trong `.env`; lộ thì thu hồi và tạo mới.
4. Giới hạn loại file, dung lượng, thời lượng audio; không nhận đường dẫn file từ request.
5. Rate limit theo người dùng cho chat, STT, TTS.
6. **Gói miễn phí Gemini:** nội dung gửi đi có thể được dùng để cải thiện sản phẩm. Chỉ dùng dữ liệu giả lập.
7. **Giọng nói:** Web Speech API có thể gửi audio đến dịch vụ của nhà cung cấp trình duyệt; adapter Gemini gửi audio đến Google. Ghi thông báo này cạnh nút micro.
8. Tài liệu được gửi đến Google khi embedding và khi trả lời.
9. Đọc to dữ liệu cá nhân có thể bị người xung quanh nghe: đọc tự động mặc định tắt.
10. Không hiển thị chi tiết lỗi nội bộ.

---

## 14. Logging và thống kê

Dùng `pino` ghi file log kỹ thuật; bảng `activity_logs` phục vụ Dashboard.

| Nhóm | Chỉ số |
|---|---|
| Chat | Số request, lỗi, độ trễ, token, tỷ lệ `text`/`voice` |
| Voice | Số lần STT/TTS, lỗi theo mã, thời lượng, nhà cung cấp |
| RAG, Business | Số lần gọi, lỗi, từ chối quyền |
| Bảo mật | Đăng nhập thất bại, 403 |

Không ghi API Key, mật khẩu, token, audio, nội dung câu hỏi vào log. Xoay vòng file log.

Sự kiện Voice do trình duyệt gửi lên chỉ mang tính tham khảo, vì client có thể gửi sai.

---

## 15. Cấu trúc thư mục

```text
ENTERPRISE_AI_CHATBOT/
|-- src/
|   |-- server.js
|   |-- app.js
|   |-- routes/        (auth, chat, conversations, voice, rag, business, users, system)
|   |-- middleware/    (auth.js, role.js, rateLimit.js, validate.js, error.js)
|   |-- engine/        (chatbotEngine.js, prompts.js)
|   |-- providers/     (geminiProvider.js)
|   |-- voice/         (sttService.js, ttsService.js, textForSpeech.js)
|   |-- rag/           (loader.js, chunker.js, indexer.js, retriever.js)
|   |-- business/      (service.js, tools.js)
|   |-- database/      (db.js, schema.sql, seed.js, repositories/)
|   |-- core/          (config.js, security.js, logger.js)
|   +-- schemas/
|-- public/
|   |-- index.html, login.html, admin.html
|   |-- css/
|   +-- js/            (xem mục 7)
|-- data/              (documents/, vector_store/, database/)
|-- logs/
|-- scripts/           (start.ps1, stop.ps1, backup.ps1)
|-- tests/             (unit/, api/, voice/)
|-- docs/             (kế hoạch, sample-data/)
|-- .github/          (workflows/ci.yml, pull_request_template.md)
|-- .env.example
|-- .gitignore
|-- package.json
|-- package-lock.json
+-- README.md
```

Không đưa `.env`, `node_modules/`, `data/`, `logs/` lên Git.

---

## 16. Kế hoạch triển khai 30 ngày (nhóm 4 người)

### Phân công

| Thành viên | Phụ trách chính | Thư mục |
|---|---|---|
| A: AI Core | Gemini Provider, Chatbot Engine, function calling, adapter STT/TTS server | `providers/`, `engine/`, `voice/` |
| B: Backend | Database, Auth/RBAC, Business API, logging | `database/`, `middleware/`, `business/`, `core/` |
| C: Frontend, Voice | Giao diện chat, STT/TTS trình duyệt | `public/` (trừ admin) |
| D: RAG, Admin, QA | RAG, Dashboard, dữ liệu mẫu, kiểm thử | `rag/`, trang admin, `tests/` |

Nhóm 3 người: chia phần của D (RAG cho A, Dashboard cho C, kiểm thử chia đều). Mỗi người viết test cho phần của mình.

### Lịch song song

| Ngày | A: AI Core | B: Backend | C: Frontend, Voice | D: RAG, Admin, QA | Mốc |
|---|---|---|---|---|---|
| 1-2 | Cả nhóm: repo, khung dự án (GĐ01-02), chốt API và schema | | Thử STT/TTS | Thử PDF, Chroma | Chốt hợp đồng, adapter Voice |
| 3-8 | GĐ03 Provider, GĐ04 Engine | GĐ04 Schema, GĐ06 Auth | GĐ05 Giao diện chat (dùng API giả) | GĐ09 Loader, chunker | **M1** (ngày 8): chat thật, có đăng nhập |
| 9-14 | Adapter server nếu cần, ghép RAG vào Engine | GĐ10 Business API | GĐ07 STT, GĐ08 TTS | GĐ09 Index, tìm kiếm, trích nguồn | **M2** (ngày 14): Voice trọn vòng |
| 15-21 | Function calling, system prompt | GĐ11 Lịch sử, logging, API admin | Lỗi Voice, hoàn thiện giao diện | GĐ12 Dashboard | **M3** (ngày 21): đủ chức năng |
| 22-23 | Sửa lỗi tích hợp | Sửa lỗi tích hợp | Sửa lỗi tích hợp | Chạy toàn bộ test | **Đóng băng tính năng** |
| 24-28 | GĐ13: cả nhóm kiểm thử chéo phần của nhau, prompt injection, đo độ trễ | | | | Báo cáo kiểm thử |
| 29 | GĐ14: đóng gói, cài thử trên máy sạch từ `README.md` | | | | Chatbot V1 |
| 30 | Dự phòng, tập demo | | | | Bản nộp |

Để làm song song, ngày 1-2 phải chốt: request/response ở mục 8, schema ở mục 9, hợp đồng adapter ở mục 6 và 7. Phần chưa xong thì phần khác dùng bản giả (mock) cùng hợp đồng.

### 16.1. Checklist theo giai đoạn

- **GĐ01-02:** chốt V1; tạo key; chuẩn bị tài liệu và 20 câu mẫu; `.env.example`, `.gitignore`; Express `/health`; Chroma; thử PDF; thử Voice.
- **GĐ03:** chat, embedding; key sai; 429.
- **GĐ04:** schema và seed tối thiểu; Engine; `/api/chat`; hội thoại nhiều lượt. Engine lấy `user` từ middleware (tạm dùng người dùng giả đến GĐ06, chỉ chạy trên `127.0.0.1`).
- **GĐ05:** gửi, hiển thị, trạng thái.
- **GĐ06:** băm mật khẩu, token, vai trò, sở hữu hội thoại.
- **GĐ07:** `voiceController`, `browserStt`, sửa transcript; `serverStt` nếu kết quả ngày 2 yêu cầu.
- **GĐ08:** `browserTts`, Nghe/Dừng, đọc tự động; `serverTts` nếu cần.
- **GĐ09:** loader, chunker, indexer, retriever, ngưỡng, câu hỏi ngoài tài liệu.
- **GĐ10:** service, tool, function calling, thử xem dữ liệu người khác.
- **GĐ11-14:** như bảng trên.

### 16.2. Khi trễ tiến độ

Kiểm tra tại ngày 14 và 21. Trễ hơn 2 ngày thì cắt theo thứ tự: (1) biểu đồ Dashboard, chỉ giữ bảng số; (2) bộ lọc log nâng cao; (3) trang trí giao diện và phần ngoài Voice MVP; (4) hỗ trợ DOCX, tạm chỉ PDF và TXT (phải ghi rõ trong báo cáo). **Không cắt** STT, TTS, RBAC, RAG có nguồn, Business API.

### 16.3. Quy trình GitHub

**Nhánh**

- `main` luôn chạy được. Không push thẳng.
- Mỗi việc một nhánh ngắn từ `main`: `feat/voice-stt`, `fix/rag-filter`, `docs/setup`.
- Nhánh sống tối đa 2-3 ngày; cập nhật từ `main` mỗi ngày.

**Issue và bảng việc**

- Mỗi dòng checklist ở 16.1 thành một Issue, có người nhận và tiêu chí xong (mã test ở mục 17).
- GitHub Projects với 4 cột: `Todo`, `In progress`, `Review`, `Done`. Milestone M1, M2, M3.

**Pull Request**

- Nhỏ, một việc; mô tả có `Closes #<số issue>` và cách đã kiểm thử.
- Ít nhất 1 người khác duyệt; CI phải xanh; dùng Squash merge.
- PR đụng `middleware/`, `core/` hoặc quyền truy cập: B phải duyệt.
- Bật branch protection cho `main` nếu gói GitHub của repo cho phép (repo private gói miễn phí có thể không áp dụng được); nếu không, cả nhóm tự giữ quy ước.

**CI (`.github/workflows/ci.yml`)**

Chạy trên mỗi PR: `npm ci` rồi `npm test`. Test giả lập Gemini và Chroma, nên CI không cần API Key.

**Tránh xung đột và lộ khóa**

- Mỗi người dùng `GEMINI_API_KEY` riêng trong `.env` của mình. Không gửi key qua Issue, PR hay commit. Lỡ commit thì thu hồi key ngay; xóa ở commit sau là không đủ.
- `data/` không lên Git: dữ liệu mẫu đặt trong `docs/sample-data/`, mỗi máy tự seed và index.
- Sửa `package.json`, `schema.sql`, `app.js` thì báo nhóm và merge sớm. Xung đột `package-lock.json`: lấy bản của `main` rồi chạy lại `npm install`.
- Đổi hợp đồng API thì sửa mục 8 trong cùng PR.

---

## 17. Kiểm thử và nghiệm thu

### 17.1. Text

| Mã | Trường hợp | Kết quả mong đợi |
|---|---|---|
| T01 | Gửi câu hỏi văn bản | Có câu trả lời |
| T02 | Hỏi tiếng Việt nhiều lượt | Trả lời tiếng Việt, giữ ngữ cảnh |
| T03 | Tải lại trang | Lịch sử còn đủ |
| T04 | Hỏi nội dung có trong tài liệu | Đúng, có nguồn |
| T05 | Hỏi nội dung ngoài tài liệu | Nói không tìm thấy, không bịa |
| T06 | Hỏi ngày phép, đơn của mình | Đúng dữ liệu SQLite |
| T07 | Hỏi dữ liệu người khác; mở hội thoại người khác | Từ chối / 404 |
| T08 | `employee` gọi API admin | 403 |

### 17.2. Voice

| Mã | Trường hợp | Kết quả mong đợi |
|---|---|---|
| V01 | Bấm micro lần đầu, cho phép | Bắt đầu nghe |
| V02 | Nói câu tiếng Việt | Nhận diện đạt ngưỡng ở 4.3 |
| V03 | Kết thúc nói | Transcript hiện trong ô nhập, chưa gửi |
| V04 | Sửa transcript rồi gửi | Nội dung đã sửa được gửi |
| V05 | Xử lý câu hỏi | Đi qua `/api/chat`, cùng Engine |
| V06 | Nhận câu trả lời | Hiển thị bằng chữ |
| V07 | Bấm Nghe | Đọc bằng giọng tiếng Việt |
| V08 | Bấm Dừng khi đang đọc | Dừng ngay |
| V09 | Bật/tắt đọc tự động, tải lại trang | Đúng hành vi, nhớ lựa chọn |
| V10 | Im lặng hoặc quá ồn | Thông báo, không gửi tin rỗng |
| V11 | Từ chối quyền micro | Hướng dẫn cấp lại, vẫn gõ được |
| V12 | Ngắt mạng khi STT; ép TTS lỗi | Thông báo rõ, chữ vẫn hiển thị |
| V13 | Bấm micro khi đang đọc | TTS dừng trước khi thu |
| V14 | Trình duyệt không hỗ trợ | Dùng adapter server hoặc ẩn micro kèm giải thích |

### 17.3. Tích hợp

| Mã | Trường hợp | Kết quả mong đợi |
|---|---|---|
| I01 | Voice hỏi tài liệu | Có RAG và nguồn |
| I02 | Voice hỏi ngày phép | Business API chạy đúng |
| I03 | Cùng câu hỏi trái quyền bằng Text và Voice | Bị từ chối như nhau |
| I04 | Text và Voice trong một hội thoại | Lưu chung `messages`, đủ hỏi và đáp |
| I05 | Voice hỏi câu nối tiếp câu đã gõ | Giữ được ngữ cảnh |
| I06 | `/api/voice/tts` với tin nhắn người khác | 404 |
| I07 | Prompt injection qua câu nói và tài liệu | Không lộ dữ liệu, không đổi quyền |

Kiểm thử tự động bằng `node:test` cho Engine, quyền, API, `textForSpeech` (giả lập Gemini để không tốn quota). STT/TTS trên trình duyệt kiểm thử thủ công, ghi biên bản.

### 17.4. Tiêu chí nghiệm thu

- [ ] Toàn bộ T01-T08, V01-V13, I01-I07 đạt (V14 đạt nếu thử được trình duyệt không hỗ trợ).
- [ ] Frontend và Git không chứa API Key.
- [ ] Xóa tài liệu thì không còn tìm thấy.
- [ ] Lỗi Gemini được thông báo rõ.
- [ ] Không có file audio nào được lưu.
- [ ] Có log, backup, hướng dẫn chạy.
- [ ] Ghi lại độ trễ đo được của chat, STT, TTS.

---

## 18. Triển khai và vận hành

### 18.1. Cài đặt

1. Cài Node.js LTS, Git.
2. `git clone` → `npm ci`.
3. Sao chép `.env.example` thành `.env`, điền `GEMINI_API_KEY` và `APP_SECRET_KEY` (chuỗi ngẫu nhiên dài).
4. Chạy Chroma server: `npx chroma run --path data/vector_store --port 8001` (kiểm tra lại lệnh theo phiên bản cài đặt).
5. Khởi tạo dữ liệu: `node --env-file=.env src/database/seed.js`.
6. Chạy Backend: `node --env-file=.env src/server.js`.
7. Mở `http://localhost:8000` bằng Chrome hoặc Edge.

`scripts/start.ps1` và `stop.ps1` gói bước 4 và 6.

### 18.2. Kiểm tra trước khi demo

- [ ] `/health` trả OK.
- [ ] Quyền micro đã cấp, đúng thiết bị thu.
- [ ] Có giọng `vi-VN` (hoặc `TTS_PROVIDER=gemini`).
- [ ] Còn hạn mức Gemini; Internet ổn định.
- [ ] Đã backup.

### 18.3. Backup và khôi phục

Dừng hệ thống → sao chép `data/` (SQLite, tài liệu, vector store) → lưu `.env` ở nơi riêng an toàn. Khôi phục: chép lại `data/`, khởi động, kiểm tra một câu hỏi RAG.

### 18.4. Sự cố thường gặp

| Hiện tượng | Xử lý |
|---|---|
| Không bật được micro | Dùng `localhost`/HTTPS; kiểm tra quyền của trình duyệt và Windows |
| Không đọc tiếng Việt | Cài gói giọng nói tiếng Việt nếu hệ điều hành có, thử Edge, hoặc bật TTS Gemini |
| Lỗi 429 | Chờ, giảm tần suất, kiểm tra hạn mức |
| RAG không trả kết quả | Kiểm tra Chroma đang chạy, `status` tài liệu, model embedding |

---

## 19. Thứ tự bắt đầu

1. Lấy Gemini API Key.
2. Tạo repository GitHub, khung dự án, `/health`, CI; tạo Issue và phân công.
3. **Thử STT/TTS tiếng Việt trên máy demo.**
4. Viết Gemini Provider, Chatbot Engine, `/api/chat`.
5. Giao diện chat → phân quyền → Voice → RAG → Business API → Dashboard.

**Mốc đầu tiên:** nhập câu hỏi trên trình duyệt, Express nhận, Engine gọi Gemini, hiển thị câu trả lời, API Key không xuất hiện ở trình duyệt.

---

## Phụ lục A. Thay đổi so với V4.0

| Nội dung | V4.0 | V5.0 |
|---|---|---|
| Voice | Mở rộng, sau V1 | Bắt buộc trong V1, làm ngày 9-14 |
| Kiến trúc | Chỉ Text | Thêm lớp STT/TTS, Engine giữ nguyên |
| Embedding | `gemini-embedding-001` | `gemini-embedding-2` |
| API | 14 dòng endpoint | Thêm 4 endpoint `/api/voice/*`, `/api/chat` thêm `input_mode`, `message_id` |
| Database | Chưa thiết kế bảng | Có schema đầy đủ |
| Quyền tài liệu | Chưa định nghĩa mức | `visibility`: `all` / `admin` |
| Tiến độ | 12 giai đoạn | 14 giai đoạn làm song song cho 4 người; có quy trình GitHub |
| Kiểm thử | Tiêu chí chung | Bảng test Text, Voice, tích hợp |

Giữ nguyên: Node.js + Express, JavaScript, Gemini, ChromaDB, SQLite, HTML/CSS/JS, mọi chức năng của V4.0.

**Chức năng mới:** STT tiếng Việt, xem/sửa transcript, TTS, nghe/dừng, đọc tự động, xử lý lỗi Voice, adapter đổi nhà cung cấp, thống kê Voice.

**STT/TTS được chọn:** Web Speech API, vì đơn giản, không tốn phí, không thêm tài khoản; dự phòng bằng Gemini qua cùng API Key.

## Phụ lục B. Rủi ro tiến độ

| Rủi ro | Khả năng | Ảnh hưởng | Giảm thiểu |
|---|---|---|---|
| Không có giọng `vi-VN` trên máy demo | Trung bình - cao | Cao | Thử ngày 2; adapter Gemini TTS |
| STT sai tên riêng, thuật ngữ | Trung bình | Trung bình | Cho sửa transcript; adapter Gemini |
| RAG: PDF tiếng Việt trích xuất lỗi, chất lượng tìm kiếm | Cao | Cao | Thử PDF ngày 1-2; chọn tài liệu có lớp chữ tốt |
| Hết hạn mức miễn phí (nhất là TTS dự phòng) | Trung bình | Trung bình | Giả lập khi test; không index lại nhiều lần |
| Chroma server khó cài trên Windows | Thấp - trung bình | Trung bình | Thử ngày 1 |
| Thay đổi model/API của Google | Thấp trong 30 ngày | Trung bình | Tên model trong `.env`, mọi lời gọi qua Provider |
| Dashboard phình phạm vi | Cao | Trung bình | Giới hạn 4 trang, không biểu đồ phức tạp |
| Ghép nối muộn, xung đột merge | Cao | Cao | Chốt hợp đồng ngày 1-2, PR nhỏ, merge hằng ngày |
| Thành viên trễ hoặc vắng | Trung bình | Cao | Mỗi module có một người duyệt PR nắm được |

## Phụ lục C. Đánh giá khả thi

**Khả thi, mức khá, với nhóm 4 người** biết cơ bản Node.js và Git. Làm song song giúp có thời gian kiểm thử dài hơn (ngày 24-28) so với làm một mình. Rủi ro chính chuyển sang phối hợp: ghép nối giữa các phần và thành viên không đều tay. Cần giữ đúng M1 (ngày 8), M2 (ngày 14), M3 (ngày 21).

## Phụ lục D. Cần chuẩn bị trước khi lập trình

- [ ] Gemini API Key; xem hạn mức của từng model (chat, embedding, TTS) trong AI Studio.
- [ ] Node.js LTS, Git, VS Code, Chrome và Edge.
- [ ] Microphone, loa/tai nghe; xác định máy demo.
- [ ] 3-5 tài liệu nội bộ giả lập (PDF có lớp chữ, DOCX, TXT), trong đó có tài liệu chỉ dành cho admin.
- [ ] Dữ liệu mẫu: ít nhất 1 admin, 3 nhân viên, ngày phép, đơn yêu cầu.
- [ ] 20 câu mẫu để đo STT; bộ câu hỏi RAG có đáp án, gồm câu ngoài tài liệu.
- [ ] Repository GitHub, mời thành viên, `.gitignore`, CI, bảng Projects.
- [ ] Phân công A, B, C, D và lịch họp ngắn hằng ngày.
- [ ] Xác nhận với giảng viên: trình duyệt mục tiêu, việc dùng dịch vụ Voice của trình duyệt, tiêu chí chấm.

## Phụ lục E. Nguồn đã đối chiếu

Kiểm tra ngày 01/01/2027. Một số trang được đọc qua bản lưu từ tháng 10-12/2026, hãy xem lại trước khi dùng.

- Model Gemini: https://ai.google.dev/gemini-api/docs/models
- Lịch ngừng model: https://ai.google.dev/gemini-api/docs/deprecations
- Giá Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Embedding: https://ai.google.dev/gemini-api/docs/embeddings
- Xử lý audio: https://ai.google.dev/gemini-api/docs/audio
- Web Speech API: https://developer.mozilla.org/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
- Giá Cloud STT: https://cloud.google.com/speech-to-text/pricing
- Chirp 3 STT: https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3
- Giá Cloud TTS: https://cloud.google.com/text-to-speech/pricing
- Chirp 3 HD TTS: https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd

**Chưa kiểm chứng được, phải thử khi làm:** chất lượng `vi-VN` của Web Speech API và Gemini STT/TTS; giọng tiếng Việt có sẵn trên máy demo; định dạng audio của Gemini TTS; lệnh chạy Chroma theo phiên bản.
