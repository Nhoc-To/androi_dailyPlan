export interface Task {
  id: string;
  title: string;
  note: string;
  startDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endDate: string; // YYYY-MM-DD
  endTime?: string; // HH:mm
  description?: string; // Mô tả ngắn hiển thị bên dưới tiêu đề
  category: string;
  color: string;
  reminder: string;
  repeat: string; // "Không" | "Hàng ngày" | "Hàng tháng"
  isDone: boolean;
  completedDays?: string; // Mảng JSON các ngày đã hoàn thành dạng ["YYYY-MM-DD"]
}

