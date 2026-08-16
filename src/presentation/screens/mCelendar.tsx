import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Alert, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Task } from "../../domain/entities/Task";
import { useTasks } from "../controllers/TaskContext";
import { format, addMonths, subMonths, getDaysInMonth, startOfMonth, getDay, isSameDay } from "date-fns";
import { PanGestureHandler } from "react-native-gesture-handler";
import TaskItem from "../components/TaskItem";
import CalendarHeader from "../components/CalendarHeader";

export default function MCelendar() {
  const router = useRouter();
  const { tasks, getTasksForDate, updateTask, deleteTask } = useTasks();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [focusedTask, setFocusedTask] = useState<Task | null>(null);

  const activeSwipeableRef = React.useRef<any>(null);

  const handleSwipeActive = (id: string, ref: any) => {
    if (activeSwipeableRef.current && activeSwipeableRef.current !== ref) {
      activeSwipeableRef.current.close();
    }
    activeSwipeableRef.current = ref;
  };

  const isTaskDoneToday = (t: Task) => {
    try {
      if (!t.completedDays) return false;
      const arr = typeof t.completedDays === 'string'
        ? JSON.parse(t.completedDays)
        : t.completedDays;
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      return Array.isArray(arr) && arr.includes(dateStr);
    } catch {
      return false;
    }
  };

  const tasksForSelectedDay = [...getTasksForDate(selectedDate)].sort((a, b) => {
    return Number(isTaskDoneToday(a)) - Number(isTaskDoneToday(b)) || a.id.localeCompare(b.id);
  });

  const toggleTask = async (id: string, currentDone: boolean) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    let completedDays: string[] = [];
    try { completedDays = JSON.parse(task.completedDays || '[]'); } catch { }
    
    const dateStr = format(selectedDate, "yyyy-MM-dd");
    const newCompletedDays = completedDays.includes(dateStr)
      ? completedDays.filter(d => d !== dateStr)
      : [...completedDays, dateStr];

    const sd = new Date(task.startDate);
    const ed = new Date(task.endDate || task.startDate);
    const totalDays = Math.round((ed.getTime() - sd.getTime()) / (1000 * 3600 * 24)) + 1;
    const isOverallDone = newCompletedDays.length >= totalDays;

    await updateTask(id, {
      completedDays: JSON.stringify(newCompletedDays),
      isDone: isOverallDone
    });
  };

  const handleEdit = (id: string) => {
    router.push(`/editTask?id=${id}`);
  };

  const handleDelete = (id: string) => {
    Alert.alert("Xác nhận", "Bạn có chắc chắn muốn xoá tác vụ này không?", [
      { text: "Hủy", style: "cancel" },
      { text: "Xoá", style: "destructive", onPress: () => deleteTask(id) }
    ]);
  };

  const handleSelectTask = (task: Task) => {
    setFocusedTask(task);
    setDetailModalVisible(true);
  };

  const prevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
    setSelectedDate(subMonths(selectedDate, 1));
  };
  const nextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
    setSelectedDate(addMonths(selectedDate, 1));
  };

  const handleSwipe = (event: any) => {
    if (event.nativeEvent.translationX > 50) {
      prevMonth();
    } else if (event.nativeEvent.translationX < -50) {
      nextMonth();
    }
  };

  const generateDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const startDay = startOfMonth(currentDate);
    const firstDayOfWeek = getDay(startDay);
    
    const days = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
    }
    return days;
  };

  const days = generateDays();
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <PanGestureHandler 
        onEnded={handleSwipe}
        activeOffsetX={[-20, 20]}
        failOffsetY={[-20, 20]}
      >
        <View style={styles.calendarSection}>
          <CalendarHeader 
            title={format(currentDate, "MMMM yyyy")}
            onPrev={prevMonth}
            onNext={nextMonth}
            onToday={() => {
              const today = new Date();
              setSelectedDate(today);
              setCurrentDate(today);
            }}
          />

          <View style={styles.calendar}>
            <View style={styles.weekRow}>
              {weekDays.map((day, i) => (
                <Text key={i} style={styles.weekCell}>{day}</Text>
              ))}
            </View>

            <View style={styles.daysRow}>
              {days.map((day, i) => {
                if (!day) {
                  return <View key={i} style={styles.dayCell} />;
                }
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const dayTasks = getTasksForDate(day);
                const hasTasks = dayTasks.length > 0;
                
                return (
                  <TouchableOpacity key={i} style={styles.dayCell} onPress={() => setSelectedDate(day)} activeOpacity={0.7}>
                    <View style={[
                      styles.dayCircle,
                      isSelected ? styles.selectedDay : (isToday ? styles.todayCircle : null)
                    ]}>
                      <Text style={[
                        styles.dayText, 
                        isSelected ? styles.selectedDayText : (isToday ? styles.todayText : null)
                      ]}>
                        {day.getDate()}
                      </Text>
                    </View>
                    {hasTasks && (
                      <View style={styles.multiDotContainer}>
                        <View style={[styles.miniDot, { backgroundColor: "#ef4444" }]} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </PanGestureHandler>

      <View style={styles.tasksSection}>
        <Text style={styles.taskTitle}>Tác vụ ngày {format(selectedDate, "dd/MM/yyyy")}</Text>

        {tasksForSelectedDay.length === 0 ? (
          <Text style={{ color: 'gray', fontStyle: 'italic', marginTop: 10, paddingHorizontal: 15 }}>
            Không có tác vụ nào.
          </Text>
        ) : (
          tasksForSelectedDay.map((task) => {
            const dateStr = format(selectedDate, "yyyy-MM-dd");
            let completedDaysArr: string[] = [];
            try { completedDaysArr = JSON.parse(task.completedDays || '[]'); } catch { }
            const isCompletedToday = completedDaysArr.includes(dateStr);

            return (
              <TaskItem 
                key={task.id} 
                task={{
                  ...task,
                  isDone: isCompletedToday
                }} 
                onToggle={toggleTask} 
                onSelect={handleSelectTask} 
                onEdit={handleEdit}
                onDelete={handleDelete}
                onSwipeActive={handleSwipeActive}
              />
            );
          })
        )}
      </View>

      {/* Premium Detail Modal (Bottom Sheet-like) */}
      <Modal
        visible={detailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setDetailModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setDetailModalVisible(false)}
        >
          <TouchableOpacity 
            style={styles.modalContent} 
            activeOpacity={1}
          >
            {focusedTask && (
              <View style={{ width: '100%' }}>
                {/* Drag Indicator */}
                <View style={styles.dragIndicator} />
                
                {/* Header: Title and Category */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <Text style={styles.modalTaskTitle} numberOfLines={2}>
                    {focusedTask.title}
                  </Text>
                  {focusedTask.category ? (
                    <View style={[styles.modalCategoryBadge, { backgroundColor: (focusedTask.color || '#007bff') + '20' }]}>
                      <Text style={{ color: focusedTask.color || '#007bff', fontWeight: 'bold', fontSize: 11 }}>
                        {focusedTask.category}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Metadata details */}
                <View style={styles.modalMetaRow}>
                  <View style={styles.modalMetaItem}>
                    <Ionicons name="calendar-outline" size={14} color="#718096" />
                    <Text style={styles.modalMetaText}>
                      {focusedTask.startDate} {focusedTask.startTime || ''}
                      {focusedTask.endDate && focusedTask.endDate !== focusedTask.startDate ? ` -> ${focusedTask.endDate}` : ''}
                      {focusedTask.endTime && focusedTask.endTime !== '23:59' ? ` ${focusedTask.endTime}` : ''}
                    </Text>
                  </View>

                  {focusedTask.repeat && focusedTask.repeat !== 'Không' && (
                    <View style={styles.modalMetaItem}>
                      <Ionicons name="sync-outline" size={14} color="#718096" />
                      <Text style={styles.modalMetaText}>Lặp lại: {focusedTask.repeat}</Text>
                    </View>
                  )}

                  {focusedTask.reminder && focusedTask.reminder !== 'Không' && (
                    <View style={styles.modalMetaItem}>
                      <Ionicons name="notifications-outline" size={14} color="#718096" />
                      <Text style={styles.modalMetaText}>Nhắc nhở: {focusedTask.reminder}</Text>
                    </View>
                  )}
                </View>

                {/* Description and Note */}
                <ScrollView style={{ maxHeight: 220, marginVertical: 14 }} showsVerticalScrollIndicator={false}>
                  {focusedTask.description ? (
                    <Text style={styles.modalDescriptionText}>
                      "{focusedTask.description}"
                    </Text>
                  ) : null}
                  <Text style={styles.modalNoteText}>
                    {focusedTask.note || "Không có ghi chú chi tiết."}
                  </Text>
                </ScrollView>

                {/* Action buttons */}
                <View style={styles.modalActionRow}>
                  <TouchableOpacity 
                    onPress={() => { setDetailModalVisible(false); handleEdit(focusedTask.id); }} 
                    style={[styles.modalActionBtn, styles.editBtn]}
                  >
                    <Ionicons name="create-outline" size={16} color="#007bff" />
                    <Text style={styles.editBtnText}>Sửa</Text>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => { setDetailModalVisible(false); handleDelete(focusedTask.id); }} 
                    style={[styles.modalActionBtn, styles.deleteBtn]}
                  >
                    <Ionicons name="trash-outline" size={16} color="#ef4444" />
                    <Text style={styles.deleteBtnText}>Xoá</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9f9" },
  calendarSection: { backgroundColor: "#fff", paddingTop: 20 },
  calendar: {
    marginHorizontal: 15,
    marginBottom: 20,
    backgroundColor: "#fff",
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  weekCell: {
    flex: 1,
    textAlign: "center",
    fontWeight: "600",
    color: "#666",
  },
  daysRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 2,
    position: "relative",
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  multiDotContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
    position: 'absolute',
    bottom: 2,
    width: '100%',
  },
  miniDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  selectedDay: {
    backgroundColor: "#007bff",
    borderRadius: 18,
  },
  todayCircle: {
    backgroundColor: "#ffebeb",
    borderRadius: 18,
  },
  dayText: {
    fontSize: 16,
    color: "#333",
  },
  selectedDayText: {
    color: "#fff",
    fontWeight: "bold",
  },
  todayText: {
    color: "#ef4444",
    fontWeight: "bold",
  },
  tasksSection: {
    flex: 1,
    paddingTop: 20,
    paddingBottom: 40,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginHorizontal: 15,
    marginBottom: 10,
    color: "#333",
  },
  // Modal styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 35,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 10,
  },
  dragIndicator: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTaskTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a202c',
    flex: 1,
  },
  modalCategoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  modalMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
    paddingBottom: 12,
  },
  modalMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalMetaText: {
    fontSize: 12,
    color: '#718096',
    fontWeight: '600',
  },
  modalDescriptionText: {
    fontSize: 14,
    color: '#4a5568',
    fontWeight: '600',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  modalNoteText: {
    fontSize: 14,
    color: '#4a5568',
    lineHeight: 22,
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 10,
  },
  modalActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  editBtn: {
    backgroundColor: '#f0f4f8',
  },
  editBtnText: {
    color: '#007bff',
    fontWeight: '700',
    fontSize: 14,
  },
  deleteBtn: {
    backgroundColor: '#fee2e2',
  },
  deleteBtnText: {
    color: '#ef4444',
    fontWeight: '700',
    fontSize: 14,
  },
});