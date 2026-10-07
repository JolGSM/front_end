/*캘린더*/
// 캘린더 페이지: 컴포넌트 조립만 담당
// 달력 격자는 fetch 없이 항상 렌더링되고, 오늘의 일정 패널만 선택한 날짜 데이터를 불러옴

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { ScaleToFit } from '@/components/common/ScaleToFit';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { TodaySchedulePanel } from '@/components/calendar/TodaySchedulePanel';
import { PlanForm } from '@/components/calendar/PlanForm';
import { usePlansByDate, useCreatePlan, useUpdatePlan, useDeletePlan } from '@/hooks/usePlans';
import { formatDateLabel, toDateString } from '@/lib/utils/date';
import { Plan, Priority } from '@/types/plan';

// 오늘 날짜로 초기 선택 — 하드코딩하면 시간이 지나도 캘린더가 그날짜에 멈춰있음
function getToday() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, dateStr: toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate()) };
}

export default function CalendarPage() {
  const today = getToday();
  const [year, setYear] = useState(today.year);
  const [month, setMonth] = useState(today.month);
  const [selectedDate, setSelectedDate] = useState(today.dateStr);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  const { data: todayPlans, isLoading, isError } = usePlansByDate(selectedDate);
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const deletePlan = useDeletePlan(selectedDate);

  const plans = todayPlans ?? [];
  const eventDates = plans.length > 0 ? [selectedDate] : [];

  const handlePrevMonth = () => {
    if (month === 1) { setYear(year - 1); setMonth(12); }
    else setMonth(month - 1);
  };
  const handleNextMonth = () => {
    if (month === 12) { setYear(year + 1); setMonth(1); }
    else setMonth(month + 1);
  };

  const openCreateForm = () => {
    setEditingPlan(null);
    setIsFormOpen(true);
  };
  const openEditForm = (plan: Plan) => {
    setEditingPlan(plan);
    setIsFormOpen(true);
  };
  const closeForm = () => setIsFormOpen(false);

  const handleSubmit = (input: {
    title: string;
    startTime: string;
    endTime: string;
    targetDuration: string;
    priority: Priority;
  }) => {
    if (editingPlan) {
      updatePlan.mutate(
        { id: editingPlan.id, input: { ...input, date: selectedDate } },
        { onSuccess: closeForm }
      );
    } else {
      createPlan.mutate({ ...input, date: selectedDate }, { onSuccess: closeForm });
    }
  };

  const handleDelete = (plan: Plan) => {
    if (confirm(`"${plan.title}" 일정을 삭제할까요?`)) {
      deletePlan.mutate(plan.id);
    }
  };

  return (
    <>
      <ScaleToFit width={1232}>
        <div className="flex h-full">
          <Header />

          <CalendarGrid
            year={year}
            month={month}
            selectedDate={selectedDate}
            eventDates={eventDates}
            onSelectDate={setSelectedDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
          />
          <TodaySchedulePanel
            dateLabel={formatDateLabel(selectedDate)}
            plans={plans}
            isLoading={isLoading}
            isError={isError}
            onAddClick={openCreateForm}
            onEditClick={openEditForm}
            onDeleteClick={handleDelete}
          />
        </div>
      </ScaleToFit>

      {isFormOpen && (
        <PlanForm
          dateLabel={formatDateLabel(selectedDate)}
          initialPlan={editingPlan}
          isSubmitting={createPlan.isPending || updatePlan.isPending}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      )}
    </>
  );
}
