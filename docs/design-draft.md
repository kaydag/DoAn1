# Green Habit — Phân tích và thiết kế hệ thống (bản nháp)

> Trạng thái: Bản đề xuất ban đầu để nhóm thảo luận, chưa phải thiết kế đã chốt.
>
> Mục tiêu: thống nhất các lớp dữ liệu chính trước khi triển khai backend và cơ sở dữ liệu.

## 1. Phạm vi thiết kế

Green Habit là ứng dụng web hỗ trợ người dùng học về môi trường và tiêu dùng xanh thông qua chủ đề, bài học, tài liệu và quiz; ghi nhận hành động xanh; đồng thời tra cứu/đánh giá sản phẩm bằng chức năng quét do thành viên phụ trách riêng.

Thiết kế nên ưu tiên phần giáo dục. Không cần xây dựng một hệ thống mini-game tổng quát hoặc một lớp quản lý mini-game linh hoạt nếu nhóm chỉ triển khai một hoạt động tương tác đơn giản.

## 2. Các lớp / thực thể đề xuất

### Tài khoản và phân quyền

#### `User`
Lưu tài khoản và thông tin cơ bản của người dùng.

- `id`
- `displayName`
- `email`
- `role` — ví dụ `USER` hoặc `ADMIN`
- `status` — ví dụ `ACTIVE` hoặc `LOCKED`
- `createdAt`

Ghi chú: Admin cũng là một `User`, chỉ khác ở `role`; chưa cần tạo lớp `Admin` riêng trừ khi sau này có dữ liệu riêng cho quản trị viên.

### Nội dung học tập

#### `Topic`
Một chủ đề học tập, ví dụ tiêu dùng xanh hoặc phân loại rác.

- `id`
- `title`
- `description`
- `order`
- `status`

#### `Lesson`
Một bài học thuộc một chủ đề.

- `id`
- `topicId`
- `title`
- `description`
- `content` hoặc `contentUrl`
- `order` — thứ tự/vị trí hiển thị gợi ý trên bản đồ học tập; không tự quyết định điều kiện mở khóa
- `status`

Nội dung có thể là văn bản hoặc liên kết đến video/tài liệu; nên thống nhất cách lưu trước khi code.

#### `LessonPrerequisite`
Quy định bài học nào phải hoàn thành trước khi người dùng được mở một bài học khác. Thực thể này giúp tạo đường học dạng cây/nhánh mà không cần cố định thứ tự bài học trong code.

- `id` (hoặc dùng khóa ghép gồm hai trường bên dưới)
- `lockedLessonId` — ID của bài học đang bị khóa cho đến khi thỏa điều kiện
- `requiredLessonId` — ID của bài học cần hoàn thành trước

Mỗi bản ghi biểu diễn **một điều kiện tiên quyết**. Ví dụ, nếu Lesson 3 chỉ được mở sau khi hoàn thành cả Lesson 2A và Lesson 2B, hãy tạo hai bản ghi:

| `lockedLessonId` | `requiredLessonId` |
|---|---|
| Lesson 3 | Lesson 2A |
| Lesson 3 | Lesson 2B |

Trong quy tắc đơn giản này, nhiều bản ghi cho cùng một `lockedLessonId` nghĩa là người dùng phải hoàn thành **tất cả** các bài học được liệt kê (`AND`). Nếu nhóm muốn cho phép mở khóa khi hoàn thành *một trong nhiều* bài học (`OR`), cần bổ sung quy tắc/nhóm điều kiện riêng; chưa cần làm phức tạp mô hình nếu dự án không có yêu cầu đó.

Nếu một bài học không có bản ghi `LessonPrerequisite`, có thể xem nó là bài học không có điều kiện tiên quyết (ví dụ bài đầu tiên của một nhánh). Cần thống nhất quy tắc này và kiểm tra điều kiện mở khóa ở backend, không chỉ ẩn bài học trên giao diện.

##### Quy tắc khi Admin chỉnh sửa lộ trình học

- Admin có thể thêm bài học mới và thay đổi các quan hệ tiên quyết giữa các bài học.
- Việc thay đổi quan hệ tiên quyết không làm mất trạng thái hoàn thành mà người dùng đã đạt được trước đó.
- Khi xác định trạng thái bài học, hệ thống ưu tiên giữ nguyên trạng thái `COMPLETED` đã được ghi nhận. Với các bài học chưa hoàn thành, hệ thống kiểm tra các điều kiện tiên quyết hiện tại để xác định bài học được mở khóa hay vẫn bị khóa.
- Người dùng có thể hoàn thành các bài học mới được thêm vào lộ trình mà không bắt buộc phải học lại những bài đã hoàn thành trước đó.

**Ví dụ:** Người dùng đã hoàn thành Lesson 1, Lesson 2 và Lesson 3. Sau đó, Admin thêm Lesson 4 vào giữa Lesson 2 và Lesson 3, đồng thời đặt Lesson 4 làm điều kiện tiên quyết của Lesson 3. Lesson 3 vẫn giữ trạng thái `COMPLETED` đối với người dùng này; Lesson 4 có thể được học riêng nếu người dùng muốn.

#### `LearningProgress`
Ghi nhận tiến độ học tập của một người dùng đối với một bài học.

- `id`
- `userId`
- `lessonId`
- `status` — ví dụ `NOT_STARTED` hoặc `COMPLETED`
- `startedAt`
- `completedAt`

Mỗi cặp `userId` + `lessonId` nên được xác định là duy nhất nếu mỗi người chỉ cần một trạng thái tiến độ cho mỗi bài học.

#### `Resource`
Tài liệu bổ sung hoặc tin tức môi trường.

- `id`
- `title`
- `description`
- `type` — ví dụ `ARTICLE`, `VIDEO`, `INFOGRAPHIC`, `NEWS`
- `url` hoặc `content`
- `status`
- `createdAt`

Nếu tin tức và tài liệu có quy trình quản lý khác nhau, nhóm có thể tách thành hai thực thể sau; ban đầu có thể dùng chung `Resource` để giảm độ phức tạp.

### Quiz và kết quả

#### `Quiz`
Một bài quiz, có thể liên kết với một chủ đề hoặc bài học.

- `id`
- `topicId` (có thể để trống)
- `lessonId` (có thể để trống)
- `title`
- `description`
- `status`

#### `Question`
Một câu hỏi thuộc một quiz.

- `id`
- `quizId`
- `content`
- `type`
- `order`

#### `AnswerOption`
Một lựa chọn trả lời của câu hỏi trắc nghiệm.

- `id`
- `questionId`
- `content`
- `isCorrect`

Nếu nhóm chỉ làm câu hỏi trắc nghiệm một lựa chọn, mô hình này là đủ cho phiên bản đầu. Nếu có dạng câu hỏi khác, cần thiết kế thêm sau.

#### `QuizAttempt`
Một lần người dùng làm một quiz.

- `id`
- `userId`
- `quizId`
- `score`
- `startedAt`
- `submittedAt`

#### `QuizResponse`
Câu trả lời của người dùng cho một câu hỏi trong một lần làm quiz.

- `id`
- `attemptId`
- `questionId`
- `selectedOptionId` (có thể để trống nếu chưa trả lời)
- `isCorrect`

Có thể bỏ `QuizResponse` nếu phiên bản đầu chỉ cần lưu điểm tổng; nên giữ nếu cần xem lại câu trả lời hoặc phân tích kết quả.

### Hành động xanh

#### `GreenAction`
Một hành động xanh do hệ thống cung cấp, ví dụ dùng bình nước cá nhân hoặc phân loại rác.

- `id`
- `title`
- `description`
- `points`
- `status`

#### `GreenActionLog`
Một lần người dùng ghi nhận đã thực hiện hành động xanh.

- `id`
- `userId`
- `greenActionId`
- `performedAt`
- `pointsEarned`

Đây là lịch sử phát sinh. Không nên lưu toàn bộ lịch sử trực tiếp trong `User`; mỗi lần ghi nhận tạo một bản ghi riêng.

#### `GreenActionSuggestion`
Một đề xuất hành động mới do người dùng gửi để Admin xem xét.

- `id`
- `userId`
- `title`
- `description`
- `status` — ví dụ `PENDING`, `APPROVED`, `REJECTED`
- `reviewedBy` (có thể để trống)
- `createdAt`
- `reviewedAt` (có thể để trống)

Nếu nhóm quyết định không triển khai chức năng đề xuất hành động ở phiên bản đầu, có thể hoãn thực thể này.

### Quét sản phẩm

#### `ProductScan` (phần cần thống nhất với thành viên phụ trách chức năng quét)
Nếu hệ thống lưu lịch sử quét, có thể cần thực thể ghi nhận:

- `id`
- `userId` (có thể để trống nếu cho phép khách chưa đăng nhập quét)
- `productName` hoặc `productId`
- `imageUrl` hoặc mã barcode (tùy cách triển khai)
- `greenScore`
- `resultSummary`
- `scannedAt`

Đây chỉ là đề xuất sơ bộ. Cần hỏi thành viên phụ trách cách nhận diện, nguồn dữ liệu sản phẩm và kết quả thực tế trước khi chốt lớp này.

## 3. Quan hệ chính

- Một `Topic` có nhiều `Lesson`.
- Một `Lesson` có thể có nhiều điều kiện tiên quyết thông qua `LessonPrerequisite`; mỗi bản ghi liên kết một bài học bị khóa (`lockedLessonId`) với một bài học cần hoàn thành trước (`requiredLessonId`). Một bài học cũng có thể là điều kiện tiên quyết cho nhiều bài học khác.
- Một `User` có nhiều `LearningProgress`; mỗi `LearningProgress` gắn với một `Lesson`.
- Một `Topic` hoặc `Lesson` có thể liên kết với nhiều `Quiz` (tùy quy tắc nhóm chọn).
- Một `Quiz` có nhiều `Question`.
- Một `Question` có nhiều `AnswerOption`.
- Một `User` có nhiều `QuizAttempt`; mỗi `QuizAttempt` thuộc một `Quiz`.
- Một `QuizAttempt` có nhiều `QuizResponse`.
- Một `User` có nhiều `GreenActionLog`; mỗi log tham chiếu một `GreenAction`.
- Một `User` có thể gửi nhiều `GreenActionSuggestion`; Admin duyệt các đề xuất này.
- Một `User` có thể có nhiều `ProductScan` nếu nhóm triển khai lưu lịch sử quét.

## 4. Các phần không nhất thiết cần lớp riêng

- `Dashboard`: nên là dữ liệu tổng hợp từ tiến độ học, kết quả quiz và lịch sử hành động xanh, không nhất thiết là một bảng/lớp lưu riêng.
- `Admin`: có thể dùng `User.role = ADMIN`, không nhất thiết cần lớp `Admin`.
- `LearningHistory`: có thể lấy từ `LearningProgress`, `QuizAttempt` và `QuizResponse`, không nhất thiết cần bảng lịch sử riêng.
- `MiniGame`: do nhóm chưa xác định sẽ xây dựng một hệ thống mini-game tổng quát hay chỉ một hoạt động tương tác cụ thể, chưa nên chốt lớp `MiniGame` hoặc phần quản lý mini-game riêng. Nếu triển khai, cần thiết kế theo đúng dạng trò chơi thực tế.

## 5. Sơ đồ quan hệ dạng chữ

```text
User
 ├── LearningProgress ── Lesson ── Topic
 │                         ↑  ↓
 │                 LessonPrerequisite
 │                 (lockedLessonId ↔ requiredLessonId)
 ├── QuizAttempt ── Quiz ── Question ── AnswerOption
 │       └── QuizResponse ─────────────┘
 ├── GreenActionLog ── GreenAction
 ├── GreenActionSuggestion
 └── ProductScan (nếu có lưu lịch sử)

Resource (nội dung bổ sung / tin tức)
```

Sơ đồ trên chỉ tóm tắt các liên kết chính; cần vẽ lại bằng UML Class Diagram hoặc ERD sau khi nhóm thống nhất thuộc tính và quy tắc.

## 6. Các quyết định nhóm cần chốt

- [ ] Nội dung bài học lưu trực tiếp trong database hay lưu URL đến nội dung/video?
- [ ] Nhiều điều kiện tiên quyết cho một bài học có yêu cầu hoàn thành tất cả bài trước đó (`AND`) không? (Bản nháp hiện đề xuất `AND`.)
- [ ] Quiz chỉ có câu hỏi trắc nghiệm một lựa chọn hay có nhiều dạng câu hỏi?
- [ ] Có cần lưu từng câu trả lời hay chỉ cần lưu điểm tổng?
- [ ] Hành động xanh có giới hạn số lần ghi nhận theo ngày không?
- [ ] Có triển khai người dùng đề xuất hành động xanh trong phiên bản đầu không?
- [ ] Chức năng quét có lưu lịch sử không, và dữ liệu sản phẩm đến từ đâu?
- [ ] Mini-game có nằm trong phạm vi triển khai thực tế không, hay chỉ giữ một hoạt động tương tác nhỏ?

## 7. Đề xuất bước tiếp theo

1. Cả hai thành viên đọc và chỉnh danh sách thực thể.
2. Thống nhất các chức năng thật sự sẽ triển khai trong phiên bản đầu.
3. Vẽ ERD cho cấu trúc dữ liệu; vẽ UML Class Diagram nếu môn học yêu cầu mô hình lớp hướng đối tượng.
4. Đối chiếu sơ đồ với use case trong Chương 3 để tránh thiết kế các chức năng nhóm không làm.
5. Sau khi thống nhất, cập nhật Chương 4 của báo cáo. Tài liệu này là ghi chú làm việc, không thay thế nội dung báo cáo chính thức.
