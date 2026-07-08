/*캘린더*/
// 캘린더 페이지: 컴포넌트 조립만 담당
// 달력 격자는 fetch 없이 항상 렌더링되고, 오늘의 일정 패널만 선택한 날짜 데이터를 불러옴

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { TodaySchedulePanel } from '@/components/calendar/TodaySchedulePanel';
import { PlanForm } from '@/components/calendar/PlanForm';
import { usePlansByDate, useCreatePlan, useUpdatePlan, useDeletePlan } from '@/hooks/usePlans';
import { formatDateLabel } from '@/lib/utils/date';
import { Plan, Priority } from '@/types/plan';

export default function CalendarPage() {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(7);
  const [selectedDate, setSelectedDate] = useState('2026-07-07');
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
    <div className="flex">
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

      {isFormOpen && (
        <PlanForm
          dateLabel={formatDateLabel(selectedDate)}
          initialPlan={editingPlan}
          isSubmitting={createPlan.isPending || updatePlan.isPending}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      )}
    </div>
  );
}
