// 학교 정보(NEIS 급식/시간표) API — back_end/school-service/app/routers/school.py
// 404 SCHOOL_MEAL_NOT_FOUND / SCHOOL_TIMETABLE_NOT_FOUND(주말·방학), 502 SCHOOL_NEIS_API_ERROR 가능

import { apiClient, withQuery } from './client';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export interface Meal {
  mealType: MealType;
  menu: string[];
  calorie: string;
}

export interface TimetablePeriod {
  period: number;
  subject: string;
}

// 10.1 급식 — date 없으면 오늘
export async function fetchMeals(date?: string): Promise<{ date: string; meals: Meal[] }> {
  const res = await apiClient<{ date: string; meals: { meal_type: MealType; menu: string[]; calorie: string }[] }>(
    withQuery('/school/meals', { date })
  );
  return {
    date: res.date,
    meals: res.meals.map((m) => ({ mealType: m.meal_type, menu: m.menu, calorie: m.calorie })),
  };
}

// 10.2 시간표 — grade/classNm 필수, date 없으면 오늘
export async function fetchTimetable(
  grade: number,
  classNm: number,
  date?: string
): Promise<{ date: string; periods: TimetablePeriod[] }> {
  const res = await apiClient<{ date: string; grade: number; class_nm: number; periods: TimetablePeriod[] }>(
    withQuery('/school/timetable', { date, grade, class_nm: classNm })
  );
  return { date: res.date, periods: res.periods };
}

// 10.3 주간 시간표 — startDate(월요일) 없으면 이번 주
export async function fetchWeeklyTimetable(
  grade: number,
  classNm: number,
  startDate?: string
): Promise<{ startDate: string; endDate: string; days: { date: string; weekday: string; periods: TimetablePeriod[] }[] }> {
  const res = await apiClient<{
    start_date: string;
    end_date: string;
    grade: number;
    class_nm: number;
    days: { date: string; weekday: string; periods: TimetablePeriod[] }[];
  }>(withQuery('/school/timetable/week', { start_date: startDate, grade, class_nm: classNm }));
  return { startDate: res.start_date, endDate: res.end_date, days: res.days };
}
