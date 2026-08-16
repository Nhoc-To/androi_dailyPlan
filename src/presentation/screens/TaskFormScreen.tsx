import React, { useState, useEffect } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ColorPicker from "react-native-wheel-color-picker";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useTasks } from "../controllers/TaskContext";
import { format, parseISO } from "date-fns";
import DateTimePicker from "@react-native-community/datetimepicker";

const presetColors = [
  "#ff5252", // Học tập
  "#448aff", // Công việc
  "#69f0ae", // Giải trí
  "#ffd740", // Cá nhân
  "#b388ff"  // Khác
];
const presetCategories = ["Học tập", "Công việc", "Giải trí", "Cá nhân", "Khác"];

export default function TaskFormScreen() {
  const { tasks, addTask, updateTask } = useTasks();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const isEditMode = !!id;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date(new Date().setHours(23, 59, 0, 0)));

  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  const [category, setCategory] = useState("Công việc");
  const [customCategory, setCustomCategory] = useState("");

  const [color, setColor] = useState("#448aff");
  const [showPicker, setShowPicker] = useState(false);

  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminder, setReminder] = useState("10 phút");
  const [repeat, setRepeat] = useState("Không");

  useEffect(() => {
    if (!isEditMode || !id || typeof id !== "string") return;
    
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    setTitle(task.title);
    setDescription(task.description || "");
    setNote(task.note || "");
    
    if (task.startDate) setStartDate(parseISO(task.startDate));
    if (task.startTime) {
      const d = new Date();
      const [h, m] = task.startTime.split(":");
      d.setHours(Number(h), Number(m), 0, 0);
      setStartTime(d);
    }
    
    if (task.endDate) setEndDate(parseISO(task.endDate));
    if (task.endTime) {
      const d = new Date();
      const [h, m] = task.endTime.split(":");
      d.setHours(Number(h), Number(m), 0, 0);
      setEndTime(d);
    }
    
    if (presetCategories.includes(task.category)) {
      setCategory(task.category);
    } else {
      setCategory("");
      setCustomCategory(task.category);
    }
    
    setColor(task.color);
    if (task.reminder && task.reminder !== "Không") {
      setReminderEnabled(true);
      setReminder(task.reminder);
    }
    setRepeat(task.repeat || "Không");
  }, [id, tasks, isEditMode]);

  const handleConfirm = async () => {
    if (!title.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập tên tác vụ");
      return;
    }
    
    const startDateTime = new Date(startDate);
    startDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

    const endDateTime = new Date(endDate);
    endDateTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);

    if (endDateTime < startDateTime) {
      Alert.alert("Lỗi", "Giờ kết thúc phải sau Giờ bắt đầu!");
      return;
    }

    const finalCategory = customCategory || category;

    const taskData = {
      title,
      description,
      note,
      startDate: format(startDate, "yyyy-MM-dd"),
      startTime: format(startTime, "HH:mm"),
      endDate: format(endDate, "yyyy-MM-dd"),
      endTime: format(endTime, "HH:mm"),
      category: finalCategory,
      color,
      reminder: reminderEnabled ? reminder : "Không",
      repeat,
    };

    if (isEditMode) {
      await updateTask(id as string, taskData);
    } else {
      await addTask({
        ...taskData,
        isDone: false,
      });
      // Reset form
      setTitle("");
      setDescription("");
      setNote("");
      setCustomCategory("");
    }
    
    router.push("/");
  };

  const handleCancel = () => router.push("/");

  return (
      <View style={styles.container}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={22} color="#1a202c" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditMode ? "Sửa tác vụ" : "Thêm tác vụ mới"}</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* TÊN */}
          <Text style={styles.label}>Tên tác vụ</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Nhập tên..."
          />

          {/* MÔ TẢ NGẮN */}
          <Text style={styles.label}>Mô tả ngắn</Text>
          <TextInput
            style={styles.input}
            value={description}
            onChangeText={setDescription}
            placeholder="Mô tả dưới tiêu đề..."
          />

          {/* GHI CHÚ */}
          <Text style={styles.label}>Ghi chú chi tiết</Text>
          <TextInput
            style={[styles.input, { height: 80 }]}
            multiline
            value={note}
            onChangeText={setNote}
            placeholder="Nhập ghi chú mở rộng..."
            textAlignVertical="top"
          />

          {/* NGÀY GIỜ */}
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Ngày bắt đầu</Text>
              <TouchableOpacity onPress={() => setShowStartDatePicker(true)} style={styles.datePickerBtn}>
                <Text>{format(startDate, "yyyy-MM-dd")}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Giờ bắt đầu</Text>
              <TouchableOpacity onPress={() => setShowTimePicker(true)} style={styles.datePickerBtn}>
                <Text>{format(startTime, "HH:mm")}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Ngày kết thúc</Text>
              <TouchableOpacity onPress={() => setShowEndDatePicker(true)} style={styles.datePickerBtn}>
                <Text>{format(endDate, "yyyy-MM-dd")}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Giờ kết thúc</Text>
              <TouchableOpacity onPress={() => setShowEndTimePicker(true)} style={styles.datePickerBtn}>
                <Text>{format(endTime, "HH:mm")}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {showStartDatePicker && (
            <DateTimePicker
              value={startDate}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowStartDatePicker(Platform.OS === 'ios');
                if (date) {
                  setStartDate(date);
                  if (date > endDate) setEndDate(date);
                }
              }}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={startTime}
              mode="time"
              is24Hour={true}
              display="default"
              onChange={(event, date) => {
                setShowTimePicker(Platform.OS === 'ios');
                if (date) setStartTime(date);
              }}
            />
          )}

          {showEndDatePicker && (
            <DateTimePicker
              value={endDate}
              mode="date"
              display="default"
              onChange={(event, date) => {
                setShowEndDatePicker(Platform.OS === 'ios');
                if (date) setEndDate(date);
              }}
            />
          )}

          {showEndTimePicker && (
            <DateTimePicker
              value={endTime}
              mode="time"
              is24Hour={true}
              display="default"
              onChange={(event, date) => {
                setShowEndTimePicker(Platform.OS === 'ios');
                if (date) setEndTime(date);
              }}
            />
          )}

          {/* CATEGORY */}
          <Text style={styles.label}>Phân loại</Text>
          <View style={styles.row}>
            {presetCategories.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.tag,
                  category === item && styles.tagActive,
                ]}
                onPress={() => {
                  setCategory(item);
                  setCustomCategory("");
                  const catIdx = presetCategories.indexOf(item);
                  if (catIdx !== -1) {
                    setColor(presetColors[catIdx]);
                  }
                }}
              >
                <Text style={{ color: category === item ? "#fff" : "#4a5568", fontWeight: "600" }}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={[styles.input, { marginTop: 8 }]}
            value={customCategory}
            onChangeText={(text) => {
              setCustomCategory(text);
              setCategory("");
            }}
            placeholder="Phân loại tùy chỉnh..."
          />

          {/* COLOR */}
          <Text style={styles.label}>Màu sắc (Cá nhân hóa)</Text>
          <View style={styles.colorGrid}>
            {presetColors.map((c) => (
              <TouchableOpacity
                key={c}
                style={[
                  styles.colorCircle,
                  { backgroundColor: c },
                  color === c && styles.colorCircleSelected,
                ]}
                onPress={() => {
                  setColor(c);
                  setShowPicker(false);
                }}
              >
                {color === c && <Ionicons name="checkmark" size={18} color="#fff" />}
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            onPress={() => setShowPicker(!showPicker)}
            style={styles.pickerBtn}
          >
            <Text style={{ color: "#007bff", fontWeight: "600" }}>
              {showPicker ? "Ẩn bảng màu chi tiết" : "Chọn thêm màu khác"}
            </Text>
          </TouchableOpacity>

          {showPicker && (
            <View style={{ height: 160, marginVertical: 10 }}>
              <ColorPicker
                color={color}
                onColorChangeComplete={(c) => setColor(c)}
                thumbSize={20}
                sliderSize={15}
                noSnap={true}
                row={false}
              />
            </View>
          )}

          {/* REMINDER*/}
          <View style={styles.switchRow}>
            <Text style={styles.label}>Nhắc nhở</Text>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ false: "#ccc", true: "#007bff" }}
              thumbColor={reminderEnabled ? "#fff" : "#f4f3f4"}
            />
          </View>

          {reminderEnabled && (
            <View style={styles.reminderContainer}>
              {[
                "5 phút",
                "10 phút",
                "30 phút",
                "1 giờ",
                "1 ngày",
              ].map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.reminderOption,
                    reminder === item && styles.reminderOptionActive,
                  ]}
                  onPress={() => setReminder(item)}
                >
                  <Text
                    style={{
                      color: reminder === item ? "#fff" : "#333",
                      fontWeight: "600"
                    }}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* REPEAT */}
          <Text style={styles.label}>Lặp lại</Text>

          <View style={styles.row}>
            {["Không", "Hàng ngày", "Hàng tuần", "Hàng tháng"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.tag,
                  repeat === item && styles.tagActive,
                ]}
                onPress={() => setRepeat(item)}
              >
                <Text style={{ color: repeat === item ? "#fff" : "#333", fontWeight: '600' }}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* HIGH-FIDELITY LIVE PREVIEW CARD */}
          <Text style={styles.label}>Xem trước thẻ nhiệm vụ</Text>
          <View 
            style={[
              styles.previewCard, 
              { 
                backgroundColor: color ? color + '12' : '#f7fafc',
                borderLeftColor: color || '#cbd5e0',
              }
            ]}
          >
            <View style={styles.cardContent}>
              <View style={styles.checkboxArea}>
                <Ionicons name="square-outline" size={22} color={color || "#cbd5e0"} />
              </View>
              <View style={styles.infoArea}>
                <View style={styles.titleRow}>
                  <Text style={styles.taskTitle} numberOfLines={1}>
                    {title || "Tên tác vụ..."}
                  </Text>
                  {(customCategory || category) ? (
                    <View style={[styles.categoryBadge, { backgroundColor: (color || '#007bff') + '20' }]}>
                      <Text style={[styles.categoryText, { color: color || '#007bff' }]}>
                        {customCategory || category}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {description ? (
                  <Text style={styles.taskDescription} numberOfLines={1}>
                    {description}
                  </Text>
                ) : null}

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="time-outline" size={13} color="#718096" />
                    <Text style={styles.metaText}>
                      {format(startDate, "MM/dd")} {format(startTime, "HH:mm")}
                      {endDate && endDate !== startDate ? ` - ${format(endDate, "MM/dd")}` : ''}
                      {endTime ? ` ${format(endTime, "HH:mm")}` : ''}
                    </Text>
                  </View>

                  {reminderEnabled && (
                    <View style={styles.metaItem}>
                      <Ionicons name="notifications-outline" size={13} color="#718096" />
                      <Text style={styles.metaText}>{reminder}</Text>
                    </View>
                  )}

                  {repeat !== 'Không' && (
                    <View style={styles.metaItem}>
                      <Ionicons name="sync-outline" size={12} color="#718096" />
                      <Text style={styles.metaText}>{repeat}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>

          {/* ACTION BUTTONS AT THE BOTTOM OF THE FORM */}
          <View style={{ marginTop: 24, gap: 12 }}>
            <TouchableOpacity 
              onPress={handleConfirm}
              style={[styles.bottomSaveBtn, { backgroundColor: color || "#007bff" }]}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.bottomSaveBtnText}>{isEditMode ? "CẬP NHẬT TÁC VỤ" : "THÊM TÁC VỤ MỚI"}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={handleCancel}
              style={styles.bottomCancelBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.bottomCancelBtnText}>HỦY BỎ</Text>
            </TouchableOpacity>
          </View>
          
          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 20,
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  backBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: "#f7fafc",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a202c",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4a5568",
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: "#1a202c",
    backgroundColor: "#fff",
  },
  row: {
    flexDirection: "row",
    marginTop: 10,
    gap: 8,
  },
  datePickerBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  tag: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#fff",
  },
  tagActive: {
    borderColor: "#007bff",
    backgroundColor: "#007bff",
  },
  colorGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 6,
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  colorCircleSelected: {
    borderWidth: 2.5,
    borderColor: "#fff",
  },
  pickerBtn: {
    marginTop: 14,
    alignSelf: "flex-start",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    paddingRight: 4,
  },
  reminderContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  reminderOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    backgroundColor: "#fff",
  },
  reminderOptionActive: {
    borderColor: "#007bff",
    backgroundColor: "#007bff",
  },
  // Preview Card styles
  previewCard: {
    borderRadius: 14,
    borderLeftWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxArea: {
    paddingRight: 12,
    paddingVertical: 8,
  },
  infoArea: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1a202c",
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: 10,
    fontWeight: "700",
  },
  taskDescription: {
    fontSize: 13,
    color: "#4a5568",
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: "#718096",
    fontWeight: "500",
  },
  // Bottom Buttons
  bottomSaveBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bottomSaveBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  bottomCancelBtn: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    backgroundColor: "#fff",
  },
  bottomCancelBtnText: {
    color: "#718096",
    fontSize: 15,
    fontWeight: "700",
  },
});
