import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Task } from "../../domain/entities/Task";
import Swipeable from "react-native-gesture-handler/Swipeable";

interface TaskItemProps {
  task: Task;
  onToggle: (id: string, currentDone: boolean) => void;
  onSelect?: (task: Task) => void;
  showDate?: boolean;
  isSelected?: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  isSelectionMode?: boolean;
  onSelectToggle?: (id: string) => void;
  onSwipeActive?: (id: string, ref: any) => void;
  showDuration?: boolean;
}

export default function TaskItem({ 
  task, 
  onToggle, 
  onSelect, 
  showDate = false, 
  isSelected = false,
  onEdit,
  onDelete,
  isSelectionMode = false,
  onSelectToggle,
  onSwipeActive,
  showDuration = false
}: TaskItemProps) {
  const swipeableRef = React.useRef<any>(null);
  const hasReminder = task.reminder && task.reminder !== "Không" && task.reminder !== "";
  const hasRepeat = task.repeat && task.repeat !== "Không" && task.repeat !== "";

  const dragXRef = React.useRef<any>(null);
  const listenerIdRef = React.useRef<string | null>(null);
  const leftTriggered = React.useRef(false);
  const rightTriggered = React.useRef(false);

  React.useEffect(() => {
    return () => {
      if (dragXRef.current && listenerIdRef.current) {
        dragXRef.current.removeListener(listenerIdRef.current);
      }
    };
  }, []);

  const setupDragListener = (dragX: any) => {
    if (dragXRef.current === dragX) return;
    dragXRef.current = dragX;

    if (listenerIdRef.current) {
      dragX.removeListener(listenerIdRef.current);
    }

    const { width: SCREEN_WIDTH } = Dimensions.get("window");
    const swipeThreshold = SCREEN_WIDTH * 0.5;

    listenerIdRef.current = dragX.addListener(({ value }: { value: number }) => {
      if (value > swipeThreshold && !leftTriggered.current) {
        leftTriggered.current = true;
        if (onEdit) {
          onEdit(task.id);
        }
        swipeableRef.current?.close();
      } else if (value < -swipeThreshold && !rightTriggered.current) {
        rightTriggered.current = true;
        if (onDelete) {
          onDelete(task.id);
        }
        swipeableRef.current?.close();
      }
    });
  };

  // Hàm định dạng phân cấp thời gian
  const formatDuration = (ms: number): string => {
    if (ms <= 0) return "0 phút";
    const sec = Math.floor(ms / 1000);
    const min = Math.floor(sec / 60);
    const hr = Math.floor(min / 60);
    const day = Math.floor(hr / 24);

    if (day >= 1) return `${day} ngày`;
    if (hr >= 1) return `${hr} giờ`;
    return `${Math.max(1, min)} phút`;
  };

  // Tính toán tổng thời gian và thời gian còn lại
  const start = new Date(task.startDate + "T" + (task.startTime || "00:00"));
  const end = new Date((task.endDate || task.startDate) + "T" + (task.endTime || "23:59"));
  const totalMs = end.getTime() - start.getTime();

  const now = new Date();
  const remainingMs = end.getTime() - now.getTime();

  let durationText = "";
  let isOverdue = remainingMs <= 0;

  if (task.isDone) {
    durationText = `Đã xong / Tổng ${formatDuration(totalMs)}`;
  } else if (isOverdue) {
    durationText = `Quá hạn / Tổng ${formatDuration(totalMs)}`;
  } else {
    durationText = `Còn ${formatDuration(remainingMs)} / Tổng ${formatDuration(totalMs)}`;
  }

  const renderLeftActions = (progress: any, dragX: any) => {
    if (!onEdit) return null;
    setupDragListener(dragX);
    return (
      <TouchableOpacity 
        style={styles.leftAction} 
        onPress={() => onEdit(task.id)}
        activeOpacity={0.8}
      >
        <Ionicons name="create-outline" size={20} color="#fff" />
        <Text style={styles.actionText}>Sửa</Text>
      </TouchableOpacity>
    );
  };

  const renderRightActions = (progress: any, dragX: any) => {
    if (!onDelete) return null;
    setupDragListener(dragX);
    return (
      <TouchableOpacity 
        style={styles.rightAction} 
        onPress={() => onDelete(task.id)}
        activeOpacity={0.8}
      >
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text style={styles.actionText}>Xóa</Text>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeableRef}
      enabled={!isSelectionMode}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      containerStyle={styles.swipeContainer}
      onSwipeableWillOpen={() => {
        if (onSwipeActive) {
          onSwipeActive(task.id, swipeableRef.current);
        }
      }}
      onSwipeableClose={() => {
        leftTriggered.current = false;
        rightTriggered.current = false;
      }}
    >
      <TouchableOpacity 
        style={[
          styles.taskCard, 
          { 
            backgroundColor: task.color ? task.color + '12' : '#f7fafc',
            borderLeftColor: task.color || '#cbd5e0',
            opacity: task.isDone ? 0.65 : 1
          },
          isSelected && styles.taskCardSelected
        ]}
        activeOpacity={0.7}
        onPress={() => {
          if (isSelectionMode && onSelectToggle) {
            onSelectToggle(task.id);
          } else if (onSelect) {
            onSelect(task);
          }
        }}
      >
        <View style={styles.cardContent}>
          {/* Checkbox column */}
          <TouchableOpacity 
            style={styles.checkboxArea}
            onPress={() => {
              if (isSelectionMode && onSelectToggle) {
                onSelectToggle(task.id);
              } else {
                onToggle(task.id, task.isDone);
              }
            }}
            activeOpacity={0.5}
          >
            {isSelectionMode ? (
              isSelected ? (
                <Ionicons name="checkbox" size={22} color="#ef4444" />
              ) : (
                <Ionicons name="square-outline" size={22} color="#a0aec0" />
              )
            ) : task.isDone ? (
              <Ionicons name="checkbox" size={22} color={task.color || "#4a5568"} />
            ) : (
              <Ionicons name="square-outline" size={22} color={task.color || "#a0aec0"} />
            )}
          </TouchableOpacity>

          {/* Text column */}
          <View style={styles.infoArea}>
            <View style={styles.titleRow}>
              <Text style={[styles.taskTitle, task.isDone && styles.taskTitleDone]} numberOfLines={1}>
                {task.title}
              </Text>
              
              {/* Category Pill */}
              {task.category ? (
                <View style={[styles.categoryBadge, { backgroundColor: (task.color || '#718096') + '20' }]}>
                  <Text style={[styles.categoryText, { color: task.color || '#4a5568' }]}>
                    {task.category}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Description */}
            {task.description ? (
              <Text style={[styles.taskDescription, task.isDone && styles.taskTextDone]} numberOfLines={1}>
                {task.description}
              </Text>
            ) : null}

            {/* Dải tiến trình đếm ngược hiển thị hạn */}
            <View style={[
              styles.durationBadge, 
              task.isDone ? styles.badgeDone : (isOverdue ? styles.badgeOverdue : styles.badgeActive)
            ]}>
              <Ionicons 
                name={task.isDone ? "checkmark-circle-outline" : "hourglass-outline"} 
                size={12} 
                color={task.isDone ? "#10b981" : (isOverdue ? "#ef4444" : "#007bff")} 
                style={{ marginRight: 4 }} 
              />
              <Text style={[
                styles.durationText, 
                { color: task.isDone ? "#10b981" : (isOverdue ? "#ef4444" : "#007bff") }
              ]}>
                {durationText}
              </Text>
            </View>

            {/* Metadata Row (Time, Reminder, Repeat) */}
            <View style={styles.metaRow}>
              {/* Time / Date */}
              {task.startDate ? (
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={13} color="#718096" />
                  <Text style={styles.metaText}>
                    {(() => {
                      const formatD = (dStr: string) => {
                        const parts = dStr.split('-');
                        if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
                        return dStr;
                      };
                      const startPart = `${formatD(task.startDate)}${task.startTime ? ' ' + task.startTime : ''}`;
                      const endPart = task.endDate && task.endDate !== task.startDate
                        ? ` - ${formatD(task.endDate)}${task.endTime && task.endTime !== '23:59' ? ' ' + task.endTime : ''}`
                        : (task.endTime && task.endTime !== '23:59' ? ` - ${task.endTime}` : '');
                      return `${startPart}${endPart}`;
                    })()}
                  </Text>
                </View>
              ) : null}

              {/* Deadline (Hạn) */}
              {task.startDate ? (
                <View style={styles.metaItem}>
                  <Text style={styles.metaText}>
                    Hạn: {(() => {
                      const formatD = (dStr: string) => {
                        const parts = dStr.split('-');
                        if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
                        return dStr;
                      };
                      const limitDate = task.endDate || task.startDate;
                      const limitTime = task.endTime && task.endTime !== '23:59' ? ` ${task.endTime}` : '';
                      return `${formatD(limitDate)}${limitTime}`;
                    })()}
                  </Text>
                </View>
              ) : null}

              {/* Reminder */}
              {hasReminder ? (
                <View style={styles.metaItem}>
                  <Ionicons name="notifications-outline" size={13} color="#718096" />
                  <Text style={styles.metaText}>{task.reminder}</Text>
                </View>
              ) : null}

              {/* Repeat */}
              {hasRepeat ? (
                <View style={styles.metaItem}>
                  <Ionicons name="sync-outline" size={12} color="#718096" />
                  <Text style={styles.metaText}>{task.repeat}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  swipeContainer: {
    marginHorizontal: 15,
    marginVertical: 6,
    borderRadius: 14,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  taskCard: {
    marginHorizontal: 0,
    marginVertical: 0,
    borderRadius: 14,
    borderLeftWidth: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  taskCardSelected: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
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
  taskTitleDone: {
    textDecorationLine: "line-through",
    color: "#a0aec0",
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
  taskTextDone: {
    textDecorationLine: "line-through",
    color: "#a0aec0",
  },
  // Duration tag styles
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  badgeActive: {
    backgroundColor: '#007bff15',
  },
  badgeDone: {
    backgroundColor: '#10b98115',
  },
  badgeOverdue: {
    backgroundColor: '#ef444415',
  },
  durationText: {
    fontSize: 11,
    fontWeight: '600',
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
  leftAction: {
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    height: '100%',
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  rightAction: {
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    height: '100%',
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
  }
});
