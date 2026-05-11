// 表单字段定义
export interface FormField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'radio' | 'date' | 'textarea';
  options?: { label: string; value: string }[];
  visible: boolean;
  required: boolean;
  disabled: boolean;
}

// 事件类型
export type EventType = 'value_change' | 'focus' | 'blur' | 'field_visible_change' | 'field_required_change';

// 表单事件
export interface FormEvent {
  id: string;
  timestamp: number;
  type: EventType;
  fieldId: string;
  value?: any;
  previousValue?: any;
  metadata?: Record<string, any>;
}

// 规则类型
export type RuleType = 'display' | 'validation' | 'calculation';

// 规则条件操作符类型
export type RuleConditionOperator = 
  // 基础比较
  | 'eq' | 'ne' 
  // 数值比较
  | 'gt' | 'lt' | 'gte' | 'lte'
  // 字符串包含
  | 'contains' | 'not_contains'
  // 空值检查
  | 'empty' | 'not_empty'
  // 长度检查
  | 'length_eq' | 'length_gt' | 'length_lt' | 'length_gte' | 'length_lte'
  // 正则匹配
  | 'matches' | 'not_matches'
  // 范围检查
  | 'in_range' | 'not_in_range'
  // 包含在列表中
  | 'in' | 'not_in';

// 规则条件
export interface RuleCondition {
  id: string;
  fieldId: string;
  operator: RuleConditionOperator;
  value: any;
  // 用于范围检查的额外值
  value2?: any;
  // 用于正则匹配的错误消息
  errorMessage?: string;
}

// 规则动作类型
export type RuleActionType = 
  // 显示规则相关
  | 'show_field' | 'hide_field'
  | 'set_required' | 'set_optional'
  | 'disable_field' | 'enable_field'
  // 值设置
  | 'set_value'
  // 校验规则相关
  | 'add_error' | 'clear_error' | 'clear_all_errors'
  // 计算规则相关
  | 'calculate_value';

// 计算表达式类型
export type CalculationExpressionType = 
  | 'sum'        // 求和
  | 'difference' // 差值
  | 'product'    // 乘积
  | 'quotient'   // 商
  | 'concat'     // 字符串拼接
  | 'min'        // 最小值
  | 'max'        // 最大值
  | 'length'     // 字符串长度
  | 'custom';    // 自定义表达式

// 计算表达式定义
export interface CalculationExpression {
  type: CalculationExpressionType;
  // 源字段ID列表（用于多字段计算）
  sourceFieldIds?: string[];
  // 源字段ID（用于单字段计算）
  sourceFieldId?: string;
  // 自定义表达式字符串（如 "field1 + field2 * 2"）
  customExpression?: string;
  // 固定值（用于与字段值计算）
  constantValue?: any;
  // 拼接分隔符
  separator?: string;
}

// 规则动作
export interface RuleAction {
  type: RuleActionType;
  targetFieldId: string;
  // 基础值
  value?: any;
  // 错误消息（用于add_error）
  errorMessage?: string;
  // 计算表达式（用于calculate_value）
  calculation?: CalculationExpression;
}

// 规则定义
export interface FormRule {
  id: string;
  name: string;
  type: RuleType;
  conditions: RuleCondition[];
  actions: RuleAction[];
  conditionLogic: 'and' | 'or';
  priority: number;
}

// 规则条件评估结果
export interface ConditionEvaluationResult {
  conditionId: string;
  fieldId: string;
  fieldValue: any;
  operator: string;
  expectedValue: any;
  // 用于范围检查的额外值
  expectedValue2?: any;
  passed: boolean;
}

// 规则执行结果
export interface RuleExecutionResult {
  ruleId: string;
  ruleName: string;
  ruleType: RuleType;
  eventId: string;
  timestamp: number;
  conditions: ConditionEvaluationResult[];
  overallResult: boolean;
  actions: {
    action: RuleAction;
    executed: boolean;
    previousValue?: any;
    newValue?: any;
  }[];
  errorMessage?: string;
}

// 字段状态
export interface FieldState {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'checkbox' | 'radio' | 'date' | 'textarea';
  options?: { label: string; value: string }[];
  value: any;
  visible: boolean;
  required: boolean;
  disabled: boolean;
  errors: string[];
  dirty: boolean;
  touched: boolean;
}

// 表单状态
export interface FormState {
  fields: Record<string, FieldState>;
  overallValid: boolean;
  dirty: boolean;
  touched: boolean;
}

// 时间轴事件点
export interface TimelineEvent {
  event: FormEvent;
  ruleResults: RuleExecutionResult[];
  formState: FormState;
  errorChange: boolean;
  previousErrors: Record<string, string[]>;
  currentErrors: Record<string, string[]>;
}

// UI 筛选状态
export interface UIFilters {
  showOnlyErrorChanges: boolean;
  ruleTypes: RuleType[];
  fieldIds: string[];
}

// 回放状态
export interface PlaybackState {
  isPlaying: boolean;
  currentEventIndex: number;
  playbackSpeed: number;
}

// 持久化状态
export interface PersistentState {
  currentEventIndex: number;
  filters: UIFilters;
  playbackSpeed: number;
}

// 调试报告
export interface DebugReport {
  timestamp: number;
  formDefinition: FormField[];
  rules: FormRule[];
  events: FormEvent[];
  timelineEvents: TimelineEvent[];
  metadata: {
    totalEvents: number;
    errorChangeEvents: number;
    rulesTriggered: number;
    playbackDuration: number;
  };
}
