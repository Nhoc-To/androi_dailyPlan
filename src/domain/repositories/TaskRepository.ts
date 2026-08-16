import { Task } from '../entities/Task';

export interface TaskRepository {
  getAllTasks(): Promise<Task[]>;
  addTask(task: Omit<Task, 'id'>): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task | null>;
  deleteTask(id: string): Promise<boolean>;
}
