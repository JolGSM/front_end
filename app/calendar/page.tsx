/*캘린더*/
// 캘린더 페이지: 컴포넌트 조립만 담당
// 달력 격자는 이번 달 일정 있는 날에 점을 찍고(전체 일정 1회 조회), 일정 패널은 선택한 날짜 데이터를 불러옴
// 오늘 날짜로 그리는 화면이라 브라우저에서만 그림(useIsClient) — 빌드 날짜로 미리 그리면 hydration 오류(#418)

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { CalendarGrid } from '@/components/calendar/CalendarGrid';
import { TodaySchedulePanel } from '@/components/calendar/TodaySchedulePanel';
import { PlanForm } from '@/components/calendar/PlanForm';
import { PlanFeedbackCard } from '@/components/calendar/PlanFeedbackCard';
import { usePlansByDate, usePlanDates, useCreatePlan, useUpdatePlan, useDeletePlan, useSetPlanCompleted } from '@/hooks/usePlans';
import { useIsClient } from '@/hooks/useIsClient';
import { isAlarmOn, requestAlarmPermission } from '@/lib/utils/alarm';
import { formatDateLabel, toDateString } from '@/lib/utils/date';
import { Plan, Priority } from '@/types/plan';
import { ApiError } from '@/types/api';

// 일정 저장/삭제 실패 사유 문구
function planErrorMessage(err: unknown, action: string): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return '로그인이 필요합니다. 다시 로그인해주세요.';
    if (err.code === 'NETWORK_ERROR' || err.status >= 500) return `서버에 연결할 수 없어 일정을 ${action}하지 못했습니다.`;
    if (err.code === 'VALIDATION_ERROR')
      return '입력값이 올바르지 않습니다. 제목은 1~200자, 종료 시간은 시작 시간보다 늦어야 합니다.';
  }
  return `일정을 ${action}하지 못했습니다.`;
}

// 오늘 날짜로 초기 선택 — 하드코딩하면 시간이 지나도 캘린더가 그날짜에 멈춰있음
function getToday() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, dateStr: toDateString(now.getFullYear(), now.getMonth() + 1, now.getDate()) };
}

export default function CalendarPage() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="flex flex-col md:flex-row">
        <Header />
        <main className="min-h-screen flex-1" aria-busy="true" />
      </div>
    );
  }
  return <CalendarContent />;
}

function CalendarContent() {
  const today = getToday();
  const [year, setYear] = useState(today.year);
  const [month, setMonth] = useState(today.month);
  const [selectedDate, setSelectedDate] = useState(today.dateStr);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  const { data: todayPlans, isLoading, isError } = usePlansByDate(selectedDate);
  const createPlan = useCreatePlan();
  const updatePlan = useUpdatePlan();
  const setCompleted = useSetPlanCompleted();
  const deletePlan = useDeletePlan();

  const plans = todayPlans ?? [];
  const eventDates = usePlanDates();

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
    // 저장 버튼을 누른 지금이 알림 권한을 물어볼 수 있는 순간 (이미 답했으면 다시 묻지 않음)
    if (isAlarmOn('plan')) void requestAlarmPermission();
    if (editingPlan) {
      updatePlan.mutate(
        { id: editingPlan.id, input: { ...input, date: selectedDate } },
        { onSuccess: closeForm, onError: (err) => alert(planErrorMessage(err, '수정')) }
      );
    } else {
      createPlan.mutate(
        { ...input, date: selectedDate },
        { onSuccess: closeForm, onError: (err) => alert(planErrorMessage(err, '추가')) }
      );
    }
  };

  const handleDelete = (plan: Plan) => {
    if (confirm(`"${plan.title}" 일정을 삭제할까요?`)) {
      deletePlan.mutate(plan.id, { onError: (err) => alert(planErrorMessage(err, '삭제')) });
    }
  };

  return (
    <>
      <div className="flex flex-col md:flex-row">
        <Header />

        {/* lg(1024px) 미만: 달력 아래에 일정 패널 / 이상: 나란히 */}
        <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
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
            isToday={selectedDate === today.dateStr}
            plans={plans}
            isLoading={isLoading}
            isError={isError}
            onAddClick={openCreateForm}
            onEditClick={openEditForm}
            onDeleteClick={handleDelete}
            onToggleComplete={(plan) => setCompleted.mutate({ id: plan.id, completed: !plan.completed })}
            footer={<PlanFeedbackCard date={selectedDate} hasPlans={plans.length > 0} />}
          />
        </div>
      </div>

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
