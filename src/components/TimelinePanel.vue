<template>
  <div class="timeline-container">
    <!-- 初始状态指示器 -->
    <div 
      class="timeline-item initial-state"
      :class="{ active: store.currentEventIndex === -1 }"
      @click="goToInitialState"
    >
      <div class="timeline-event-type">初始状态</div>
      <div class="timeline-event-field">表单尚未进行任何操作</div>
    </div>
    
    <!-- 事件列表 -->
    <div 
      v-for="(event, index) in displayEvents" 
      :key="event.event.id"
      class="timeline-item"
      :class="{ 
        active: getOriginalIndex(event) === store.currentEventIndex,
        'error-change': event.errorChange
      }"
      @click="goToEvent(event)"
    >
      <!-- 指示器 -->
      <div class="timeline-indicators">
        <span 
          v-if="getHitRuleCount(event) > 0" 
          class="timeline-event-indicator indicator-rule-triggered"
        >
          {{ getHitRuleCount(event) }} 规则命中
        </span>
        <span 
          v-if="event.errorChange" 
          class="timeline-event-indicator indicator-error-change"
        >
          错误变化
        </span>
      </div>
      
      <!-- 事件类型 -->
      <div class="timeline-event-type">
        {{ formatEventType(event.event.type) }}
      </div>
      
      <!-- 字段名称 -->
      <div class="timeline-event-field">
        {{ getFieldLabel(event.event.fieldId) }}
      </div>
      
      <!-- 值变化 -->
      <div v-if="event.event.type === 'value_change'" class="timeline-event-value">
        {{ formatValueChange(event.event.previousValue, event.event.value) }}
      </div>
      
      <!-- 时间 -->
      <div class="timeline-event-time">
        {{ formatTime(event.event.timestamp) }}
      </div>
    </div>
    
    <!-- 空状态 -->
    <div v-if="displayEvents.length === 0 && store.events.length > 0" class="timeline-empty">
      <p>当前筛选条件下没有事件</p>
    </div>
    
    <div v-if="store.events.length === 0" class="timeline-empty">
      <p>暂无事件数据</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormStore } from '@/stores/formStore';
import type { TimelineEvent } from '@/types';
import dayjs from 'dayjs';

const store = useFormStore();

// 显示的事件列表
const displayEvents = computed<TimelineEvent[]>(() => {
  if (store.filters.showOnlyErrorChanges) {
    return store.filteredTimelineEvents;
  }
  return store.timelineEvents;
});

// 跳转到初始状态
function goToInitialState() {
  store.goToEventIndex(-1);
}

// 跳转到指定事件
function goToEvent(timelineEvent: TimelineEvent) {
  const originalIndex = store.timelineEvents.findIndex(
    (e) => e.event.id === timelineEvent.event.id
  );
  if (originalIndex !== -1) {
    store.goToEventIndex(originalIndex);
  }
}

// 获取原始索引（用于筛选后的时间轴）
function getOriginalIndex(timelineEvent: TimelineEvent): number {
  return store.timelineEvents.findIndex(
    (e) => e.event.id === timelineEvent.event.id
  );
}

// 获取字段标签
function getFieldLabel(fieldId: string): string {
  const field = store.formFields.find((f) => f.id === fieldId);
  return field ? field.label : fieldId;
}

// 格式化事件类型
function formatEventType(type: string): string {
  const typeMap: Record<string, string> = {
    'value_change': '值变更',
    'focus': '获得焦点',
    'blur': '失去焦点',
    'field_visible_change': '可见性变更',
    'field_required_change': '必填性变更',
  };
  return typeMap[type] || type;
}

// 格式化值变化
function formatValueChange(previousValue: any, newValue: any): string {
  const formatValue = (v: any) => {
    if (v === undefined || v === null) return '(空)';
    if (Array.isArray(v)) return v.length > 0 ? v.join(', ') : '(空)';
    return String(v);
  };
  
  const prevStr = formatValue(previousValue);
  const newStr = formatValue(newValue);
  
  return `${prevStr} → ${newStr}`;
}

// 格式化时间
function formatTime(timestamp: number): string {
  return dayjs(timestamp).format('HH:mm:ss.SSS');
}

// 计算真实命中的规则数量（条件满足的规则）
function getHitRuleCount(timelineEvent: TimelineEvent): number {
  return timelineEvent.ruleResults.filter(
    (result) => result.overallResult === true
  ).length;
}
</script>

<style scoped>
.timeline-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.timeline-item.initial-state {
  opacity: 0.7;
}

.timeline-item.initial-state.active {
  opacity: 1;
}

.timeline-indicators {
  margin-bottom: 4px;
}

.timeline-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #999;
  font-size: 14px;
}
</style>
