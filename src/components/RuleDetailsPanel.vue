<template>
  <div class="rule-details-container">
    <!-- 空状态 -->
    <div v-if="!hasRuleResults" class="rule-details-empty">
      <div class="rule-details-empty-icon">📋</div>
      <p>选择一个事件查看规则执行详情</p>
    </div>
    
    <!-- 规则列表 -->
    <template v-else>
      <div 
        v-for="result in store.currentRuleResults" 
        :key="result.ruleId"
        class="rule-card"
        :class="`rule-card-${result.ruleType}`"
      >
        <!-- 规则头部 -->
        <div class="rule-header">
          <div class="rule-header-left">
            <span class="rule-type-icon" :class="result.ruleType">
              {{ getRuleTypeIcon(result.ruleType) }}
            </span>
            <span class="rule-name">{{ result.ruleName }}</span>
          </div>
          <span class="rule-type-badge" :class="result.ruleType">
            {{ formatRuleType(result.ruleType) }}
          </span>
        </div>
        
        <!-- 规则状态 -->
        <div class="rule-status" :class="result.overallResult ? 'passed' : 'failed'">
          <span class="rule-status-icon">
            {{ result.overallResult ? '✓' : '✗' }}
          </span>
          <span>{{ result.overallResult ? '条件满足' : '条件不满足' }}</span>
        </div>
        
        <!-- 条件部分 -->
        <div class="rule-section">
          <div class="rule-section-title">
            <span class="section-icon">🎯</span>
            输入值 & 条件判断
          </div>
          
          <div
            v-for="(condition, index) in result.conditions"
            :key="condition.conditionId"
          >
            <!-- 逻辑连接符 (AND/OR) -->
            <div v-if="index > 0" class="condition-logic">
              {{ getConditionLogic(result.ruleId) }}
            </div>
            
            <!-- 条件项 -->
            <div 
              class="condition-item"
              :class="condition.passed ? 'passed' : 'failed'"
            >
              <span class="condition-status">
                {{ condition.passed ? '✓' : '✗' }}
              </span>
              <div class="condition-content">
                <!-- 输入值 -->
                <div class="condition-input">
                  <span class="input-label">输入值:</span>
                  <span class="input-value">{{ getFieldLabel(condition.fieldId) }} = <strong>{{ formatValue(condition.fieldValue) }}</strong></span>
                </div>
                
                <!-- 判断条件 -->
                <div class="condition-judge">
                  <span class="judge-label">判断:</span>
                  <span class="judge-text">
                    {{ formatConditionText(condition) }}
                  </span>
                </div>
                
                <!-- 预期值（如果需要显示） -->
                <div v-if="shouldShowExpectedValue(condition)" class="condition-expected">
                  <span class="expected-label">预期:</span>
                  <span class="expected-value">{{ formatExpectedValue(condition) }}</span>
                </div>
                
                <!-- 预定义模式说明 -->
                <div v-if="isPredefinedPattern(condition.operator, condition.expectedValue)" class="condition-pattern">
                  <span class="pattern-label">模式:</span>
                  <span class="pattern-desc">{{ getPatternDescription(condition.expectedValue) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 动作部分 -->
        <div class="rule-section">
          <div class="rule-section-title">
            <span class="section-icon">⚡</span>
            输出动作 & 执行结果
          </div>
          
          <div 
            v-for="actionResult in result.actions" 
            :key="actionResult.action.targetFieldId"
            class="action-item"
            :class="{
              executed: result.overallResult && actionResult.executed,
              'not-executed': !result.overallResult || !actionResult.executed
            }"
          >
            <div class="action-header">
              <span class="action-icon">
                {{ getActionIcon(actionResult.action.type, actionResult.executed, result.overallResult) }}
              </span>
              <div class="action-info">
                <div class="action-text">
                  {{ formatActionText(actionResult.action) }}
                </div>
                
                <!-- 计算表达式显示 -->
                <div v-if="actionResult.action.type === 'calculate_value' && actionResult.action.calculation" class="action-calculation">
                  <span class="calc-label">表达式:</span>
                  <span class="calc-expression">{{ formatCalculationExpression(actionResult.action.calculation) }}</span>
                </div>
              </div>
            </div>
            
            <!-- 变化详情 -->
            <div 
              v-if="actionResult.executed && actionResult.previousValue !== undefined"
              class="action-change"
            >
              <div class="change-from">
                <span class="change-label">之前:</span>
                <span class="change-value">{{ formatValue(actionResult.previousValue) }}</span>
              </div>
              <div class="change-arrow">→</div>
              <div class="change-to">
                <span class="change-label">之后:</span>
                <span class="change-value new">{{ formatValue(actionResult.newValue) }}</span>
              </div>
            </div>
            
            <!-- 错误消息显示 -->
            <div 
              v-if="actionResult.action.type === 'add_error' && actionResult.action.errorMessage"
              class="action-error"
            >
              <span class="error-icon">⚠</span>
              <span class="error-message">{{ actionResult.action.errorMessage }}</span>
            </div>
            
            <!-- 未执行提示 -->
            <div 
              v-if="!result.overallResult"
              class="action-reason"
            >
              <span class="reason-icon">⏸</span>
              <span>条件不满足，动作未执行</span>
            </div>
            <div 
              v-else-if="!actionResult.executed"
              class="action-reason"
            >
              <span class="reason-icon">⏹</span>
              <span>状态无变化，动作跳过</span>
            </div>
          </div>
          
          <!-- 无动作提示 -->
          <div v-if="result.actions.length === 0" class="action-item not-executed">
            <div class="action-text">无动作定义</div>
          </div>
        </div>
      </div>
      
      <!-- 无规则触发提示 -->
      <div v-if="store.currentRuleResults.length === 0" class="rule-details-empty">
        <div class="rule-details-empty-icon">🔍</div>
        <p>该事件未触发任何规则</p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormStore } from '@/stores/formStore';
import type { RuleAction, RuleType, CalculationExpression } from '@/types';

const store = useFormStore();

// 是否有规则结果
const hasRuleResults = computed(() => {
  return store.currentEventIndex >= 0 && store.currentEventIndex < store.timelineEvents.length;
});

// 获取规则类型图标
function getRuleTypeIcon(type: RuleType): string {
  const iconMap: Record<RuleType, string> = {
    display: '👁️',
    validation: '✅',
    calculation: '🧮',
  };
  return iconMap[type] || '📋';
}

// 格式化规则类型
function formatRuleType(type: RuleType): string {
  const typeMap: Record<RuleType, string> = {
    display: '显示规则',
    validation: '校验规则',
    calculation: '计算规则',
  };
  return typeMap[type] || type;
}

// 获取字段标签
function getFieldLabel(fieldId: string): string {
  const field = store.formFields.find((f) => f.id === fieldId);
  return field ? field.label : fieldId;
}

// 获取操作符文本
function getOperatorText(operator: string): string {
  const operatorMap: Record<string, string> = {
    eq: '等于',
    ne: '不等于',
    gt: '大于',
    lt: '小于',
    gte: '大于等于',
    lte: '小于等于',
    contains: '包含',
    not_contains: '不包含',
    empty: '为空',
    not_empty: '不为空',
    // 长度检查
    length_eq: '长度等于',
    length_gt: '长度大于',
    length_lt: '长度小于',
    length_gte: '长度大于等于',
    length_lte: '长度小于等于',
    // 正则匹配
    matches: '匹配模式',
    not_matches: '不匹配模式',
    // 范围检查
    in_range: '在范围内',
    not_in_range: '不在范围内',
    // 列表包含
    in: '在列表中',
    not_in: '不在列表中',
  };
  return operatorMap[operator] || operator;
}

// 格式化条件文本
function formatConditionText(condition: any): string {
  const operatorText = getOperatorText(condition.operator);
  
  // 范围检查需要特殊处理
  if (condition.operator === 'in_range' || condition.operator === 'not_in_range') {
    return `${operatorText} [${formatValue(condition.expectedValue)}, ${formatValue(condition.expectedValue2)}]`;
  }
  
  // 列表包含需要特殊处理
  if (condition.operator === 'in' || condition.operator === 'not_in') {
    if (Array.isArray(condition.expectedValue)) {
      return `${operatorText} [${condition.expectedValue.join(', ')}]`;
    }
  }
  
  // 正则匹配需要特殊处理
  if (condition.operator === 'matches' || condition.operator === 'not_matches') {
    if (isPredefinedPattern(condition.operator, condition.expectedValue)) {
      return `${operatorText} "${condition.expectedValue}"`;
    }
    return `${operatorText} "${formatValue(condition.expectedValue)}"`;
  }
  
  // 长度检查
  if (condition.operator.startsWith('length_')) {
    return `${operatorText} ${formatValue(condition.expectedValue)}`;
  }
  
  return `${operatorText} ${formatValue(condition.expectedValue)}`;
}

// 清理错误消息（去掉 [规则] 前缀）
function cleanErrorMessage(error: string): string {
  if (typeof error === 'string' && error.startsWith('[规则] ')) {
    return error.slice(5);
  }
  return error;
}

// 格式化值
function formatValue(value: any): string {
  if (value === undefined || value === null) {
    return '空';
  }
  if (value === '') {
    return '空字符串';
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '空数组';
    }
    const cleanedValues = value.map((v) => {
      if (typeof v === 'string') {
        return cleanErrorMessage(v);
      }
      return v;
    });
    return `[${cleanedValues.join(', ')}]`;
  }
  if (typeof value === 'boolean') {
    return value ? '是' : '否';
  }
  if (typeof value === 'string') {
    return cleanErrorMessage(value);
  }
  return String(value);
}

// 格式化预期值
function formatExpectedValue(condition: any): string {
  if (condition.operator === 'in_range' || condition.operator === 'not_in_range') {
    return `${formatValue(condition.expectedValue)} ~ ${formatValue(condition.expectedValue2)}`;
  }
  if (Array.isArray(condition.expectedValue)) {
    return condition.expectedValue.join(', ');
  }
  return formatValue(condition.expectedValue);
}

// 检查是否应该显示预期值
function shouldShowExpectedValue(condition: any): boolean {
  const operators = ['in_range', 'not_in_range', 'in', 'not_in'];
  return operators.includes(condition.operator);
}

// 检查是否是预定义模式
function isPredefinedPattern(operator: string, value: any): boolean {
  if (operator !== 'matches' && operator !== 'not_matches') {
    return false;
  }
  const predefinedPatterns = ['email', 'phone', 'url', 'idcard', 'number', 'integer', 'positive', 'password'];
  return typeof value === 'string' && predefinedPatterns.includes(value);
}

// 获取预定义模式描述
function getPatternDescription(pattern: string): string {
  const patternDescriptions: Record<string, string> = {
    email: '邮箱地址格式 (如: example@domain.com)',
    phone: '手机号码格式 (11位数字，以1开头)',
    url: 'URL链接格式',
    idcard: '身份证号格式 (15或18位)',
    number: '数字格式 (整数或小数)',
    integer: '整数格式 (正或负)',
    positive: '正整数格式',
    password: '密码格式 (大小写字母+数字，至少8位)',
  };
  return patternDescriptions[pattern] || pattern;
}

// 获取条件逻辑
function getConditionLogic(ruleId: string): string {
  const rule = store.rules.find((r) => r.id === ruleId);
  if (!rule) return '且 (AND)';
  return rule.conditionLogic === 'and' ? '且 (AND)' : '或 (OR)';
}

// 获取动作图标
function getActionIcon(actionType: string, executed: boolean, conditionsPassed: boolean): string {
  if (!conditionsPassed) return '⏸';
  if (!executed) return '⏹';
  
  const iconMap: Record<string, string> = {
    show_field: '👁️',
    hide_field: '🙈',
    set_required: '✳️',
    set_optional: '⚪',
    disable_field: '🚫',
    enable_field: '✅',
    set_value: '📝',
    calculate_value: '🧮',
    add_error: '⚠️',
    clear_error: '🧹',
    clear_all_errors: '🗑️',
  };
  return iconMap[actionType] || '⚡';
}

// 格式化动作文本
function formatActionText(action: RuleAction): string {
  const targetFieldLabel = getFieldLabel(action.targetFieldId);
  
  const actionMap: Record<string, string> = {
    show_field: `显示字段`,
    hide_field: `隐藏字段`,
    set_required: `设置为必填`,
    set_optional: `设置为可选`,
    disable_field: `禁用字段`,
    enable_field: `启用字段`,
    set_value: `设置值`,
    calculate_value: `计算值`,
    add_error: `添加错误`,
    clear_error: `清除错误`,
    clear_all_errors: `清除所有错误`,
  };
  
  const baseText = actionMap[action.type] || action.type;
  return `${baseText}: ${targetFieldLabel}`;
}

// 格式化计算表达式
function formatCalculationExpression(calculation: CalculationExpression): string {
  const { type, sourceFieldIds, sourceFieldId, constantValue, separator, customExpression } = calculation;
  
  const getFieldLabelOrValue = (id: string) => {
    const field = store.formFields.find((f) => f.id === id);
    return field ? field.label : id;
  };

  const typeDescriptions: Record<string, () => string> = {
    sum: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(' + ');
    },
    difference: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(' - ');
    },
    product: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(' × ');
    },
    quotient: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(' ÷ ');
    },
    concat: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(separator ? ` "${separator}" ` : ' + ');
    },
    min: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return `min(${parts.join(', ')})`;
    },
    max: () => {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        parts.push(...sourceFieldIds.map(getFieldLabelOrValue));
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return `max(${parts.join(', ')})`;
    },
    length: () => {
      if (sourceFieldId) {
        return `length(${getFieldLabelOrValue(sourceFieldId)})`;
      }
      return 'length()';
    },
    custom: () => {
      return customExpression || '自定义表达式';
    },
  };

  if (typeDescriptions[type]) {
    return typeDescriptions[type]();
  }
  return type;
}
</script>

<style scoped>
/* 规则卡片类型样式 */
.rule-card-display {
  border-left: 4px solid #1890ff;
}

.rule-card-validation {
  border-left: 4px solid #fa8c16;
}

.rule-card-calculation {
  border-left: 4px solid #52c41a;
}

/* 规则头部 */
.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.rule-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rule-type-icon {
  font-size: 20px;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
}

.rule-type-icon.display {
  background-color: #e6f7ff;
}

.rule-type-icon.validation {
  background-color: #fff7e6;
}

.rule-type-icon.calculation {
  background-color: #f6ffed;
}

.rule-type-badge {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.rule-type-badge.display {
  background-color: #e6f7ff;
  color: #1890ff;
}

.rule-type-badge.validation {
  background-color: #fff7e6;
  color: #fa8c16;
}

.rule-type-badge.calculation {
  background-color: #f6ffed;
  color: #52c41a;
}

/* 章节标题 */
.rule-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding-bottom: 6px;
  border-bottom: 1px dashed #e0e0e0;
}

.section-icon {
  font-size: 14px;
}

/* 条件项样式 */
.condition-item {
  padding: 10px 12px;
  margin-bottom: 8px;
  border-radius: 6px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.condition-item.passed {
  background-color: #f6ffed;
  border-left: 3px solid #52c41a;
}

.condition-item.failed {
  background-color: #fff5f5;
  border-left: 3px solid #e53e3e;
}

.condition-status {
  font-size: 18px;
  font-weight: bold;
  width: 20px;
  text-align: center;
  flex-shrink: 0;
}

.condition-item.passed .condition-status {
  color: #52c41a;
}

.condition-item.failed .condition-status {
  color: #e53e3e;
}

.condition-content {
  flex: 1;
  min-width: 0;
}

.condition-input,
.condition-judge,
.condition-expected,
.condition-pattern {
  display: flex;
  align-items: baseline;
  margin-bottom: 4px;
  font-size: 13px;
}

.condition-pattern {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed rgba(0, 0, 0, 0.1);
}

.input-label,
.judge-label,
.expected-label,
.pattern-label {
  color: #999;
  font-size: 11px;
  margin-right: 6px;
  flex-shrink: 0;
}

.input-value,
.judge-text,
.expected-value,
.pattern-desc {
  color: #333;
  word-break: break-all;
}

.input-value strong {
  color: #1890ff;
  font-weight: 600;
}

/* 动作项样式 */
.action-item {
  padding: 12px;
  margin-bottom: 8px;
  border-radius: 6px;
  background-color: #fafafa;
  border-left: 3px solid #e0e0e0;
}

.action-item.executed {
  background-color: #f0f7ff;
  border-left-color: #1890ff;
}

.action-item.not-executed {
  opacity: 0.7;
  background-color: #f5f5f5;
}

.action-header {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.action-icon {
  font-size: 18px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
  flex-shrink: 0;
}

.action-info {
  flex: 1;
  min-width: 0;
}

.action-text {
  font-size: 13px;
  font-weight: 500;
  color: #333;
  margin-bottom: 4px;
}

.action-calculation {
  font-size: 12px;
  color: #666;
  font-family: monospace;
  background-color: rgba(0, 0, 0, 0.03);
  padding: 4px 8px;
  border-radius: 4px;
  display: inline-block;
}

.calc-label {
  color: #999;
  margin-right: 4px;
}

.calc-expression {
  color: #52c41a;
  font-weight: 500;
}

/* 变化详情 */
.action-change {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(0, 0, 0, 0.1);
}

.change-from,
.change-to {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-size: 13px;
}

.change-label {
  color: #999;
  font-size: 11px;
}

.change-value {
  color: #333;
  font-weight: 500;
}

.change-value.new {
  color: #1890ff;
}

.change-arrow {
  font-size: 16px;
  color: #999;
  font-weight: bold;
}

/* 错误消息 */
.action-error {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding: 8px 10px;
  background-color: #fff2f0;
  border-radius: 4px;
  border-left: 3px solid #ff4d4f;
}

.error-icon {
  font-size: 14px;
}

.error-message {
  color: #cf1322;
  font-size: 13px;
  font-weight: 500;
}

/* 未执行原因 */
.action-reason {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(0, 0, 0, 0.1);
  font-size: 12px;
  color: #999;
}

.reason-icon {
  font-size: 14px;
}

/* 空状态 */
.rule-details-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #999;
}

.rule-details-empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}
</style>
