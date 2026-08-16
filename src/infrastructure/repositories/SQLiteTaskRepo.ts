import { TaskRepository } from '../../domain/repositories/TaskRepository';
import { Task } from '../../domain/entities/Task';
import { getDatabase } from '../database/DatabaseConnection';

export class SQLiteTaskRepo implements TaskRepository {
  async getAllTasks(): Promise<Task[]> {
    const db = await getDatabase();
    const result = await db.getAllAsync('SELECT * FROM tasks');
    return result.map((row: any) => ({
      ...row,
      isDone: row.isDone === 1,
      completedDays: row.completedDays || '[]'
    })) as Task[];
  }

  async addTask(task: Omit<Task, 'id'>): Promise<Task> {
    const db = await getDatabase();
    const id = Date.now().toString() + Math.floor(Math.random() * 1000).toString();
    const completedDaysVal = task.completedDays || '[]';
    
    await db.runAsync(
      `INSERT INTO tasks (id, title, note, description, startDate, startTime, endDate, endTime, category, color, reminder, repeat, isDone, completedDays) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        task.title,
        task.note,
        task.description || null,
        task.startDate,
        task.startTime || null,
        task.endDate,
        task.endTime || null,
        task.category,
        task.color,
        task.reminder,
        task.repeat,
        task.isDone ? 1 : 0,
        completedDaysVal
      ]
    );

    return { id, ...task, completedDays: completedDaysVal } as Task;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task | null> {
    const db = await getDatabase();
    const currentTasks = await db.getAllAsync('SELECT * FROM tasks WHERE id = ?', [id]);
    if (currentTasks.length === 0) return null;

    const currentTask = currentTasks[0] as any;
    const isDone = updates.isDone !== undefined ? (updates.isDone ? 1 : 0) : currentTask.isDone;
    const completedDays = updates.completedDays !== undefined ? updates.completedDays : (currentTask.completedDays || '[]');

    await db.runAsync(
      `UPDATE tasks SET 
        title = ?, note = ?, description = ?, startDate = ?, startTime = ?, endDate = ?, endTime = ?, category = ?, color = ?, reminder = ?, repeat = ?, isDone = ?, completedDays = ? 
       WHERE id = ?`,
      [
        updates.title ?? currentTask.title,
        updates.note ?? currentTask.note,
        updates.description !== undefined ? updates.description : currentTask.description,
        updates.startDate ?? currentTask.startDate,
        updates.startTime !== undefined ? updates.startTime : currentTask.startTime,
        updates.endDate ?? currentTask.endDate,
        updates.endTime !== undefined ? updates.endTime : currentTask.endTime,
        updates.category ?? currentTask.category,
        updates.color ?? currentTask.color,
        updates.reminder ?? currentTask.reminder,
        updates.repeat ?? currentTask.repeat,
        isDone,
        completedDays,
        id
      ]
    );

    return { ...currentTask, ...updates, isDone: isDone === 1, completedDays };
  }

  async deleteTask(id: string): Promise<boolean> {
    const db = await getDatabase();
    const result = await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
    return result.changes > 0;
  }
}
