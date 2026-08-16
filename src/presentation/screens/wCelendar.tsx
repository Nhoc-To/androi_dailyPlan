import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useTasks } from "../controllers/TaskContext";
import { Task } from "../../domain/entities/Task";
import { format, startOfWeek, addDays, subWeeks, addWeeks, isSameDay } from "date-fns";
import { PanGestureHandler } from "react-native-gesture-handler";
import TaskItem from "../components/TaskItem";
import CalendarHeader from "../components/CalendarHeader";
import { Ionicons } from "@expo/vector-icons";

export default function WCelendar() {
  const router = useRouter();
  const { tasks, getTasksForDate, updateTask, deleteTask } = useTasks();
  
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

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

  const handleSwipe = (event: any) => {
    if (event.nativeEvent.translationX > 50) {
      setCurrentWeekStart(subWeeks(currentWeekStart, 1));
      setSelectedDate(subWeeks(selectedDate, 1));
      setSelectedTask(null);
    } else if (event.nativeEvent.translationX < -50) {
      setCurrentWeekStart(addWeeks(currentWeekStart, 1));
      setSelectedDate(addWeeks(selectedDate, 1));
      setSelectedTask(null);
    }
  };

  const daysInWeek = Array.from({ length: 7 }).map((_, i) => addDays(currentWeekStart, i));

  return (
    <View style={styles.container}>
      <View style={styles.calendarSection}>
        <PanGestureHandler 
          onEnded={handleSwipe}
          activeOffsetX={[-20, 20]}
          failOffsetY={[-20, 20]}
        >
          <View style={styles.gestureContainer}>
            <CalendarHeader 
              title={format(currentWeekStart, "MMMM yyyy")}
              onPrev={() => {
                setCurrentWeekStart(subWeeks(currentWeekStart, 1));
                setSelectedDate(subWeeks(selectedDate, 1));
              }}
              onNext={() => {
                setCurrentWeekStart(addWeeks(currentWeekStart, 1));
                setSelectedDate(addWeeks(selectedDate, 1));
              }}
              onToday={() => {
                const today = new Date();
                setSelectedDate(today);
                setCurrentWeekStart(startOfWeek(today, { weekStartsOn: 0 }));
                setSelectedTask(null);
              }}
            />

            <View style={styles.daysRow}>
              {daysInWeek.map((day, idx) => {
                const isSelected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const hasTasks = getTasksForDate(day).length > 0;

                return (
                  <TouchableOpacity key={idx} onPress={() => { setSelectedDate(day); setSelectedTask(null); }} activeOpacity={0.7}>
                    <View style={styles.dayItem}>
                      <Text style={styles.dayName}>{format(day, "EEE")}</Text>
                      <View style={[
                        styles.circle, 
                        { 
                          backgroundColor: isSelected ? "#007bff" : (isToday ? "#ffebeb" : "#f1f5f9") 
                        }
                      ]}>
                      <Text style={{ 
                        color: isSelected ? "#fff" : (isToday ? "#ef4444" : "#4a5568"), 
                        fontWeight: isSelected || isToday ? "700" : "500",
                        fontSize: 14
                      }}>
                        {format(day, "d")}
                      </Text>
                      </View>
                      {hasTasks && (
                        <View style={[
                          styles.taskDotIndicator, 
                          { backgroundColor: isSelected ? "#007bff" : "#94a3b8" }
                        ]} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </PanGestureHandler>

        <Text style={styles.taskTitle}>Danh sách tác vụ ({format(selectedDate, "dd/MM/yyyy")})</Text>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          {tasksForSelectedDay.length === 0 ? (
            <Text style={{ color: 'gray', fontStyle: 'italic', marginTop: 10 }}>Không có tác vụ nào.</Text>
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
                  onSelect={(t) => setSelectedTask(t)} 
                  isSelected={selectedTask?.id === task.id}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onSwipeActive={handleSwipeActive}
                />
              );
            })
          )}
        </ScrollView>
      </View>

        <View style={styles.noteSection}>
          <View style={styles.noteHeader}>
            <Ionicons name="document-text" size={18} color="#007bff" style={{ marginRight: 6 }} />
            <Text style={{ fontWeight: "700", fontSize: 15, color: "#333" }}>{selectedTask ? "Chi tiết Tác vụ" : "Ghi chú & Trạng thái"}</Text>
          </View>
          <View style={styles.noteBox}>
            {selectedTask ? (
              <View style={{ flex: 1, width: '100%', padding: 16 }}>
                  {/* Category Pill and Title Row */}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                     <Text style={{ fontWeight: '700', fontSize: 17, color: '#1a202c', flex: 1, marginRight: 8 }} numberOfLines={1}>
                       {selectedTask.title}
                     </Text>
                     {selectedTask.category ? (
                       <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: (selectedTask.color || '#007bff') + '20' }}>
                         <Text style={{ color: selectedTask.color || '#007bff', fontWeight: 'bold', fontSize: 11 }}>
                           {selectedTask.category}
                         </Text>
                       </View>
                     ) : null}
                  </View>

                  {/* Metadata Indicators */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#edf2f7', paddingBottom: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="calendar-outline" size={13} color="#718096" />
                      <Text style={{ fontSize: 11, color: '#718096', fontWeight: '600' }}>
                        {selectedTask.startDate} {selectedTask.startTime || ''}
                        {selectedTask.endDate && selectedTask.endDate !== selectedTask.startDate ? ` -> ${selectedTask.endDate}` : ''}
                        {selectedTask.endTime && selectedTask.endTime !== '23:59' ? ` ${selectedTask.endTime}` : ''}
                      </Text>
                    </View>

                    {selectedTask.repeat && selectedTask.repeat !== 'Không' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="sync-outline" size={13} color="#718096" />
                        <Text style={{ fontSize: 11, color: '#718096', fontWeight: '600' }}>
                          Lặp: {selectedTask.repeat}
                        </Text>
                      </View>
                    )}

                    {selectedTask.reminder && selectedTask.reminder !== 'Không' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="notifications-outline" size={13} color="#718096" />
                        <Text style={{ fontSize: 11, color: '#718096', fontWeight: '600' }}>
                          Nhắc: {selectedTask.reminder}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Description & Detailed Note */}
                  <ScrollView style={{ flex: 1, marginBottom: 12 }} showsVerticalScrollIndicator={false}>
                     {selectedTask.description ? (
                       <Text style={{ fontSize: 14, color: '#4a5568', fontWeight: '600', marginBottom: 6, fontStyle: 'italic' }}>
                         "{selectedTask.description}"
                       </Text>
                     ) : null}
                     <Text style={{ fontSize: 14, color: '#4a5568', lineHeight: 22 }}>
                       {selectedTask.note || "Không có ghi chú chi tiết."}
                     </Text>
                  </ScrollView>

                  {/* Actions buttons */}
                  <View style={{ flexDirection: 'row', width: '100%', justifyContent: 'flex-end', gap: 10 }}>
                     <TouchableOpacity 
                       onPress={() => handleEdit(selectedTask.id)} 
                       style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#f0f4f8', borderRadius: 8 }}
                     >
                        <Ionicons name="create-outline" size={15} color="#007bff" />
                        <Text style={{ color: '#007bff', fontWeight: 'bold', fontSize: 13 }}>Sửa</Text>
                     </TouchableOpacity>
                     <TouchableOpacity 
                       onPress={() => { handleDelete(selectedTask.id); setSelectedTask(null); }} 
                       style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 16, backgroundColor: '#fee2e2', borderRadius: 8 }}
                     >
                        <Ionicons name="trash-outline" size={15} color="#ef4444" />
                        <Text style={{ color: '#ef4444', fontWeight: 'bold', fontSize: 13 }}>Xoá</Text>
                     </TouchableOpacity>
                  </View>
              </View>
            ) : (
              <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1, padding: 20 }}>
                <Ionicons name="checkmark-circle-outline" size={32} color="#718096" style={{ marginBottom: 8 }} />
                <Text style={styles.noteText}>
                  {tasksForSelectedDay.filter(t => {
                    const dateStr = format(selectedDate, "yyyy-MM-dd");
                    let completedDaysArr: string[] = [];
                    try { completedDaysArr = JSON.parse(t.completedDays || '[]'); } catch {}
                    return !completedDaysArr.includes(dateStr);
                  }).length} tác vụ chưa xong hôm nay
                </Text>
                <Text style={{ color: '#888', marginTop: 4, fontSize: 12, textAlign: 'center', paddingHorizontal: 20 }}>
                  Nhấn vào thẻ tác vụ phía trên để xem và cập nhật chi tiết.
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 10 },
  calendarSection: { padding: 16, flex: 2 },
  gestureContainer: { width: '100%' },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    marginTop: 8,
  },
  dayItem: { alignItems: "center" },
  dayName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#718096",
    marginBottom: 4,
  },
  circle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  taskDotIndicator: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#007bff',
    marginTop: 6
  },
  taskTitle: {
    fontWeight: "bold",
    fontSize: 16,
    marginVertical: 12,
    color: "#2d3748"
  },
  dot: { marginRight: 6, color: '#007bff' },
  noteSection: {
    flex: 1,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#fafafa',
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  noteBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: '#fff',
  },
  noteText: {
    fontSize: 18,
    color: '#333',
    fontWeight: 'bold'
  },
});
