nm# Hướng Dẫn Chi Tiết Xây Dựng Ứng Dụng DailyPlan Từ Cơ Bản Đến Hoàn Thiện

Tài liệu này cung cấp lộ trình hướng dẫn (tutorial) để xây dựng ứng dụng Mobile DailyPlan từ đầu. Đặc biệt, theo sát tài liệu này có liệt kê **toàn bộ các hàm (functions), các giao diện (màn hình/screens), và các components** đã cấu thành nên hệ thống.

---

## 1. Kiến Trúc Mở Rộng: Clean Architecture & Context API

Dự án áp dụng **Clean Architecture** kết hợp với **Context API** của React Native để phân luồng dữ liệu thông minh và tách biệt giao diện.
Hệ thống được chia thành 4 lớp:
1. **Domain**: Các định dạng dữ liệu (Interface) gốc, không sử dụng bất kỳ thư viện ngoài nào.
2. **Infrastructure**: Quản lý CSDL vật lý (SQLite) và thông báo Device (Notifications).
3. **Application**: Nơi lên kế hoạch tạo các lớp nghiệp vụ trung gian (Hiện tại dự án đang tối ưu hoá bằng cách bỏ qua lớp này và sử dụng trực tiếp Controller Context cho tốc độ).
4. **Presentation**: Lớp giao diện chứa Visual Components, Màn hình, và Controllers (Quản lý State).

---

## 2. Danh Sách Đầy Đủ: Các Screen, Component Và Hàm

Bảng sau liệt kê tất cả các tài nguyên mã nguồn vật lý (Source codes) cấu thành nên ứng dụng:

### 2.1. Lớp Presentation (Giao Diện & UI State)
Lớp này là nơi bạn thấy trên màn hình điện thoại (thư mục `src/presentation/`).

| Loại | Tên File | Vai trò và Các Hàm (Functions) bên trong |
| :--- | :--- | :--- |
| **Màn Hình (Screens)** | `newTask.tsx` | Màn hình Form tạo mới tác vụ. <br/>- `handleConfirm()`: Validate thời gian startDate/endDate, cảnh báo lỗi, gọi lệnh `addTask`.<br/>- `handleCancel()`: Huỷ và quay lại màn hình chính. |
| **Màn Hình (Screens)** | `editTask.tsx` | Màn hình Form sửa/xoá tác vụ. <br/>- `handleUpdate()`: Cập nhật object chứa sửa đổi xuống Data.<br/>- `handleDelete()`: Kích hoạt modal xoá và gọi DB.<br/>- `toggleStatus()`: Đổi trạng thái từ Chưa Khởi Tạo thành Hoàn Thành. |
| **Màn Hình (Screens)** | `wCelendar.tsx` | Màn hình Lịch Tuần (Weekly). <br/>- Sử dụng `getTasksForDate(date)` để chẻ list tasks ra từng ngày trong tuần theo vòng lặp. |
| **Màn Hình (Screens)** | `mCelendar.tsx` | Màn hình Lịch Tháng (Monthly). <br/>- Dùng lưới (Grid) hiển thị 30/31 ngày. Có hàm kiểm tra vòng lặp vòng lặp `Repeat` tháng. |
| **Màn Hình (Screens)** | `yCelendar.tsx` | Màn hình Lịch Năm (Yearly Overview). Liệt kê task dài hạn. |
| **Màn Hình (Screens)** | `thongKe.tsx` | Màn hình Thống Kê (Dashboard). <br/>- Gọi hàm lọc các tác vụ `isDone == true` để vẽ Biểu đồ tròn và thanh tiến độ. |
| **Component UI** | `TaskItem.tsx` | Nút hiển thị 1 công việc nhỏ gọn.<br/>- Nhận các Props: Tiêu đề, màu sắc, thời gian để render thẻ chữ nhật. Mặc định bo tròn và đổ bóng (Shadow). |
| **Component UI** | `CalendarHeader.tsx` | Render cụm Text tiêu đề hiển thị Tháng/Năm hiện tại và cụm 2 Nút "Tuần trước", "Tuần tiếp" (Next/Prev buttons). |
| **Component UI** | `StatCard.tsx` | Layout nhỏ dùng tính tỷ lệ % trên màn hình Thống kê. |
| **Controller Context**| `TaskContext.tsx` | Dùng Redux-like Context để truyền Data xuống các Màn hình không cần thông qua thẻ. Chứa các hàm cực kỳ quan trọng:<br/>- `loadTasks()`: Tải lại mảng tasks.<br/>- `addTask(task)`: Khởi tạo, gán `scheduleTaskReminder`.<br/>- `updateTask(id, args)` & `deleteTask(id)`.<br/>- `getTasksForDate(date)`: Lọc nhiệm vụ (Kiểm tra logic Lặp hàng ngày, Lặp một lần, Lặp hàng tháng). |

### 2.2. Lớp Infrastructure & Domain (Data & Nền tảng)
Lớp vận hành ẩn bên trong hệ thống (Hệ thống Database và Hợp đồng giao tiếp).

| Loại | Tên File | Vai trò và Các Hàm (Functions) bên trong |
| :--- | :--- | :--- |
| **Entity (Domain)** | `Task.ts` | File TypeScript định dạng interface `ITask` chứa: `id`, `title`, `description`, `note`, `startDate`, `startTime`, `endDate`, `endTime`, `repeat`, `reminder`, v.v... |
| **Interface (Domain)**| `TaskRepository.ts` | Quy định chuẩn mà Data phải theo (Tuân theo nguyên tắc Dependency Inversion - Lớp D). Khai báo rỗng hàm `getAllTasks`, `addTask`, `updateTask`. |
| **DB Connection** | `DatabaseConnection.ts` | **(Áp dụng Singleton Pattern)**.<br/>- `getDatabase()`: Nếu `dbInstance` tồn tại thì gọi lại thẳng, chạy lệnh `CREATE TABLE IF NOT EXISTS tasks(...)` đi kèm `ALTER TABLE` khi app nâng cấp bảng. |
| **Triển khai (Infra)** | `SQLiteTaskRepo.ts` | Lớp `SQLiteTaskRepo` implement interface từ tầng Domain. <br/>- Hàm `getAllTasks()`: Chạy lệnh `SELECT * FROM tasks` và map boolean `isDone === 1`.<br/>- Hàm `addTask()`: Tạo id bằng `Date.now()`, nhét các field xuống mảng array thông số cho query dấu `?`.<br/>- Hàm `updateTask()`, `deleteTask()`: Chạy logic biến SQL. |
| **Triển khai (Infra)** | `NotificationService.ts`| Quản lý nhắc nhở Device.<br/>- Hàm `scheduleTaskReminder(newTask)`: Tính toán thời gian (Ví dụ 10 phút trước `startTime`), dùng thư viện `expo-notifications` đăng ký vào máy người dùng. |

---

## 3. Bản Kế Hoạch Xây Dựng Ứng Dụng (Mức Cơ Bản Nhất)

Đây là các **BƯỚC (Phases)** lập trình giả định nếu phải xoá ứng dụng và làm lại. Bạn sẽ làm theo các bảng này từ trên xuống:

### Giai Đoạn 1: Móc nối và Setup Database
**Mục Tiêu:** App mở lên không hiển thị UI, nhưng phải có Log Database tạo bảng thành công.

| File Cần Tạo | Hàm cần viết trong File đó | Mục đích |
| :--- | :--- | :--- |
| `Task.ts` | Khai báo `interface Task { id, title... }` | Ràng buộc mọi nơi đều gõ đúng trường chữ. |
| `DatabaseConnection.ts` | `const getDatabase = async ()` | Gọi thư viện `expo-sqlite`, `execAsync("CREATE TABLE")`. Áp dụng Singleton. |
| `SQLiteTaskRepo.ts` | `async getAllTasks()`, `async addTask()` | Trừu tượng hóa dòng code kết nối thành Class. Tách logic SQL ra khỏi màn hình UI. |

### Giai Đoạn 2: Xây cấu trúc Lõi Data Toàn Cầu (Context API)
**Mục Tiêu:** Có một ống nối dây điện truyền Data từ Code Database sang Giao Diện Màn Hình.

| File Cần Tạo | Hàm cần viết trong File đó | Mục đích |
| :--- | :--- | :--- |
| `TaskContext.tsx` | `loadTasks()`, `addTask()`, `getTasksForDate()` | Chứa state tổng: `const [tasks, setTasks]`. Kết nối xuống class `SQLiteTaskRepo` ở trên. Cung cấp hàm hook `useTasks()` cho các file UI. |

### Giai Đoạn 3: Dựng Form Nhập Liệu (Write Components)
**Mục Tiêu:** Người dùng có thể nhấn Lưu và lưu được Task xuống Database thật.

| File Cần Tạo | Hàm cần viết trong File đó | Mục đích |
| :--- | :--- | :--- |
| `newTask.tsx` | - Khai báo 15 state `useState()`. <br/>- `handleConfirm()` | Nhận input bằng TextInput, lấy DatePicker của `react-native-community` để set biến môi trường. Khi gọi `handleConfirm()` -> bắn xuống `TaskContext.addTask(data)`. |
| `NotificationService` | `scheduleTaskReminder()` | Khi lưu Task báo giờ, lập tức báo động hệ điều hành Android/iOS nhận lịch hẹn Notification. |

### Giai Đoạn 4: Giao Diện Lịch (Read Components)
**Mục Tiêu:** Đọc mảng Data từ Context, chế tác, băm nhỏ và xé đều ra các khung Lịch. Giai đoạn tốn bộ não tính toán nhất.

| File Cần Tạo | Hàm cần viết trong File đó | Mục đích |
| :--- | :--- | :--- |
| `wCelendar.tsx` | (Vòng lặp Array, `date-fns` functions) | Dùng hàm xẻ đôi ngày dựa vào `getTasksForDate()` từ Context API để sắp TaskItem tương ứng. |
| `TaskItem.tsx` | Component tái sử dụng giao diện nhỏ. | Đưa Object `Task` vào, trả ra Thẻ Div có màu sắc `view { backgroundColor: color }`. |

### Giai Đoạn 5: Edit Mode và Dashboard Analytics
**Mục Tiêu:** Quản lý sửa đổi lỗi, update trạng thái done và gom nhóm đo lường.

| File Cần Tạo | Hàm cần viết trong File đó | Mục đích |
| :--- | :--- | :--- |
| `editTask.tsx` | `handleUpdate()` / `handleDelete()` | Form tương tự Add, nhưng Load Data cũ vào InitialState, nạp data qua hàm Update. |
| `thongKe.tsx` | Vòng lặp `reduce()` hoặc `filter()` mảng Context. | Đếm `task.isDone == true` để báo Chart bằng `react-native-chart-kit`. Rút trích tỷ lệ (StatCard). |

**Lưu ý Cuối Cùng:** Khi xây dựng từ cơ bản đến nâng cao, luôn bắt buộc tư duy phải xong lớp **Domain -> Infra -> Controller -> Presentation UI**. Nếu nhảy cóc làm UI trước, bộ máy sẽ lộn xộn các câu Query SQL nằm trong UI, trái hoàn toàn mục đích sử dụng Clean Architecture.
