import { defineStore } from 'pinia';
import { ref, computed, watch, onMounted } from 'vue';
import type {
  FormField,
  FormRule,
  FormEvent,
  FormState,
  TimelineEvent,
  UIFilters,
  PersistentState,
  DebugReport,
} from '@/types';
import { generateMockData } from '@/utils/mockGenerator';
import { createInitialFormState, reconstructFullTimeline, reconstructStateUpToEvent } from '@/utils/stateReconstructor';
import dayjs from 'dayjs';

const STORAGE_KEY = 'form-rule-debugger-state';

export const useFormStore = defineStore('form', () => {
  // 表单定义数据
  const formFields = ref<FormField[]>([]);
  const rules = ref<FormRule[]>([]);
  const events = ref<FormEvent[]>([]);

  // 预计算的时间轴事件
  const timelineEvents = ref<TimelineEvent[]>([]);

  // 当前状态
  const currentFormState = ref<FormState | null>(null);
  const currentEventIndex = ref(-1);

  // 播放控制
  const isPlaying = ref(false);
  const playbackSpeed = ref(1); // 1x speed
  const playbackInterval = ref<ReturnType<typeof setInterval> | null>(null);

  // UI 筛选
  const filters = ref<UIFilters>({
    showOnlyErrorChanges: false,
    ruleTypes: ['display', 'validation', 'calculation'],
    fieldIds: [],
  });

  // 最后变化的字段（用于高亮）
  const lastChangedFields = ref<Set<string>>(new Set());

  // 初始化数据
  function initializeData() {
    const mockData = generateMockData();
    formFields.value = mockData.formFields;
    rules.value = mockData.rules;
    events.value = mockData.events;

    // 预计算完整的时间轴
    const initialState = createInitialFormState(formFields.value);
    timelineEvents.value = reconstructFullTimeline(
      events.value,
      rules.value,
      initialState
    );

    // 设置初始状态
    currentFormState.value = initialState;
    currentEventIndex.value = -1;
  }

  // 从 localStorage 恢复状态
  function loadPersistentState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const state: PersistentState = JSON.parse(saved);
        currentEventIndex.value = Math.min(
          Math.max(-1, state.currentEventIndex),
          events.value.length - 1
        );
        filters.value = state.filters;
        playbackSpeed.value = state.playbackSpeed || 1;
      }
    } catch (e) {
      console.error('Failed to load persistent state:', e);
    }
  }

  // 保存状态到 localStorage
  function savePersistentState() {
    try {
      const state: PersistentState = {
        currentEventIndex: currentEventIndex.value,
        filters: filters.value,
        playbackSpeed: playbackSpeed.value,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save persistent state:', e);
    }
  }

  // 跳转到指定事件索引
  function goToEventIndex(index: number) {
    if (index < -1 || index >= events.value.length) {
      return;
    }

    stopPlayback();

    if (index === -1) {
      currentEventIndex.value = -1;
      currentFormState.value = createInitialFormState(formFields.value);
      lastChangedFields.value = new Set();
    } else {
      const { finalState } = reconstructStateUpToEvent(
        events.value,
        rules.value,
        createInitialFormState(formFields.value),
        index
      );

      // 计算变化的字段
      const previousState = currentEventIndex.value >= 0 && currentEventIndex.value < timelineEvents.value.length
        ? timelineEvents.value[currentEventIndex.value].formState
        : null;

      if (previousState) {
        const changedFields = new Set<string>();
        for (const fieldId in finalState.fields) {
          const prevField = previousState.fields[fieldId];
          const currField = finalState.fields[fieldId];
          
          if (JSON.stringify(prevField) !== JSON.stringify(currField)) {
            changedFields.add(fieldId);
          }
        }
        lastChangedFields.value = changedFields;
      } else {
        lastChangedFields.value = new Set(Object.keys(finalState.fields));
      }

      currentEventIndex.value = index;
      currentFormState.value = finalState;
    }

    savePersistentState();
  }

  // 单步前进
  function stepForward() {
    if (currentEventIndex.value < events.value.length - 1) {
      goToEventIndex(currentEventIndex.value + 1);
    }
  }

  // 单步后退
  function stepBackward() {
    if (currentEventIndex.value > -1) {
      goToEventIndex(currentEventIndex.value - 1);
    }
  }

  // 开始播放
  function startPlayback() {
    if (isPlaying.value) return;

    isPlaying.value = true;

    if (currentEventIndex.value >= events.value.length - 1) {
      goToEventIndex(-1);
    }

    const delay = 1000 / playbackSpeed.value;
    playbackInterval.value = setInterval(() => {
      if (currentEventIndex.value < events.value.length - 1) {
        goToEventIndex(currentEventIndex.value + 1);
      } else {
        stopPlayback();
      }
    }, delay);
  }

  // 暂停播放
  function stopPlayback() {
    isPlaying.value = false;
    if (playbackInterval.value) {
      clearInterval(playbackInterval.value);
      playbackInterval.value = null;
    }
  }

  // 切换播放状态
  function togglePlayback() {
    if (isPlaying.value) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  // 设置播放速度
  function setPlaybackSpeed(speed: number) {
    playbackSpeed.value = speed;
    savePersistentState();

    // 如果正在播放，重新启动以应用新速度
    if (isPlaying.value) {
      stopPlayback();
      startPlayback();
    }
  }

  // 切换错误变化筛选
  function toggleErrorChangeFilter() {
    filters.value.showOnlyErrorChanges = !filters.value.showOnlyErrorChanges;
    savePersistentState();
  }

  // 导出调试报告
  function exportDebugReport(): DebugReport {
    const errorChangeEvents = timelineEvents.value.filter(e => e.errorChange).length;
    const rulesTriggered = timelineEvents.value.reduce(
      (count, event) => count + event.ruleResults.length, 0
    );
    const playbackDuration = events.value.length > 0
      ? (events.value[events.value.length - 1].timestamp - events.value[0].timestamp) / 1000
      : 0;

    return {
      timestamp: dayjs().valueOf(),
      formDefinition: formFields.value,
      rules: rules.value,
      events: events.value,
      timelineEvents: timelineEvents.value,
      metadata: {
        totalEvents: events.value.length,
        errorChangeEvents,
        rulesTriggered,
        playbackDuration,
      },
    };
  }

  // 下载调试报告
  function downloadDebugReport() {
    const report = exportDebugReport();
    const jsonString = JSON.stringify(report, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `form-debug-report-${dayjs().format('YYYYMMDD-HHmmss')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // 计算属性
  const currentTimelineEvent = computed(() => {
    if (currentEventIndex.value < 0 || currentEventIndex.value >= timelineEvents.value.length) {
      return null;
    }
    return timelineEvents.value[currentEventIndex.value];
  });

  const currentRuleResults = computed(() => {
    if (!currentTimelineEvent.value) return [];
    return currentTimelineEvent.value.ruleResults.filter(
      (result) => result.overallResult === true
    );
  });

  const filteredTimelineEvents = computed(() => {
    if (!filters.value.showOnlyErrorChanges) {
      return timelineEvents.value;
    }
    return timelineEvents.value.filter((event) => event.errorChange);
  });

  const visibleFields = computed(() => {
    if (!currentFormState.value) return [];
    return Object.values(currentFormState.value.fields).filter(
      (field) => field.visible
    );
  });

  const overallProgress = computed(() => {
    if (events.value.length === 0) return 0;
    return ((currentEventIndex.value + 1) / events.value.length) * 100;
  });

  const hasErrors = computed(() => {
    return currentFormState.value && !currentFormState.value.overallValid;
  });

  // 初始化
  onMounted(() => {
    initializeData();
    loadPersistentState();
    
    // 如果有保存的索引，跳转到那里
    if (currentEventIndex.value !== -1) {
      goToEventIndex(currentEventIndex.value);
    }
  });

  // 监听筛选变化并保存
  watch(
    () => filters.value,
    () => {
      savePersistentState();
    },
    { deep: true }
  );

  return {
    // 状态
    formFields,
    rules,
    events,
    timelineEvents,
    currentFormState,
    currentEventIndex,
    isPlaying,
    playbackSpeed,
    filters,
    lastChangedFields,
    
    // 计算属性
    currentTimelineEvent,
    currentRuleResults,
    filteredTimelineEvents,
    visibleFields,
    overallProgress,
    hasErrors,
    
    // 方法
    initializeData,
    goToEventIndex,
    stepForward,
    stepBackward,
    startPlayback,
    stopPlayback,
    togglePlayback,
    setPlaybackSpeed,
    toggleErrorChangeFilter,
    exportDebugReport,
    downloadDebugReport,
  };
});
