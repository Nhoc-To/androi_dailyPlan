import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert, Modal, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Task } from "../../domain/entities/Task";
import { useTasks } from "../controllers/TaskContext";
import { parseISO } from "date-fns";
import { PanGestureHandler } from "react-native-gesture-handler";
import TaskItem from "../components/TaskItem";
import CalendarHeader from "../components/CalendarHeader";

export default function YCelendar() {
  const router = useRouter();
  const { tasks, updateTask, deleteTask, deleteTasks } = useTasks();
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [focusedTask, setFocusedTask] = useState<Task | null>(null);

  // Chế độ chọn nhiều & sắp xếp
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'date' | 'duration' | 'name'>('date');

  const activeSwipeableRef = React.useRef<any>(null);

  const handleSwipeActive = (id: string, ref: any) => {
    if (activeSwipeableRef.current && activeSwipeableRef.current !== ref) {
      activeSwipeableRef.current.close();
    }
    activeSwipeableRef.current = ref;
  };

  const handleSwipe = (event: any) => {
    if (isSelectionMode) return; // Khóa chuyển năm khi đang chọn xóa
    if (event.nativeEvent.translationX > 50) {
      setCurrentYear(currentYear - 1);
    } else if (event.nativeEvent.translationX < -50) {
      setCurrentYear(currentYear + 1);
    }
  };

  const toggleTask = async (id: string, currentDone: boolean) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    let completedDays: string[] = [];
    try { completedDays = JSON.parse(task.completedDays || '[]'); } catch { }
    
    const dateStr = task.startDate;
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

  const handleSelectToggle = (id: string) => {
    setSelectedTaskIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedTaskIds.length === tasksForYear.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(tasksForYear.map(t => t.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedTaskIds.length === 0) return;
    Alert.alert("Xác nhận xóa hàng loạt", `Bạn có chắc chắn muốn xoá ${selectedTaskIds.length} tác vụ đã chọn không?`, [
      { text: "Hủy", style: "cancel" },
      { 
        text: "Xoá", 
        style: "destructive", 
        onPress: async () => {
          await deleteTasks(selectedTaskIds);
          setSelectedTaskIds([]);
          setIsSelectionMode(false);
        } 
      }
    ]);
  };

  // Lọc và sắp xếp tác vụ trong năm hiện tại
  const tasksForYear = React.useMemo(() => {
    const list = tasks.filter(task => {
      if (!task.startDate) return false;
      try {
        const year = parseISO(task.startDate).getFullYear();
        return year === currentYear;
      } catch {
        return false;
      }
    });

    const isTaskCompletedOrOverdue = (t: Task) => {
      // Kiểm tra hoàn thành
      let isDone = false;
      try {
        if (t.completedDays) {
          const arr = typeof t.completedDays === 'string'
            ? JSON.parse(t.completedDays)
            : t.completedDays;
          isDone = Array.isArray(arr) && arr.includes(t.startDate);
        }
      } catch {}

      // Kiểm tra quá hạn
      const end = new Date((t.endDate || t.startDate) + 'T' + (t.endTime || '23:59')).getTime();
      const isOverdue = !isDone && (end <= Date.now());

      return isDone || isOverdue;
    };

    const compareFn = (a: Task, b: Task) => {
      const now = Date.now();
      if (sortBy === 'date') {
        const timeA = new Date(a.startDate + 'T' + (a.startTime || '00:00')).getTime();
        const timeB = new Date(b.startDate + 'T' + (b.startTime || '00:00')).getTime();
        return timeB - timeA; // Mới nhất lên đầu (Giảm dần)
      }
      if (sortBy === 'duration') {
        const endA = new Date((a.endDate || a.startDate) + 'T' + (a.endTime || '23:59')).getTime();
        const endB = new Date((b.endDate || b.startDate) + 'T' + (b.endTime || '23:59')).getTime();
        const remainingA = endA - now;
        const remainingB = endB - now;
        return remainingA - remainingB; // Khoảng thời gian còn lại ít nhất lên đầu
      }
      if (sortBy === 'name') {
        const titleA = a.title || '';
        const titleB = b.title || '';
        return titleA.toLowerCase().localeCompare(titleB.toLowerCase());
      }
      return 0;
    };

    return list.sort((a, b) => {
      const bottomA = isTaskCompletedOrOverdue(a);
      const bottomB = isTaskCompletedOrOverdue(b);
      if (bottomA && !bottomB) return 1;
      if (!bottomA && bottomB) return -1;
      return compareFn(a, b);
    });
  }, [tasks, currentYear, sortBy]);

  return (
    <View style={styles.container}>
      {isSelectionMode ? (
        <View style={styles.selectionHeader}>
          <TouchableOpacity onPress={() => { setIsSelectionMode(false); setSelectedTaskIds([]); }} style={styles.headerBtn} activeOpacity={0.7}>
            <Text style={styles.cancelText}>Hủy</Text>
          </TouchableOpacity>
          <Text style={styles.selectionTitle}>Đã chọn {selectedTaskIds.length} mục</Text>
          <TouchableOpacity onPress={handleBulkDelete} style={[styles.headerBtn, selectedTaskIds.length === 0 && { opacity: 0.5 }]} disabled={selectedTaskIds.length === 0} activeOpacity={0.7}>
            <Text style={styles.deleteText}>Xóa đã chọn</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <PanGestureHandler 
          onEnded={handleSwipe}
          activeOffsetX={[-20, 20]}
          failOffsetY={[-20, 20]}
        >
          <View>
            <CalendarHeader 
              title={`Lịch năm ${currentYear}`}
              onPrev={() => setCurrentYear(currentYear - 1)}
              onNext={() => setCurrentYear(currentYear + 1)}
            />
          </View>
        </PanGestureHandler>
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.summaryBox}>
          <Text style={styles.summaryTitle}>Tổng khối lượng công việc năm {currentYear}</Text>
          <Text style={styles.summaryValue}>{tasksForYear.length} tác vụ</Text>
        </View>

        {/* Thanh công cụ Sắp xếp / Chọn nhiều */}
        <View style={styles.toolBar}>
          {isSelectionMode ? (
            <TouchableOpacity onPress={handleSelectAll} style={styles.selectAllBtn} activeOpacity={0.8}>
              <Ionicons name={selectedTaskIds.length === tasksForYear.length ? "checkbox" : "square-outline"} size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.selectAllText}>
                {selectedTaskIds.length === tasksForYear.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.normalToolbar}>
              {/* Pills Sắp xếp */}
              <View style={styles.sortContainer}>
                <TouchableOpacity onPress={() => setSortBy('date')} style={sortBy === 'date' ? styles.pillBtnActive : styles.pillBtn} activeOpacity={0.7}>
                  <Text style={sortBy === 'date' ? styles.pillBtnTextActive : styles.pillBtnText}>Ngày</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSortBy('duration')} style={sortBy === 'duration' ? styles.pillBtnActive : styles.pillBtn} activeOpacity={0.7}>
                  <Text style={sortBy === 'duration' ? styles.pillBtnTextActive : styles.pillBtnText}>Thời lượng</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setSortBy('name')} style={sortBy === 'name' ? styles.pillBtnActive : styles.pillBtn} activeOpacity={0.7}>
                  <Text style={sortBy === 'name' ? styles.pillBtnTextActive : styles.pillBtnText}>Tên A-Z</Text>
                </TouchableOpacity>
              </View>
              
              {/* Nút bật Chọn nhiều */}
              {tasksForYear.length > 0 && (
                <TouchableOpacity onPress={() => setIsSelectionMode(true)} style={styles.bulkDeleteTrigger} activeOpacity={0.7}>
                  <Ionicons name="trash-outline" size={15} color="#4a5568" style={{ marginRight: 4 }} />
                  <Text style={styles.bulkDeleteTriggerText}>Xóa loạt</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {tasksForYear.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={{ color: "gray", fontStyle: "italic" }}>
              Không có tác vụ nào trong năm {currentYear}.
            </Text>
          </View>
        ) : (
          <View style={styles.timelineBlock}>
            {tasksForYear.map(task => {
              const dateStr = task.startDate;
              let completedDaysArr: string[] = [];
              try {
                completedDaysArr = typeof task.completedDays === 'string'
                  ? JSON.parse(task.completedDays || '[]')
                  : (Array.isArray(task.completedDays) ? task.completedDays : []);
              } catch { }
              const isCompletedOnStart = completedDaysArr.includes(dateStr);

              return (
                <TaskItem 
                  key={task.id} 
                  task={{
                    ...task,
                    isDone: isCompletedOnStart
                  }} 
                  onToggle={toggleTask} 
                  onSelect={handleSelectTask} 
                  showDate={true} 
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  isSelectionMode={isSelectionMode}
                  isSelected={selectedTaskIds.includes(task.id)}
                  onSelectToggle={handleSelectToggle}
                  onSwipeActive={handleSwipeActive}
                  showDuration={true}
                />
              );
            })}
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    paddingTop: 20,
  },
  // Multi selection header
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
    marginBottom: 4,
  },
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  cancelText: {
    fontSize: 15,
    color: '#718096',
    fontWeight: '600',
  },
  deleteText: {
    fontSize: 15,
    color: '#ef4444',
    fontWeight: '700',
  },
  selectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a202c',
  },
  toolBar: {
    marginHorizontal: 15,
    marginBottom: 12,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#4a5568',
    alignSelf: 'flex-start',
  },
  selectAllText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  normalToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  sortContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  pillBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#edf2f7',
  },
  pillBtnActive: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#007bff',
  },
  pillBtnText: {
    fontSize: 12,
    color: '#4a5568',
    fontWeight: '600',
  },
  pillBtnTextActive: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  bulkDeleteTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cbd5e0',
    backgroundColor: '#fff',
  },
  bulkDeleteTriggerText: {
    fontSize: 12,
    color: '#4a5568',
    fontWeight: '600',
  },
  summaryBox: {
    backgroundColor: "#fff",
    marginHorizontal: 15,
    marginVertical: 15,
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#e0e0e0"
  },
  summaryTitle: {
    fontSize: 14,
    color: "gray",
    textTransform: "uppercase",
    fontWeight: "600",
    marginBottom: 8
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2563eb"
  },
  timelineBlock: {
    backgroundColor: "#fff",
    marginHorizontal: 15,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
    overflow: 'hidden',
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 40,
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