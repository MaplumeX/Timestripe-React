// 测试 SettingsContext 的 monthGoals 字段初始化逻辑
const columnSortStates = {
  day: { type: 'createdAt', direction: 'asc' },
  week: { type: 'createdAt', direction: 'asc' },
  month: { type: 'createdAt', direction: 'asc' },
  year: { type: 'createdAt', direction: 'asc' }
  // 注意：缺少 monthGoals 字段
};

// 模拟我们的防御性检查逻辑
const monthGoalsSortState = columnSortStates.monthGoals || { type: 'createdAt', direction: 'asc' };

console.log('测试结果:');
console.log('monthGoalsSortState:', monthGoalsSortState);
console.log('type:', monthGoalsSortState.type);
console.log('direction:', monthGoalsSortState.direction);

// 测试完整状态的情况
const completeStates = {
  day: { type: 'createdAt', direction: 'asc' },
  week: { type: 'createdAt', direction: 'asc' },
  month: { type: 'createdAt', direction: 'asc' },
  year: { type: 'createdAt', direction: 'asc' },
  monthGoals: { type: 'alphabetical', direction: 'desc' }
};

const completeMonthGoalsSortState = completeStates.monthGoals || { type: 'createdAt', direction: 'asc' };
console.log('\n完整状态测试:');
console.log('monthGoalsSortState:', completeMonthGoalsSortState);
console.log('type:', completeMonthGoalsSortState.type);
console.log('direction:', completeMonthGoalsSortState.direction);