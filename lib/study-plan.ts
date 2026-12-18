export interface StudyPlan {
  testId: string;
  dailyMinutes: number;
  prioritySubjects: string[];
  completedDays: number;
  totalDays: number;
}

interface PlannableTest {
  id: string;
  subject: string;
  date: string;
}

/**
 * Deterministic study-plan builder (no AI). Recomputes the plan from today:
 * days until the test, daily minutes, priority subjects. A regenerated plan
 * starts with completedDays = 0.
 */
export function buildStudyPlan(test: PlannableTest): StudyPlan | null {
  const today = new Date();
  const testDate = new Date(test.date);
  const daysUntilTest = Math.ceil((testDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntilTest <= 0) return null;

  const dailyMinutes = Math.max(30, Math.min(120, 60 + (daysUntilTest < 7 ? 30 : 0)));

  return {
    testId: test.id,
    dailyMinutes,
    prioritySubjects: [test.subject],
    completedDays: 0,
    totalDays: daysUntilTest,
  };
}
