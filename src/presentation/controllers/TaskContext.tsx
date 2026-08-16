import React, { createContext, useContext, useEffect, useState } from 'react';
import { Task } from '../../domain/entities/Task';
import { SQLiteTaskRepo } from '../../infrastructure/repositories/SQLiteTaskRepo';
import { getDatabase } from '../../infrastructure/database/DatabaseConnection';
import { parseISO, isSameDay, isAfter, startOfDay } from 'date-fns';
import { scheduleTaskReminder } from '../../infrastructure/notification/NotificationService';

interface TaskContextType {
  tasks: Task[];
  loadTasks: () => Promise<void>;
  addTask: (task: Omit<Task, 'id'>) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  deleteTasks: (ids: string[]) => Promise<void>;
  getTasksForDate: (date: Date) => Task[];
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);
const repo = new SQLiteTaskRepo();

export const TaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tasks, setTasks] = useState<Task[]>([]);

  const loadTasks = async () => {
    try {
      await getDatabase();
      const allTasks = await repo.getAllTasks();
      setTasks(allTasks);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const addTask = async (task: Omit<Task, 'id'>) => {
    const newTask = await repo.addTask({
      ...task,
      completedDays: task.completedDays || '[]'
    });
    if (newTask.reminder && newTask.reminder !== "Không") {
      await scheduleTaskReminder(newTask);
    }
    await loadTasks();
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    await repo.updateTask(id, updates);
    await loadTasks();
  };

  const deleteTask = async (id: string) => {
    await repo.deleteTask(id);
    await loadTasks();
  };

  const deleteTasks = async (ids: string[]) => {
    for (const id of ids) {
      await repo.deleteTask(id);
    }
    await loadTasks();
  };

  const getTasksForDate = (date: Date) => {
    const targetDate = startOfDay(date);
    return tasks.filter(task => {
      if (!task.startDate) return false;
      
      const start = startOfDay(parseISO(task.startDate));
      const end = task.endDate ? startOfDay(parseISO(task.endDate)) : start;

      // Target date is before start date
      if (targetDate < start) return false;

      // Determine recurrence end limit
      // If endDate is different from startDate, it acts as a limit.
      // If they are equal, the recurrence is indefinite.
      const hasEndDateLimit = task.endDate && task.endDate !== task.startDate;
      const endLimit = hasEndDateLimit ? startOfDay(parseISO(task.endDate)) : null;

      if (endLimit && targetDate > endLimit) return false;

      // 1. No repeat (Không lặp)
      if (!task.repeat || task.repeat === 'Không') {
        return targetDate <= end;
      }

      // 2. Daily repeat (Hàng ngày)
      if (task.repeat === 'Hàng ngày') {
        return true;
      }

      // 3. Weekly repeat (Hàng tuần)
      if (task.repeat === 'Hàng tuần') {
        return targetDate.getDay() === start.getDay();
      }

      // 4. Monthly repeat (Hàng tháng)
      if (task.repeat === 'Hàng tháng') {
        return targetDate.getDate() === start.getDate();
      }

      return false;
    });
  };

  return (
    <TaskContext.Provider value={{ tasks, loadTasks, addTask, updateTask, deleteTask, deleteTasks, getTasksForDate }}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTasks = () => {
  const context = useContext(TaskContext);
  if (!context) throw new Error('useTasks must be used within TaskProvider');
  return context;
};
