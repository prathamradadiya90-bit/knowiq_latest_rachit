import {
  BlueprintChapter,
  BlueprintTask,
  BlueprintUnit,
  TaskRecord,
} from '../types/knowiq';

export function isTaskCompleted(
  taskId: string,
  taskRecords: Record<string, TaskRecord>
): boolean {
  const rec = taskRecords[taskId];
  return Boolean(rec && rec.playCount > 0);
}

export function getUnitStats(
  unit: BlueprintUnit,
  taskRecords: Record<string, TaskRecord>
): { completed: number; total: number; pct: number } {
  const total = unit.tasks.length;
  const completed = unit.tasks.filter((t) => isTaskCompleted(t.id, taskRecords)).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

export function isUnitCompleted(
  unit: BlueprintUnit,
  taskRecords: Record<string, TaskRecord>
): boolean {
  return unit.tasks.every((t) => isTaskCompleted(t.id, taskRecords));
}

export function getChapterStats(
  chapter: BlueprintChapter,
  taskRecords: Record<string, TaskRecord>
): { completed: number; total: number; pct: number; unitsCompleted: number } {
  const unitTasks = chapter.units.flatMap((u) => u.tasks);
  const allTasks: BlueprintTask[] = [...unitTasks, chapter.guardianTask];
  const completed = allTasks.filter((t) => isTaskCompleted(t.id, taskRecords)).length;
  const total = allTasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const unitsCompleted = chapter.units.filter((u) => isUnitCompleted(u, taskRecords)).length;
  return { completed, total, pct, unitsCompleted };
}

export function isChapterCompleted(
  chapter: BlueprintChapter,
  taskRecords: Record<string, TaskRecord>
): boolean {
  const unitsDone = chapter.units.every((u) => isUnitCompleted(u, taskRecords));
  return unitsDone && isTaskCompleted(chapter.guardianTask.id, taskRecords);
}

export function isChapterUnlocked(
  chapterIndex: number,
  chapters: BlueprintChapter[],
  taskRecords: Record<string, TaskRecord>
): boolean {
  if (chapterIndex <= 0) return true;
  const prevChapter = chapters[chapterIndex - 1];
  return prevChapter ? isChapterCompleted(prevChapter, taskRecords) : false;
}

export function isUnitUnlocked(
  chapterIndex: number,
  unitIndex: number,
  chapters: BlueprintChapter[],
  taskRecords: Record<string, TaskRecord>
): boolean {
  if (!isChapterUnlocked(chapterIndex, chapters, taskRecords)) return false;
  if (unitIndex <= 0) return true;
  const chapter = chapters[chapterIndex];
  const prevUnit = chapter?.units[unitIndex - 1];
  return prevUnit ? isUnitCompleted(prevUnit, taskRecords) : false;
}

export function isTaskUnlocked(
  chapterIndex: number,
  unitIndex: number,
  taskIndex: number,
  chapters: BlueprintChapter[],
  taskRecords: Record<string, TaskRecord>
): boolean {
  if (!isUnitUnlocked(chapterIndex, unitIndex, chapters, taskRecords)) return false;
  if (taskIndex <= 0) return true;
  const unit = chapters[chapterIndex]?.units[unitIndex];
  const prevTask = unit?.tasks[taskIndex - 1];
  return prevTask ? isTaskCompleted(prevTask.id, taskRecords) : false;
}

export function isGuardianUnlocked(
  chapterIndex: number,
  chapters: BlueprintChapter[],
  taskRecords: Record<string, TaskRecord>
): boolean {
  const chapter = chapters[chapterIndex];
  return chapter ? chapter.units.every((u) => isUnitCompleted(u, taskRecords)) : false;
}

export function getOverallProgressPct(
  chapters: BlueprintChapter[],
  taskRecords: Record<string, TaskRecord>
): number {
  let completed = 0;
  let total = 0;
  for (const ch of chapters) {
    const s = getChapterStats(ch, taskRecords);
    completed += s.completed;
    total += s.total;
  }
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}
