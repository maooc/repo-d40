<template>
  <div class="app-container">
    <!-- 顶部工具栏 -->
    <header class="header">
      <h1 class="title">表单规则引擎调试回放器</h1>
      <div class="header-actions">
        <button 
          class="btn btn-secondary" 
          @click="store.toggleErrorChangeFilter"
        >
          {{ store.filters.showOnlyErrorChanges ? '显示全部事件' : '仅显示错误变化事件' }}
        </button>
        <button 
          class="btn btn-primary" 
          @click="store.downloadDebugReport"
        >
          导出调试报告
        </button>
      </div>
    </header>

    <!-- 主内容区域 -->
    <main class="main-content">
      <!-- 左侧：表单预览 -->
      <aside class="panel form-preview-panel">
        <h2 class="panel-title">表单预览</h2>
        <FormPreview />
      </aside>

      <!-- 中间：时间轴 -->
      <section class="panel timeline-panel">
        <h2 class="panel-title">事件时间轴</h2>
        <TimelinePanel />
        <PlaybackControls />
      </section>

      <!-- 右侧：规则执行详情 -->
      <aside class="panel rule-details-panel">
        <h2 class="panel-title">规则执行详情</h2>
        <RuleDetailsPanel />
      </aside>
    </main>
  </div>
</template>

<script setup lang="ts">
import { useFormStore } from './stores/formStore';
import FormPreview from './components/FormPreview.vue';
import TimelinePanel from './components/TimelinePanel.vue';
import RuleDetailsPanel from './components/RuleDetailsPanel.vue';
import PlaybackControls from './components/PlaybackControls.vue';

const store = useFormStore();
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #f5f7fa;
  color: #333;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.title {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a2e;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
}

.btn-primary {
  background-color: #4a6cf7;
  color: white;
}

.btn-primary:hover {
  background-color: #3a5ce7;
}

.btn-secondary {
  background-color: #f0f2f5;
  color: #333;
  border: 1px solid #d0d5dd;
}

.btn-secondary:hover {
  background-color: #e4e7eb;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
  padding: 16px;
  gap: 16px;
}

.panel {
  background-color: white;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.form-preview-panel {
  width: 25%;
  min-width: 280px;
}

.timeline-panel {
  width: 35%;
  min-width: 300px;
}

.rule-details-panel {
  width: 40%;
  min-width: 350px;
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  color: #1a1a2e;
}

/* 表单字段样式 */
.form-field {
  padding: 12px 16px;
  border-bottom: 1px solid #f5f5f5;
  transition: all 0.3s ease;
}

.form-field:last-child {
  border-bottom: none;
}

.form-field.changed {
  background-color: #f0f9ff;
  animation: highlight-pulse 0.8s ease-in-out;
}

@keyframes highlight-pulse {
  0% {
    background-color: #e0f2fe;
  }
  50% {
    background-color: #bae6fd;
  }
  100% {
    background-color: #f0f9ff;
  }
}

.form-field.error {
  background-color: #fef2f2;
}

.form-field-label {
  display: block;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 6px;
  color: #333;
}

.form-field-label.required::after {
  content: '*';
  color: #e53e3e;
  margin-left: 2px;
}

.form-field-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  font-size: 14px;
  background-color: #fafafa;
  color: #333;
}

.form-field-input:disabled {
  background-color: #f5f5f5;
  color: #999;
}

.form-field-input.error {
  border-color: #e53e3e;
}

.form-field-value {
  display: block;
  padding: 8px 0;
  font-size: 14px;
  color: #666;
  word-break: break-all;
}

.form-field-value.empty {
  color: #aaa;
  font-style: italic;
}

.form-field-errors {
  margin-top: 6px;
}

.form-field-error {
  font-size: 12px;
  color: #e53e3e;
}

/* 时间轴样式 */
.timeline-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.timeline-item {
  position: relative;
  padding: 12px 16px 12px 40px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-left: 2px solid #e0e0e0;
  margin-left: 16px;
}

.timeline-item::before {
  content: '';
  position: absolute;
  left: -6px;
  top: 16px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background-color: #d0d5dd;
  border: 2px solid white;
}

.timeline-item.active {
  background-color: #f0f7ff;
  border-left-color: #4a6cf7;
}

.timeline-item.active::before {
  background-color: #4a6cf7;
}

.timeline-item.error-change {
  border-left-color: #e53e3e;
}

.timeline-item.error-change::before {
  background-color: #e53e3e;
}

.timeline-item.active.error-change {
  background-color: #fff5f5;
}

.timeline-item:hover {
  background-color: #f9fafb;
}

.timeline-item.active:hover {
  background-color: #f0f7ff;
}

.timeline-event-type {
  font-size: 12px;
  font-weight: 500;
  color: #4a6cf7;
  margin-bottom: 4px;
}

.timeline-event-field {
  font-size: 13px;
  color: #333;
  margin-bottom: 2px;
}

.timeline-event-value {
  font-size: 12px;
  color: #666;
  word-break: break-all;
}

.timeline-event-time {
  font-size: 11px;
  color: #999;
  margin-top: 4px;
}

.timeline-event-indicator {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
  margin-right: 8px;
}

.indicator-rule-triggered {
  background-color: #dbf1ff;
  color: #0066cc;
}

.indicator-error-change {
  background-color: #ffe0e0;
  color: #cc0000;
}

/* 播放控制样式 */
.playback-controls {
  padding: 16px;
  border-top: 1px solid #f0f0f0;
  background-color: #fafafa;
}

.playback-progress {
  margin-bottom: 12px;
}

.progress-label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}

.progress-bar {
  width: 100%;
  height: 8px;
  -webkit-appearance: none;
  appearance: none;
  background-color: #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
}

.progress-bar::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  background-color: #4a6cf7;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(74, 108, 247, 0.3);
}

.progress-bar::-moz-range-thumb {
  width: 18px;
  height: 18px;
  background-color: #4a6cf7;
  border-radius: 50%;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 4px rgba(74, 108, 247, 0.3);
}

.playback-buttons {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
}

.playback-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background-color: #f0f2f5;
  color: #333;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  font-size: 16px;
}

.playback-btn:hover {
  background-color: #e4e7eb;
}

.playback-btn.primary {
  width: 48px;
  height: 48px;
  background-color: #4a6cf7;
  color: white;
  font-size: 18px;
}

.playback-btn.primary:hover {
  background-color: #3a5ce7;
}

.playback-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.speed-control {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.speed-label {
  font-size: 12px;
  color: #666;
}

.speed-btn {
  padding: 4px 8px;
  border: 1px solid #d0d5dd;
  background-color: white;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.speed-btn.active {
  background-color: #4a6cf7;
  color: white;
  border-color: #4a6cf7;
}

.speed-btn:hover:not(.active) {
  background-color: #f0f2f5;
}

/* 规则详情样式 */
.rule-details-container {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.rule-details-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #999;
  font-size: 14px;
}

.rule-details-empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.rule-card {
  background-color: #fafafa;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid #e0e0e0;
}

.rule-card:last-child {
  margin-bottom: 0;
}

.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.rule-name {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a2e;
}

.rule-type {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}

.rule-type.display {
  background-color: #e6f7ff;
  color: #1890ff;
}

.rule-type.validation {
  background-color: #fff7e6;
  color: #fa8c16;
}

.rule-type.calculation {
  background-color: #f6ffed;
  color: #52c41a;
}

.rule-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  margin-bottom: 12px;
}

.rule-status.passed {
  color: #52c41a;
}

.rule-status.failed {
  color: #e53e3e;
}

.rule-status-icon {
  font-size: 16px;
}

.rule-section {
  margin-bottom: 12px;
}

.rule-section-title {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.condition-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  background-color: white;
  border-radius: 4px;
  margin-bottom: 8px;
  border-left: 3px solid #e0e0e0;
}

.condition-item.passed {
  border-left-color: #52c41a;
  background-color: #f6ffed;
}

.condition-item.failed {
  border-left-color: #e53e3e;
  background-color: #fff5f5;
}

.condition-status {
  font-size: 16px;
  margin-right: 8px;
}

.condition-content {
  flex: 1;
}

.condition-text {
  font-size: 13px;
  color: #333;
  margin-bottom: 2px;
}

.condition-value {
  font-size: 12px;
  color: #666;
}

.action-item {
  padding: 8px 12px;
  background-color: white;
  border-radius: 4px;
  margin-bottom: 8px;
}

.action-item.executed {
  border-left: 3px solid #1890ff;
  background-color: #e6f7ff;
}

.action-item.not-executed {
  opacity: 0.6;
}

.action-text {
  font-size: 13px;
  color: #333;
  margin-bottom: 2px;
}

.action-change {
  font-size: 12px;
  color: #666;
}

.action-change span {
  font-family: monospace;
  background-color: #f0f0f0;
  padding: 1px 4px;
  border-radius: 3px;
}

.condition-logic {
  text-align: center;
  font-size: 12px;
  color: #999;
  margin: 4px 0;
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}

/* 响应式布局 */
@media (max-width: 1199px) {
  .main-content {
    gap: 12px;
    padding: 12px;
  }
  
  .form-preview-panel {
    width: 26%;
    min-width: 240px;
  }
  
  .timeline-panel {
    width: 37%;
    min-width: 280px;
  }
  
  .rule-details-panel {
    width: 37%;
    min-width: 300px;
  }
}

@media (max-width: 991px) {
  .main-content {
    gap: 10px;
    padding: 10px;
  }
  
  .form-preview-panel {
    width: 32%;
    min-width: 200px;
  }
  
  .timeline-panel {
    width: 34%;
    min-width: 240px;
  }
  
  .rule-details-panel {
    width: 34%;
    min-width: 260px;
  }
  
  .header {
    padding: 12px 16px;
  }
  
  .title {
    font-size: 18px;
  }
}

@media (max-width: 767px) {
  .app-container {
    height: auto;
    min-height: 100vh;
    overflow: visible;
  }
  
  .main-content {
    flex-direction: column;
    height: auto;
    overflow: visible;
    padding: 8px;
    gap: 8px;
  }
  
  .form-preview-panel {
    width: 100%;
    min-width: auto;
    min-height: 300px;
  }
  
  .timeline-panel {
    width: 100%;
    min-width: auto;
    min-height: 350px;
  }
  
  .rule-details-panel {
    width: 100%;
    min-width: auto;
    min-height: 300px;
  }
  
  .header {
    padding: 10px 12px;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .title {
    font-size: 16px;
  }
  
  .btn {
    padding: 6px 12px;
    font-size: 13px;
  }
}

@media (max-width: 479px) {
  .header {
    padding: 8px 10px;
  }
  
  .title {
    font-size: 14px;
  }
  
  .header-actions {
    gap: 8px;
  }
  
  .btn {
    padding: 5px 10px;
    font-size: 12px;
  }
  
  .main-content {
    padding: 6px;
    gap: 6px;
  }
  
  .panel-title {
    padding: 10px 12px;
    font-size: 13px;
  }
  
  .playback-controls {
    padding: 12px;
  }
  
  .playback-btn {
    width: 36px;
    height: 36px;
    font-size: 14px;
  }
  
  .playback-btn.primary {
    width: 44px;
    height: 44px;
    font-size: 16px;
  }
  
  .timeline-item {
    padding: 10px 12px 10px 36px;
    margin-left: 12px;
  }
  
  .timeline-item::before {
    width: 8px;
    height: 8px;
    left: -5px;
    top: 14px;
  }
}
</style>
