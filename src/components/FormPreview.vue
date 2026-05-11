<template>
  <div class="form-preview-container">
    <template v-if="store.currentFormState">
      <div 
        v-for="field in visibleFieldsWithState" 
        :key="field.id"
        class="form-field"
        :class="{ 
          changed: isFieldChanged(field.id),
          error: field.errors.length > 0
        }"
      >
        <label class="form-field-label" :class="{ required: field.required }">
          {{ field.label }}
        </label>
        
        <div v-if="field.disabled" class="form-field-disabled">
          <span class="form-field-value" :class="{ empty: isEmptyValue(field.value) }">
            {{ formatValue(field.value) }}
          </span>
        </div>
        
        <div v-else>
          <!-- Text input -->
          <input
            v-if="field.type === 'text'"
            type="text"
            class="form-field-input"
            :class="{ error: field.errors.length > 0 }"
            :value="formatValue(field.value)"
            disabled
          />
          
          <!-- Number input -->
          <input
            v-else-if="field.type === 'number'"
            type="text"
            class="form-field-input"
            :class="{ error: field.errors.length > 0 }"
            :value="formatValue(field.value)"
            disabled
          />
          
          <!-- Select -->
          <select
            v-else-if="field.type === 'select'"
            class="form-field-input"
            :class="{ error: field.errors.length > 0 }"
            :value="field.value"
            disabled
          >
            <option value="">-- 请选择 --</option>
            <option 
              v-for="option in field.options" 
              :key="option.value" 
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
          
          <!-- Checkbox -->
          <div v-else-if="field.type === 'checkbox'" class="checkbox-group">
            <label 
              v-for="option in field.options" 
              :key="option.value"
              class="checkbox-item"
            >
              <input
                type="checkbox"
                :checked="isCheckboxChecked(field.value, option.value)"
                disabled
              />
              <span>{{ option.label }}</span>
            </label>
          </div>
          
          <!-- Radio -->
          <div v-else-if="field.type === 'radio'" class="radio-group">
            <label 
              v-for="option in field.options" 
              :key="option.value"
              class="radio-item"
            >
              <input
                type="radio"
                :checked="field.value === option.value"
                disabled
              />
              <span>{{ option.label }}</span>
            </label>
          </div>
          
          <!-- Date -->
          <input
            v-else-if="field.type === 'date'"
            type="date"
            class="form-field-input"
            :class="{ error: field.errors.length > 0 }"
            :value="field.value"
            disabled
          />
          
          <!-- Textarea -->
          <textarea
            v-else-if="field.type === 'textarea'"
            class="form-field-input"
            :class="{ error: field.errors.length > 0 }"
            :value="formatValue(field.value)"
            rows="3"
            disabled
          ></textarea>
        </div>
        
        <!-- Errors -->
        <div v-if="field.errors.length > 0" class="form-field-errors">
          <div v-for="(error, index) in field.errors" :key="index" class="form-field-error">
            ✗ {{ formatErrorMessage(error) }}
          </div>
        </div>
      </div>
      
      <!-- 整体表单状态 -->
      <div class="form-status" :class="{ invalid: store.hasErrors }">
        <span v-if="store.hasErrors" class="status-invalid">
          ⚠ 表单存在 {{ countTotalErrors }} 个错误
        </span>
        <span v-else class="status-valid">
          ✓ 表单验证通过
        </span>
      </div>
    </template>
    
    <div v-else class="form-preview-loading">
      <p>加载中...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormStore } from '@/stores/formStore';
import type { FieldState } from '@/types';

const store = useFormStore();

// 获取可见字段并附加当前状态
const visibleFieldsWithState = computed<FieldState[]>(() => {
  if (!store.currentFormState) return [];
  return store.visibleFields;
});

// 检查值是否为空
function isEmptyValue(value: any): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

// 格式化值显示
function formatValue(value: any): string {
  if (isEmptyValue(value)) {
    return '(未填写)';
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  return String(value);
}

// 检查 checkbox 是否选中
function isCheckboxChecked(value: any, optionValue: string): boolean {
  if (!Array.isArray(value)) return false;
  return value.includes(optionValue);
}

// 检查字段是否刚变化
function isFieldChanged(fieldId: string): boolean {
  return store.lastChangedFields.has(fieldId);
}

// 格式化错误消息（去掉 [规则] 前缀）
function formatErrorMessage(error: string): string {
  if (error.startsWith('[规则] ')) {
    return error.slice(5);
  }
  return error;
}

// 计算总错误数
const countTotalErrors = computed(() => {
  if (!store.currentFormState) return 0;
  let count = 0;
  for (const fieldId in store.currentFormState.fields) {
    count += store.currentFormState.fields[fieldId].errors.length;
  }
  return count;
});
</script>

<style scoped>
.form-preview-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.form-preview-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #999;
}

.form-field-disabled {
  opacity: 0.6;
}

.checkbox-group,
.radio-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.checkbox-item,
.radio-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  cursor: default;
}

.checkbox-item input,
.radio-item input {
  cursor: default;
}

.form-status {
  padding: 12px 16px;
  margin-top: 8px;
  border-top: 1px solid #f0f0f0;
  font-size: 13px;
  font-weight: 500;
}

.form-status.invalid {
  background-color: #fff5f5;
}

.status-invalid {
  color: #e53e3e;
}

.status-valid {
  color: #52c41a;
}
</style>
