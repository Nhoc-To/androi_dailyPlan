import * as SQLite from 'expo-sqlite';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (dbInstance) return dbInstance;

  dbInstance = await SQLite.openDatabaseAsync('dailyplan.db');
  
  await dbInstance.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      note TEXT,
      startDate TEXT,
      endDate TEXT,
      category TEXT,
      color TEXT,
      reminder TEXT,
      repeat TEXT,
      isDone INTEGER NOT NULL DEFAULT 0
    );
  `);

  try {
    await dbInstance.execAsync(`ALTER TABLE tasks ADD COLUMN startTime TEXT`);
  } catch (e) {
    // Bỏ qua nếu đã tồn tại
  }

  try {
    await dbInstance.execAsync(`ALTER TABLE tasks ADD COLUMN endTime TEXT`);
  } catch (e) {
    // Bỏ qua nếu đã tồn tại
  }

  try {
    await dbInstance.execAsync(`ALTER TABLE tasks ADD COLUMN description TEXT`);
  } catch (e) {
  }

  try {
    await dbInstance.execAsync(`ALTER TABLE tasks ADD COLUMN completedDays TEXT`);
  } catch (e) {
  }
  
  return dbInstance;
};

