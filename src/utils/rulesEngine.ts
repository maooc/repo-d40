import type {
  FormState,
  FormRule,
  RuleCondition,
  RuleAction,
  ConditionEvaluationResult,
  RuleExecutionResult,
  CalculationExpression,
} from '@/types';

// 检查值是否为空
function isEmptyValue(value: any): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}

// 转换为数字（支持字符串形式的数值）
function toNumeric(value: any): number | null {
  if (typeof value === 'number') {
    return isNaN(value) ? null : value;
  }
  if (typeof value === 'string') {
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
  }
  return null;
}

// 获取值的长度
function getValueLength(value: any): number {
  if (isEmptyValue(value)) {
    return 0;
  }
  if (Array.isArray(value)) {
    return value.length;
  }
  if (typeof value === 'string') {
    return value.length;
  }
  return String(value).length;
}

// 正则表达式模式
const REGEX_PATTERNS: Record<string, RegExp> = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^1[3-9]\d{9}$/,
  url: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/,
  idcard: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/,
  number: /^\d+(\.\d+)?$/,
  integer: /^-?\d+$/,
  positive: /^[1-9]\d*$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/,
};

// 评估单个规则条件
export function evaluateCondition(
  condition: RuleCondition,
  formState: FormState
): ConditionEvaluationResult {
  const field = formState.fields[condition.fieldId];
  
  if (!field) {
    return {
      conditionId: condition.id,
      fieldId: condition.fieldId,
      fieldValue: undefined,
      operator: condition.operator,
      expectedValue: condition.value,
      passed: false,
    };
  }

  const fieldValue = field.value;
  let passed = false;

  switch (condition.operator) {
    // 基础比较
    case 'eq':
      passed = fieldValue === condition.value;
      break;
    case 'ne':
      passed = fieldValue !== condition.value;
      break;
    
    // 数值比较（支持字符串形式的数值）
    case 'gt': {
      const numValue = toNumeric(fieldValue);
      const expectedNum = toNumeric(condition.value);
      passed = numValue !== null && expectedNum !== null && numValue > expectedNum;
      break;
    }
    case 'lt': {
      const numValue = toNumeric(fieldValue);
      const expectedNum = toNumeric(condition.value);
      passed = numValue !== null && expectedNum !== null && numValue < expectedNum;
      break;
    }
    case 'gte': {
      const numValue = toNumeric(fieldValue);
      const expectedNum = toNumeric(condition.value);
      passed = numValue !== null && expectedNum !== null && numValue >= expectedNum;
      break;
    }
    case 'lte': {
      const numValue = toNumeric(fieldValue);
      const expectedNum = toNumeric(condition.value);
      passed = numValue !== null && expectedNum !== null && numValue <= expectedNum;
      break;
    }
    
    // 字符串包含
    case 'contains':
      passed = typeof fieldValue === 'string' && fieldValue.includes(condition.value);
      break;
    case 'not_contains':
      passed = typeof fieldValue === 'string' && !fieldValue.includes(condition.value);
      break;
    
    // 空值检查
    case 'empty':
      passed = isEmptyValue(fieldValue);
      break;
    case 'not_empty':
      passed = !isEmptyValue(fieldValue);
      break;
    
    // 长度检查
    case 'length_eq':
      passed = getValueLength(fieldValue) === condition.value;
      break;
    case 'length_gt':
      passed = getValueLength(fieldValue) > condition.value;
      break;
    case 'length_lt':
      passed = getValueLength(fieldValue) < condition.value;
      break;
    case 'length_gte':
      passed = getValueLength(fieldValue) >= condition.value;
      break;
    case 'length_lte':
      passed = getValueLength(fieldValue) <= condition.value;
      break;
    
    // 正则匹配
    case 'matches': {
      let regex: RegExp;
      // 如果是预定义的模式名称
      if (typeof condition.value === 'string' && REGEX_PATTERNS[condition.value]) {
        regex = REGEX_PATTERNS[condition.value];
      } else if (condition.value instanceof RegExp) {
        regex = condition.value;
      } else if (typeof condition.value === 'string') {
        try {
          regex = new RegExp(condition.value);
        } catch {
          regex = /^/;
        }
      } else {
        regex = /^/;
      }
      passed = typeof fieldValue === 'string' && regex.test(fieldValue);
      break;
    }
    case 'not_matches': {
      let regex: RegExp;
      if (typeof condition.value === 'string' && REGEX_PATTERNS[condition.value]) {
        regex = REGEX_PATTERNS[condition.value];
      } else if (condition.value instanceof RegExp) {
        regex = condition.value;
      } else if (typeof condition.value === 'string') {
        try {
          regex = new RegExp(condition.value);
        } catch {
          regex = /^/;
        }
      } else {
        regex = /^/;
      }
      passed = typeof fieldValue !== 'string' || !regex.test(fieldValue);
      break;
    }
    
    // 范围检查（支持字符串形式的数值）
    case 'in_range': {
      const numValue = toNumeric(fieldValue);
      const minValue = toNumeric(condition.value);
      const maxValue = toNumeric(condition.value2);
      passed = numValue !== null && minValue !== null && maxValue !== null && 
               numValue >= minValue && numValue <= maxValue;
      break;
    }
    case 'not_in_range': {
      const numValue = toNumeric(fieldValue);
      const minValue = toNumeric(condition.value);
      const maxValue = toNumeric(condition.value2);
      if (numValue === null || minValue === null || maxValue === null) {
        // 如果不是有效数值，视为不在范围内（因为无法比较）
        passed = true;
      } else {
        passed = numValue < minValue || numValue > maxValue;
      }
      break;
    }
    
    // 包含在列表中
    case 'in':
      if (Array.isArray(condition.value)) {
        passed = condition.value.includes(fieldValue);
      } else {
        passed = fieldValue === condition.value;
      }
      break;
    case 'not_in':
      if (Array.isArray(condition.value)) {
        passed = !condition.value.includes(fieldValue);
      } else {
        passed = fieldValue !== condition.value;
      }
      break;
  }

  return {
    conditionId: condition.id,
    fieldId: condition.fieldId,
    fieldValue,
    operator: condition.operator,
    expectedValue: condition.value,
    expectedValue2: condition.value2,
    passed,
  };
}

// 评估规则的所有条件
export function evaluateRuleConditions(
  rule: FormRule,
  formState: FormState
): { conditions: ConditionEvaluationResult[]; overallResult: boolean } {
  const conditions = rule.conditions.map((condition) => 
    evaluateCondition(condition, formState)
  );

  let overallResult: boolean;
  if (rule.conditionLogic === 'and') {
    overallResult = conditions.every((c) => c.passed);
  } else {
    overallResult = conditions.some((c) => c.passed);
  }

  return { conditions, overallResult };
}

// 计算表达式的值
export function calculateExpression(
  calculation: CalculationExpression,
  formState: FormState
): any {
  const { type, sourceFieldIds, sourceFieldId, constantValue, separator } = calculation;

  // 获取源字段值
  const getFieldValue = (fieldId: string): any => {
    const field = formState.fields[fieldId];
    return field ? field.value : undefined;
  };

  // 转换为数字
  const toNumber = (value: any): number => {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      const num = parseFloat(value);
      return isNaN(num) ? 0 : num;
    }
    return 0;
  };

  switch (type) {
    // 求和
    case 'sum': {
      let sum = 0;
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        for (const fieldId of sourceFieldIds) {
          sum += toNumber(getFieldValue(fieldId));
        }
      }
      if (constantValue !== undefined) {
        sum += toNumber(constantValue);
      }
      return sum;
    }

    // 差值
    case 'difference': {
      if (!sourceFieldId && (!sourceFieldIds || sourceFieldIds.length === 0)) {
        return 0;
      }
      let result: number;
      if (sourceFieldIds && sourceFieldIds.length >= 2) {
        result = toNumber(getFieldValue(sourceFieldIds[0]));
        for (let i = 1; i < sourceFieldIds.length; i++) {
          result -= toNumber(getFieldValue(sourceFieldIds[i]));
        }
      } else if (sourceFieldId) {
        result = toNumber(getFieldValue(sourceFieldId));
      } else {
        result = 0;
      }
      if (constantValue !== undefined) {
        result -= toNumber(constantValue);
      }
      return result;
    }

    // 乘积
    case 'product': {
      let product = 1;
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        for (const fieldId of sourceFieldIds) {
          product *= toNumber(getFieldValue(fieldId));
        }
      }
      if (constantValue !== undefined) {
        product *= toNumber(constantValue);
      }
      return product;
    }

    // 商
    case 'quotient': {
      if (!sourceFieldIds || sourceFieldIds.length < 2) {
        return 0;
      }
      const numerator = toNumber(getFieldValue(sourceFieldIds[0]));
      const denominator = toNumber(getFieldValue(sourceFieldIds[1]));
      if (denominator === 0) {
        return 0;
      }
      let result = numerator / denominator;
      if (constantValue !== undefined) {
        result /= toNumber(constantValue);
      }
      return result;
    }

    // 字符串拼接
    case 'concat': {
      const parts: string[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        for (const fieldId of sourceFieldIds) {
          const value = getFieldValue(fieldId);
          if (value !== undefined && value !== null) {
            parts.push(String(value));
          }
        }
      }
      if (constantValue !== undefined) {
        parts.push(String(constantValue));
      }
      return parts.join(separator || '');
    }

    // 最小值
    case 'min': {
      const values: number[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        for (const fieldId of sourceFieldIds) {
          const value = toNumber(getFieldValue(fieldId));
          values.push(value);
        }
      }
      if (constantValue !== undefined) {
        values.push(toNumber(constantValue));
      }
      if (values.length === 0) return 0;
      return Math.min(...values);
    }

    // 最大值
    case 'max': {
      const values: number[] = [];
      if (sourceFieldIds && sourceFieldIds.length > 0) {
        for (const fieldId of sourceFieldIds) {
          const value = toNumber(getFieldValue(fieldId));
          values.push(value);
        }
      }
      if (constantValue !== undefined) {
        values.push(toNumber(constantValue));
      }
      if (values.length === 0) return 0;
      return Math.max(...values);
    }

    // 长度
    case 'length': {
      if (sourceFieldId) {
        const value = getFieldValue(sourceFieldId);
        if (isEmptyValue(value)) return 0;
        if (Array.isArray(value)) return value.length;
        if (typeof value === 'string') return value.length;
        return String(value).length;
      }
      return 0;
    }

    // 自定义表达式
    case 'custom': {
      // 简单的自定义表达式支持（仅支持基本的字段引用和运算）
      if (calculation.customExpression && sourceFieldIds) {
        let expr = calculation.customExpression;
        const values: Record<string, any> = {};
        
        for (const fieldId of sourceFieldIds) {
          const field = formState.fields[fieldId];
          if (field) {
            values[field.name] = field.value;
            values[fieldId] = field.value;
          }
        }

        // 替换字段引用
        for (const key in values) {
          const regex = new RegExp(`\\b${key}\\b`, 'g');
          const value = typeof values[key] === 'string' ? `'${values[key]}'` : values[key];
          expr = expr.replace(regex, String(value));
        }

        try {
          // 使用 Function 构造函数来安全地执行简单的数学表达式
          // 注意：这仅支持基本的数学运算，不支持复杂逻辑
          return new Function(`return ${expr}`)();
        } catch {
          return 0;
        }
      }
      return 0;
    }

    default:
      return undefined;
  }
}

// 执行单个规则动作
export function executeAction(
  action: RuleAction,
  formState: FormState
): {
  executed: boolean;
  previousValue?: any;
  newValue?: any;
  updatedFieldId?: string;
  details?: any;
} {
  const targetField = formState.fields[action.targetFieldId];
  
  if (!targetField) {
    return { executed: false };
  }

  let executed = false;
  let previousValue: any;
  let newValue: any;
  let details: any;

  switch (action.type) {
    // 显示规则相关
    case 'show_field':
      if (!targetField.visible) {
        previousValue = targetField.visible;
        targetField.visible = true;
        newValue = true;
        executed = true;
        details = { type: 'visibility_change', from: false, to: true };
      }
      break;
    case 'hide_field':
      if (targetField.visible) {
        previousValue = targetField.visible;
        targetField.visible = false;
        newValue = false;
        executed = true;
        details = { type: 'visibility_change', from: true, to: false };
      }
      break;
    case 'set_required':
      if (!targetField.required) {
        previousValue = targetField.required;
        targetField.required = true;
        newValue = true;
        executed = true;
        details = { type: 'required_change', from: false, to: true };
      }
      break;
    case 'set_optional':
      if (targetField.required) {
        previousValue = targetField.required;
        targetField.required = false;
        newValue = false;
        executed = true;
        details = { type: 'required_change', from: true, to: false };
      }
      break;
    case 'disable_field':
      if (!targetField.disabled) {
        previousValue = targetField.disabled;
        targetField.disabled = true;
        newValue = true;
        executed = true;
        details = { type: 'disabled_change', from: false, to: true };
      }
      break;
    case 'enable_field':
      if (targetField.disabled) {
        previousValue = targetField.disabled;
        targetField.disabled = false;
        newValue = false;
        executed = true;
        details = { type: 'disabled_change', from: true, to: false };
      }
      break;
    
    // 值设置
    case 'set_value':
      if (targetField.value !== action.value) {
        previousValue = targetField.value;
        targetField.value = action.value;
        targetField.dirty = true;
        newValue = action.value;
        executed = true;
        details = { type: 'value_set', from: previousValue, to: newValue };
      }
      break;
    
    // 校验规则相关
    case 'add_error': {
      const errorMessage = action.errorMessage || `${targetField.label} 校验失败`;
      const prefixedMessage = `[规则] ${errorMessage}`;
      if (!targetField.errors.includes(prefixedMessage)) {
        previousValue = [...targetField.errors];
        targetField.errors.push(prefixedMessage);
        newValue = [...targetField.errors];
        executed = true;
        details = { 
          type: 'error_added', 
          error: prefixedMessage,
          originalError: errorMessage,
          previousErrors: previousValue,
          currentErrors: newValue
        };
      }
      break;
    }
    case 'clear_error': {
      const errorMessage = action.errorMessage;
      if (errorMessage) {
        // 清除指定的规则错误（带前缀）
        const prefixedMessage = `[规则] ${errorMessage}`;
        const hasError = targetField.errors.includes(prefixedMessage);
        if (hasError) {
          previousValue = [...targetField.errors];
          targetField.errors = targetField.errors.filter(e => e !== prefixedMessage);
          newValue = [...targetField.errors];
          executed = true;
          details = { 
            type: 'error_cleared', 
            error: prefixedMessage,
            originalError: errorMessage,
            previousErrors: previousValue,
            currentErrors: newValue
          };
        }
      } else {
        // 如果没有指定错误消息，清除所有规则错误（带 [规则] 前缀）
        const ruleErrors = targetField.errors.filter(e => e.startsWith('[规则] '));
        if (ruleErrors.length > 0) {
          previousValue = [...targetField.errors];
          targetField.errors = targetField.errors.filter(e => !e.startsWith('[规则] '));
          newValue = [...targetField.errors];
          executed = true;
          details = { 
            type: 'error_cleared', 
            clearedErrors: ruleErrors,
            previousErrors: previousValue,
            currentErrors: newValue
          };
        }
      }
      break;
    }
    case 'clear_all_errors': {
      // 只清除规则错误（带 [规则] 前缀），保留基础验证错误
      const ruleErrors = targetField.errors.filter(e => e.startsWith('[规则] '));
      if (ruleErrors.length > 0) {
        previousValue = [...targetField.errors];
        targetField.errors = targetField.errors.filter(e => !e.startsWith('[规则] '));
        newValue = [...targetField.errors];
        executed = true;
        details = { 
          type: 'all_errors_cleared', 
          clearedErrors: ruleErrors,
          previousErrors: previousValue,
          currentErrors: newValue
        };
      }
      break;
    }
    
    // 计算规则
    case 'calculate_value': {
      if (action.calculation) {
        const calculatedValue = calculateExpression(action.calculation, formState);
        if (targetField.value !== calculatedValue) {
          previousValue = targetField.value;
          targetField.value = calculatedValue;
          targetField.dirty = true;
          newValue = calculatedValue;
          executed = true;
          details = { 
            type: 'value_calculated', 
            calculationType: action.calculation.type,
            from: previousValue,
            to: newValue
          };
        }
      }
      break;
    }
  }

  return {
    executed,
    previousValue,
    newValue,
    updatedFieldId: action.targetFieldId,
    details,
  };
}

// 执行规则并返回执行结果
export function executeRule(
  rule: FormRule,
  formState: FormState,
  eventId: string,
  timestamp: number
): RuleExecutionResult {
  const { conditions, overallResult } = evaluateRuleConditions(rule, formState);

  const actions = rule.actions.map((action) => {
    if (!overallResult) {
      return { action, executed: false };
    }
    
    const result = executeAction(action, formState);
    return {
      action,
      executed: result.executed,
      previousValue: result.previousValue,
      newValue: result.newValue,
    };
  });

  return {
    ruleId: rule.id,
    ruleName: rule.name,
    ruleType: rule.type,
    eventId,
    timestamp,
    conditions,
    overallResult,
    actions,
  };
}

// 执行所有相关规则并按优先级排序
export function executeAllRules(
  rules: FormRule[],
  formState: FormState,
  eventId: string,
  timestamp: number,
  affectedFieldIds?: string[]
): RuleExecutionResult[] {
  // 按优先级排序（优先级数字越小，优先级越高）
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);
  
  // 筛选可能受影响的规则
  const relevantRules = sortedRules.filter((rule) => {
    if (!affectedFieldIds || affectedFieldIds.length === 0) {
      return true;
    }
    
    // 检查规则的条件是否涉及受影响的字段
    const conditionFields = rule.conditions.map((c) => c.fieldId);
    const hasAffectedCondition = conditionFields.some((fieldId) => 
      affectedFieldIds.includes(fieldId)
    );
    
    // 检查规则的动作是否涉及受影响的字段
    const actionFields = rule.actions.map((a) => a.targetFieldId);
    const hasAffectedAction = actionFields.some((fieldId) => 
      affectedFieldIds.includes(fieldId)
    );
    
    return hasAffectedCondition || hasAffectedAction;
  });

  const results: RuleExecutionResult[] = [];
  const executedActionFieldIds: string[] = [];

  for (const rule of relevantRules) {
    const result = executeRule(rule, formState, eventId, timestamp);
    results.push(result);

    // 记录被修改的字段，用于后续规则的依赖检查
    result.actions.forEach((actionResult) => {
      if (actionResult.executed) {
        executedActionFieldIds.push(actionResult.action.targetFieldId);
      }
    });
  }

  // 如果有字段被修改，可能需要重新执行相关规则
  if (executedActionFieldIds.length > 0) {
    const secondaryResults = executeAllRules(
      rules,
      formState,
      eventId,
      timestamp,
      executedActionFieldIds
    );
    
    // 避免重复添加相同规则的执行结果
    const existingRuleIds = new Set(results.map((r) => r.ruleId));
    const newResults = secondaryResults.filter((r) => !existingRuleIds.has(r.ruleId));
    
    results.push(...newResults);
  }

  return results;
}

// 验证字段
export function validateField(
  fieldId: string,
  formState: FormState
): string[] {
  const field = formState.fields[fieldId];
  const errors: string[] = [];

  if (!field) {
    return errors;
  }

  // 必填校验
  if (field.required && field.visible && !field.disabled) {
    const isEmpty = 
      field.value === undefined || 
      field.value === null || 
      field.value === '' ||
      (Array.isArray(field.value) && field.value.length === 0);
    
    if (isEmpty) {
      errors.push(`${field.label} 是必填项`);
    }
  }

  // 类型特定的校验
  if (field.type === 'number' && field.value !== undefined && field.value !== null && field.value !== '') {
    if (isNaN(Number(field.value))) {
      errors.push(`${field.label} 必须是数字`);
    }
  }

  return errors;
}

// 验证整个表单（区分基础验证错误和规则错误）
export function validateForm(formState: FormState): FormState {
  const newFormState = JSON.parse(JSON.stringify(formState)) as FormState;
  let overallValid = true;

  for (const fieldId in newFormState.fields) {
    const field = newFormState.fields[fieldId];
    const existingErrors = field.errors || [];
    
    // 1. 保留规则引擎的错误（带 [规则] 前缀）
    const ruleErrors = existingErrors.filter(e => e.startsWith('[规则] '));
    
    // 2. 重新计算基础验证错误（必填、类型）
    const validationErrors = validateField(fieldId, newFormState);
    
    // 3. 合并：基础验证错误 + 规则错误
    const allErrors = [...validationErrors, ...ruleErrors];
    
    newFormState.fields[fieldId].errors = allErrors;
    
    if (allErrors.length > 0) {
      overallValid = false;
    }
  }

  newFormState.overallValid = overallValid;
  return newFormState;
}
