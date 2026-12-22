// 실행: node --test scripts/alarm.test.mjs (Node 22.18 이상)
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseServerTime } from '../lib/utils/date.ts';
import { getPlanAlarm } from '../lib/utils/plan-status.ts';

const plan = { id: '7', title: '영어', date: '2026-12-22', startTime: '09:00', endTime: '10:00' };
const at = (h, m, s = 0, d = 22) => new Date(2026, 11, d, h, m, s);

test('10분 전부터 시작 전까지는 남은 시간을 알린다', () => {
  assert.equal(getPlanAlarm(plan, at(8, 49, 59)), null);
  assert.match(getPlanAlarm(plan, at(8, 50)).body, /10분 뒤/);
  assert.match(getPlanAlarm(plan, at(8, 57, 30)).body, /3분 뒤/);
});

test('시작하면 따로 한 번 더 알리고, 한참 지나면 알리지 않는다', () => {
  const start = getPlanAlarm(plan, at(9, 0));
  assert.match(start.body, /시작할 시간/);
  assert.notEqual(start.key, getPlanAlarm(plan, at(8, 50)).key);
  assert.equal(getPlanAlarm(plan, at(9, 10)), null);
});

test('짧은 일정은 끝난 뒤에 시작 알림을 보내지 않는다', () => {
  assert.equal(getPlanAlarm({ ...plan, endTime: '09:03' }, at(9, 4)), null);
});

test('시간을 바꾸면 다시 울리도록 key가 달라진다', () => {
  assert.notEqual(getPlanAlarm(plan, at(9, 0)).key, getPlanAlarm({ ...plan, startTime: '09:05' }, at(9, 5)).key);
});

test('자정 직후 일정은 전날 밤에 알린다', () => {
  const midnight = { ...plan, date: '2026-12-23', startTime: '00:05', endTime: '01:00' };
  assert.match(getPlanAlarm(midnight, at(23, 55)).body, /10분 뒤/);
});

test('타임존 없는 서버 시각은 UTC로 읽는다', () => {
  const utc = Date.UTC(2026, 11, 22, 0, 0);
  for (const v of ['2026-12-22T00:00:00', '2026-12-22T00:00:00Z', '2026-12-22T09:00:00+09:00', '2026-12-22T00:00:00.000000']) {
    assert.equal(parseServerTime(v).getTime(), utc);
  }
});
