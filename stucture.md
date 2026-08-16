expo-app/
│
├── app/                              <-- Nơi Expo quản lý Route (Đường dẫn)
│   ├── _layout.tsx                   <-- Cấu hình Header, Navigation, Tabs
│   ├── index.tsx                     <-- Trang chủ (VD: gọi màn LoginScreen)
│   ├── calendar.tsx                  <-- Tuyến đường /calendar (gọi CalendarScreen)
│   └── task/
│       └── [id].tsx                  <-- Tuyến đường động /task/123 (gọi TaskDetailScreen)
│
├── src/                              <-- Nơi chứa Toàn bộ Logic và Giao diện thực tế
│   ├── presentation/
│   │   ├── screens/
│   │   │   ├── LoginScreen.tsx       <-- Code UI thực tế nằm ở đây
│   │   │   ├── CalendarScreen.tsx
│   │   │   └── TaskDetailScreen.tsx
│   │   ├── components/
│   │   │   └── TaskCard.tsx
│   │   └── controllers/
│   │       └── AuthController.ts     <-- Kết nối UI và UseCase
│   │
│   ├── application/
│   │   ├── usecases/
│   │   │   └── GetTasksUseCase.ts   <-- Chứa quy tắc nghiệp vụ (Business Logic)
│   │   └── services/
│   │       └── AuthService.ts
│   │
│   ├── domain/
│   │   ├── entities/
│   │   │   └── Task.ts              <-- Định nghĩa kiểu dữ liệu (Type/Interface)
│   │   └── repositories/
│   │       └── TaskRepository.ts    <-- Interface giao tiếp với Data
│   │
│   └── infrastructure/
│       ├── database/
│       │   └── DatabaseConnection.ts <-- Cấu hình SQLite hoặc API Client
│       └── repositories/
│           └── SQLiteEventRepo.ts    <-- Triển khai thực tế việc gọi Data
│
├── assets/                           <-- Ảnh, Fonts mặc định của Expo
├── package.json
├── app.json                          <-- Cấu hình tên app, icon của Expo
└── tsconfig.json                     <-- Cấu hình alias (như @/src)