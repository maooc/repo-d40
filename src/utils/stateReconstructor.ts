import type {
  FormState,
  FormEvent,
  FormRule,
  FieldState,
  FormField,
  TimelineEvent,
} from '@/types';
import { executeAllRules, validateForm } from './rulesEngine';

// 创建初始表单状态
export function createInitialFormState(formFields: FormField[]): FormState {
  const fields: Record<string, FieldState> = {};
  
  for (const field of formFields) {
    fields[field.id] = {
      id: field.id,
      name: field.name,
      label: field.label,
      type: field.type,
      options: field.options,
      value: field.type === 'checkbox' ? [] : undefined,
      visible: field.visible,
      required: field.required,
      disabled: field.disabled,
      errors: [],
      dirty: false,
      touched: false,
    };
  }

  return {
    fields,
    overallValid: true,
    dirty: false,
    touched: false,
  };
}

// 应用单个事件到表单状态
export function applyEventToState(
  event: FormEvent,
  currentState: FormState
): FormState {
  const newState = JSON.parse(JSON.stringify(currentState)) as FormState;
  const field = newState.fields[event.fieldId];

  if (!field) {
    return newState;
  }

  switch (event.type) {
    case 'value_change':
      if (event.value !== undefined) {
        field.value = event.value;
        field.dirty = true;
      }
      break;
    case 'focus':
      field.touched = true;
      newState.touched = true;
      break;
    case 'blur':
      // 失去焦点时可以触发验证
      break;
    case 'field_visible_change':
      if (event.value !== undefined) {
        field.visible = event.value;
      }
      break;
    case 'field_required_change':
      if (event.value !== undefined) {
        field.required = event.value;
      }
      break;
  }

  // 标记表单为已修改
  if (event.type === 'value_change' && event.value !== undefined) {
    newState.dirty = true;
  }

  return newState;
}

// 获取错误状态快照
export function getErrorsSnapshot(formState: FormState): Record<string, string[]> {
  const snapshot: Record<string, string[]> = {};
  
  for (const fieldId in formState.fields) {
    const field = formState.fields[fieldId];
    if (field.errors.length > 0) {
      snapshot[fieldId] = [...field.errors];
    }
  }
  
  return snapshot;
}

// 比较两个错误快照是否有变化
export function compareErrorSnapshots(
  snapshot1: Record<string, string[]>,
  snapshot2: Record<string, string[]>
): boolean {
  const keys1 = Object.keys(snapshot1);
  const keys2 = Object.keys(snapshot2);

  if (keys1.length !== keys2.length) {
    return true;
  }

  for (const key of keys1) {
    const errors1 = snapshot1[key];
    const errors2 = snapshot2[key];

    if (!errors2) {
      return true;
    }

    if (errors1.length !== errors2.length) {
      return true;
    }

    for (let i = 0; i < errors1.length; i++) {
      if (errors1[i] !== errors2[i]) {
        return true;
      }
    }
  }

  return false;
}

// 重建单个事件点的完整状态
export function reconstructStateUpToEvent(
  events: FormEvent[],
  rules: FormRule[],
  initialState: FormState,
  targetEventIndex: number
): {
  finalState: FormState;
  timelineEvents: TimelineEvent[];
} {
  let currentState = JSON.parse(JSON.stringify(initialState)) as FormState;
  const timelineEvents: TimelineEvent[] = [];

  // 先执行一次验证获取初始错误状态
  currentState = validateForm(currentState);
  let previousErrors = getErrorsSnapshot(currentState);

  for (let i = 0; i <= targetEventIndex && i < events.length; i++) {
    const event = events[i];
    
    // 记录事件前的状态
    const stateBeforeEvent = JSON.parse(JSON.stringify(currentState)) as FormState;
    const errorsBeforeEvent = getErrorsSnapshot(stateBeforeEvent);

    // 应用事件
    currentState = applyEventToState(event, currentState);

    // 执行规则
    const ruleResults = executeAllRules(
      rules,
      currentState,
      event.id,
      event.timestamp
    );

    // 执行验证
    currentState = validateForm(currentState);

    // 获取当前错误状态
    const currentErrors = getErrorsSnapshot(currentState);

    // 检查是否有错误变化
    const errorChange = compareErrorSnapshots(errorsBeforeEvent, currentErrors);

    // 创建时间轴事件
    const timelineEvent: TimelineEvent = {
      event,
      ruleResults,
      formState: JSON.parse(JSON.stringify(currentState)) as FormState,
      errorChange,
      previousErrors: errorsBeforeEvent,
      currentErrors,
    };

    timelineEvents.push(timelineEvent);
    previousErrors = currentErrors;
  }

  return {
    finalState: currentState,
    timelineEvents,
  };
}

// 完整重建所有时间轴事件
export function reconstructFullTimeline(
  events: FormEvent[],
  rules: FormRule[],
  initialState: FormState
): TimelineEvent[] {
  const { timelineEvents } = reconstructStateUpToEvent(
    events,
    rules,
    initialState,
    events.length - 1
  );
  return timelineEvents;
}

// 增量更新状态（用于性能优化，从当前位置前进/后退）
export function incrementState(
  currentState: FormState,
  nextEvent: FormEvent,
  rules: FormRule[]
): {
  newState: FormState;
  timelineEvent: TimelineEvent;
} {
  const stateBeforeEvent = JSON.parse(JSON.stringify(currentState)) as FormState;
  const errorsBeforeEvent = getErrorsSnapshot(stateBeforeEvent);

  // 应用事件
  let newState = applyEventToState(nextEvent, stateBeforeEvent);

  // 执行规则
  const ruleResults = executeAllRules(
    rules,
    newState,
    nextEvent.id,
    nextEvent.timestamp
  );

  // 执行验证
  newState = validateForm(newState);

  // 获取当前错误状态
  const currentErrors = getErrorsSnapshot(newState);

  // 检查是否有错误变化
  const errorChange = compareErrorSnapshots(errorsBeforeEvent, currentErrors);

  // 创建时间轴事件
  const timelineEvent: TimelineEvent = {
    event: nextEvent,
    ruleResults,
    formState: JSON.parse(JSON.stringify(newState)) as FormState,
    errorChange,
    previousErrors: errorsBeforeEvent,
    currentErrors,
  };

  return {
    newState,
    timelineEvent,
  };
}
