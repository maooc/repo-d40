<template>
  <div class="playback-controls">
    <!-- 进度条 -->
    <div class="playback-progress">
      <div class="progress-label">
        <span>进度: {{ currentEventDisplay }}</span>
        <span>{{ Math.round(store.overallProgress) }}%</span>
      </div>
      <input
        type="range"
        class="progress-bar"
        min="-1"
        :max="maxEventIndex"
        :value="store.currentEventIndex"
        @input="handleProgressChange"
        @change="handleProgressChange"
      />
    </div>
    
    <!-- 播放控制按钮 -->
    <div class="playback-buttons">
      <!-- 后退到开始 -->
      <button
        class="playback-btn"
        @click="goToStart"
        :disabled="store.currentEventIndex <= -1"
      >
        ⏮
      </button>
      
      <!-- 单步后退 -->
      <button
        class="playback-btn"
        @click="store.stepBackward"
        :disabled="store.currentEventIndex <= -1"
      >
        ⏪
      </button>
      
      <!-- 播放/暂停 -->
      <button
        class="playback-btn primary"
        @click="store.togglePlayback"
      >
        {{ store.isPlaying ? '⏸' : '▶' }}
      </button>
      
      <!-- 单步前进 -->
      <button
        class="playback-btn"
        @click="store.stepForward"
        :disabled="store.currentEventIndex >= maxEventIndex"
      >
        ⏩
      </button>
      
      <!-- 前进到结束 -->
      <button
        class="playback-btn"
        @click="goToEnd"
        :disabled="store.currentEventIndex >= maxEventIndex"
      >
        ⏭
      </button>
    </div>
    
    <!-- 速度控制 -->
    <div class="speed-control">
      <span class="speed-label">播放速度:</span>
      <button
        v-for="speed in speedOptions"
        :key="speed"
        class="speed-btn"
        :class="{ active: store.playbackSpeed === speed }"
        @click="store.setPlaybackSpeed(speed)"
      >
        {{ speed }}x
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormStore } from '@/stores/formStore';

const store = useFormStore();

// 最大事件索引
const maxEventIndex = computed(() => {
  return store.events.length - 1;
});

// 当前事件显示
const currentEventDisplay = computed(() => {
  if (store.currentEventIndex === -1) {
    return '初始状态';
  }
  return `${store.currentEventIndex + 1} / ${store.events.length}`;
});

// 速度选项
const speedOptions = [0.5, 1, 2, 3];

// 处理进度条变化
function handleProgressChange(event: Event) {
  const target = event.target as HTMLInputElement;
  const index = parseInt(target.value, 10);
  store.goToEventIndex(index);
}

// 跳转到开始
function goToStart() {
  store.goToEventIndex(-1);
}

// 跳转到结束
function goToEnd() {
  store.goToEventIndex(maxEventIndex.value);
}
</script>

<style scoped>
/* 样式已经在 App.vue 中定义 */
</style>
