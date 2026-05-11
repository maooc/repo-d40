import type { 
  FormField, 
  FormRule, 
  FormEvent, 
  RuleCondition, 
  RuleAction,
  CalculationExpression,
} from '@/types';
import dayjs from 'dayjs';

// 生成唯一ID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// 模拟表单字段定义
export function generateMockFormFields(): FormField[] {
  return [
    // 基本信息字段
    {
      id: 'field_1',
      name: 'username',
      label: '用户名',
      type: 'text',
      visible: true,
      required: true,
      disabled: false,
    },
    {
      id: 'field_2',
      name: 'email',
      label: '电子邮箱',
      type: 'text',
      visible: true,
      required: true,
      disabled: false,
    },
    {
      id: 'field_3',
      name: 'age',
      label: '年龄',
      type: 'number',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_4',
      name: 'is_employed',
      label: '是否在职',
      type: 'checkbox',
      visible: true,
      required: false,
      disabled: false,
      options: [
        { label: '在职', value: 'employed' },
        { label: '待业', value: 'unemployed' },
      ],
    },
    {
      id: 'field_5',
      name: 'company_name',
      label: '公司名称',
      type: 'text',
      visible: false,
      required: false,
      disabled: false,
    },
    {
      id: 'field_6',
      name: 'occupation',
      label: '职业',
      type: 'select',
      visible: true,
      required: false,
      disabled: false,
      options: [
        { label: '开发工程师', value: 'developer' },
        { label: '产品经理', value: 'product_manager' },
        { label: '设计师', value: 'designer' },
        { label: '其他', value: 'other' },
      ],
    },
    {
      id: 'field_7',
      name: 'other_occupation',
      label: '请描述您的职业',
      type: 'textarea',
      visible: false,
      required: false,
      disabled: false,
    },
    {
      id: 'field_8',
      name: 'birth_date',
      label: '出生日期',
      type: 'date',
      visible: true,
      required: false,
      disabled: false,
    },
    // 新增：用于校验规则示例的字段
    {
      id: 'field_9',
      name: 'phone',
      label: '手机号码',
      type: 'text',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_10',
      name: 'password',
      label: '密码',
      type: 'text',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_11',
      name: 'confirm_password',
      label: '确认密码',
      type: 'text',
      visible: true,
      required: false,
      disabled: false,
    },
    // 新增：用于计算规则示例的字段
    {
      id: 'field_12',
      name: 'price',
      label: '单价',
      type: 'number',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_13',
      name: 'quantity',
      label: '数量',
      type: 'number',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_14',
      name: 'total_amount',
      label: '总金额',
      type: 'number',
      visible: true,
      required: false,
      disabled: true, // 计算字段，用户不可编辑
    },
    {
      id: 'field_15',
      name: 'first_name',
      label: '姓',
      type: 'text',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_16',
      name: 'last_name',
      label: '名',
      type: 'text',
      visible: true,
      required: false,
      disabled: false,
    },
    {
      id: 'field_17',
      name: 'full_name',
      label: '姓名',
      type: 'text',
      visible: true,
      required: false,
      disabled: true, // 计算字段，用户不可编辑
    },
  ];
}

// 模拟规则定义
export function generateMockRules(): FormRule[] {
  return [
    // ========== 显示规则 ==========
    {
      id: 'rule_display_1',
      name: '在职时显示公司名称',
      type: 'display',
      conditions: [
        {
          id: 'cond_display_1',
          fieldId: 'field_4',
          operator: 'contains',
          value: 'employed',
        },
      ],
      actions: [
        { type: 'show_field', targetFieldId: 'field_5' },
        { type: 'set_required', targetFieldId: 'field_5' },
      ],
      conditionLogic: 'and',
      priority: 1,
    },
    {
      id: 'rule_display_2',
      name: '选择其他职业时显示描述',
      type: 'display',
      conditions: [
        {
          id: 'cond_display_2',
          fieldId: 'field_6',
          operator: 'eq',
          value: 'other',
        },
      ],
      actions: [
        { type: 'show_field', targetFieldId: 'field_7' },
        { type: 'set_required', targetFieldId: 'field_7' },
      ],
      conditionLogic: 'and',
      priority: 1,
    },
    {
      id: 'rule_display_3',
      name: '年龄在18-65岁之间时启用职业选择',
      type: 'display',
      conditions: [
        { id: 'cond_display_3a', fieldId: 'field_3', operator: 'gte', value: 18 },
        { id: 'cond_display_3b', fieldId: 'field_3', operator: 'lte', value: 65 },
      ],
      actions: [
        { type: 'enable_field', targetFieldId: 'field_4' },
      ],
      conditionLogic: 'and',
      priority: 2,
    },

    // ========== 校验规则 ==========
    {
      id: 'rule_validation_1',
      name: '邮箱格式校验',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_1',
          fieldId: 'field_2',
          operator: 'not_matches',
          value: 'email', // 使用预定义的邮箱正则模式
        },
      ],
      actions: [
        { 
          type: 'add_error', 
          targetFieldId: 'field_2',
          errorMessage: '请输入有效的邮箱地址'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_2',
      name: '邮箱格式正确时清除错误',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_2',
          fieldId: 'field_2',
          operator: 'matches',
          value: 'email',
        },
      ],
      actions: [
        { 
          type: 'clear_error', 
          targetFieldId: 'field_2',
          errorMessage: '请输入有效的邮箱地址'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_3',
      name: '手机号格式校验',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_3',
          fieldId: 'field_9',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_validation_3b',
          fieldId: 'field_9',
          operator: 'not_matches',
          value: 'phone',
        },
      ],
      actions: [
        { 
          type: 'add_error', 
          targetFieldId: 'field_9',
          errorMessage: '请输入有效的手机号码（11位）'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_4',
      name: '手机号格式正确时清除错误',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_4',
          fieldId: 'field_9',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_validation_4b',
          fieldId: 'field_9',
          operator: 'matches',
          value: 'phone',
        },
      ],
      actions: [
        { 
          type: 'clear_error', 
          targetFieldId: 'field_9',
          errorMessage: '请输入有效的手机号码（11位）'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_5',
      name: '用户名长度校验（至少3个字符）',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_5',
          fieldId: 'field_1',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_validation_5b',
          fieldId: 'field_1',
          operator: 'length_lt',
          value: 3,
        },
      ],
      actions: [
        { 
          type: 'add_error', 
          targetFieldId: 'field_1',
          errorMessage: '用户名至少需要3个字符'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_6',
      name: '用户名长度正确时清除错误',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_6',
          fieldId: 'field_1',
          operator: 'length_gte',
          value: 3,
        },
      ],
      actions: [
        { 
          type: 'clear_error', 
          targetFieldId: 'field_1',
          errorMessage: '用户名至少需要3个字符'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_7',
      name: '年龄范围校验（0-150岁）',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_7',
          fieldId: 'field_3',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_validation_7b',
          fieldId: 'field_3',
          operator: 'not_in_range',
          value: 0,
          value2: 150,
        },
      ],
      actions: [
        { 
          type: 'add_error', 
          targetFieldId: 'field_3',
          errorMessage: '年龄必须在0-150岁之间'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_8',
      name: '年龄范围正确时清除错误',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_8',
          fieldId: 'field_3',
          operator: 'in_range',
          value: 0,
          value2: 150,
        },
      ],
      actions: [
        { 
          type: 'clear_error', 
          targetFieldId: 'field_3',
          errorMessage: '年龄必须在0-150岁之间'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },
    {
      id: 'rule_validation_9',
      name: '密码复杂度校验',
      type: 'validation',
      conditions: [
        {
          id: 'cond_validation_9',
          fieldId: 'field_10',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_validation_9b',
          fieldId: 'field_10',
          operator: 'not_matches',
          value: 'password',
        },
      ],
      actions: [
        { 
          type: 'add_error', 
          targetFieldId: 'field_10',
          errorMessage: '密码需要包含大小写字母和数字，至少8位'
        },
      ],
      conditionLogic: 'and',
      priority: 10,
    },

    // ========== 计算规则 ==========
    {
      id: 'rule_calculation_1',
      name: '计算总金额（单价 × 数量）',
      type: 'calculation',
      conditions: [
        {
          id: 'cond_calculation_1',
          fieldId: 'field_12',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_calculation_1b',
          fieldId: 'field_13',
          operator: 'not_empty',
          value: '',
        },
      ],
      actions: [
        { 
          type: 'calculate_value', 
          targetFieldId: 'field_14',
          calculation: {
            type: 'product',
            sourceFieldIds: ['field_12', 'field_13'],
          } as CalculationExpression,
        },
      ],
      conditionLogic: 'and',
      priority: 20,
    },
    {
      id: 'rule_calculation_2',
      name: '拼接姓名（姓 + 空格 + 名）',
      type: 'calculation',
      conditions: [
        {
          id: 'cond_calculation_2',
          fieldId: 'field_15',
          operator: 'not_empty',
          value: '',
        },
        {
          id: 'cond_calculation_2b',
          fieldId: 'field_16',
          operator: 'not_empty',
          value: '',
        },
      ],
      actions: [
        { 
          type: 'calculate_value', 
          targetFieldId: 'field_17',
          calculation: {
            type: 'concat',
            sourceFieldIds: ['field_15', 'field_16'],
            separator: ' ',
          } as CalculationExpression,
        },
      ],
      conditionLogic: 'and',
      priority: 20,
    },
  ];
}

// 生成模拟事件序列
export function generateMockEvents(formFields: FormField[]): FormEvent[] {
  const events: FormEvent[] = [];
  let timestamp = dayjs().subtract(5, 'minute').valueOf();
  const timeIncrement = () => {
    timestamp += Math.floor(Math.random() * 5000) + 1000; // 1-6秒间隔
    return timestamp;
  };

  // 事件1: 用户名输入
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_1',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_1',
    value: 'j',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_1',
    value: 'jo',
    previousValue: 'j',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_1',
    value: 'john_doe',
    previousValue: 'jo',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_1',
  });

  // 事件2: 邮箱输入（故意输入不完整，触发验证错误）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_2',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_2',
    value: 'john@',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_2',
    value: 'john@example',
    previousValue: 'john@',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_2',
  });

  // 事件3: 年龄输入
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_3',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_3',
    value: '25',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_3',
  });

  // 事件4: 是否在职选择（触发显示规则）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_4',
    value: ['employed'],
    previousValue: [],
  });

  // 事件5: 公司名称输入（现在应该可见）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_5',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_5',
    value: 'ABC科技有限公司',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_5',
  });

  // 事件6: 职业选择
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_6',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_6',
    value: 'other',
    previousValue: undefined,
  });

  // 事件7: 其他职业描述（现在应该可见）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_7',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_7',
    value: '自由职业者，从事咨询工作',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_7',
  });

  // 事件8: 出生日期
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_8',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_8',
    value: '1995-05-15',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_8',
  });

  // 事件9: 修正邮箱格式
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_2',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_2',
    value: 'john@example.com',
    previousValue: 'john@example',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_2',
  });

  // ========== 校验规则测试事件 ==========
  // 事件10: 手机号输入（格式错误，触发校验）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_9',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_9',
    value: '123',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_9',
    value: '1234567890',
    previousValue: '123',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_9',
  });

  // 事件11: 修正手机号格式
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_9',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_9',
    value: '13812345678',
    previousValue: '1234567890',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_9',
  });

  // 事件12: 密码输入（格式错误，触发校验）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_10',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_10',
    value: '123',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_10',
    value: 'password',
    previousValue: '123',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_10',
  });

  // 事件13: 修正密码格式
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_10',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_10',
    value: 'Password123',
    previousValue: 'password',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_10',
  });

  // 事件14: 测试年龄范围校验（输入无效值）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_3',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_3',
    value: '200',
    previousValue: '25',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_3',
  });

  // 事件15: 修正年龄
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_3',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_3',
    value: '30',
    previousValue: '200',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_3',
  });

  // ========== 计算规则测试事件 ==========
  // 事件16: 单价输入
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_12',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_12',
    value: '99',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_12',
  });

  // 事件17: 数量输入（触发总金额计算）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_13',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_13',
    value: '5',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_13',
  });

  // 事件18: 修改数量，重新计算总金额
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_13',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_13',
    value: '10',
    previousValue: '5',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_13',
  });

  // 事件19: 姓输入
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_15',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_15',
    value: '张',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_15',
  });

  // 事件20: 名输入（触发姓名拼接计算）
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_16',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_16',
    value: '三',
    previousValue: undefined,
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_16',
  });

  // 事件21: 修改名，重新拼接姓名
  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'focus',
    fieldId: 'field_16',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'value_change',
    fieldId: 'field_16',
    value: '四',
    previousValue: '三',
  });

  events.push({
    id: generateId(),
    timestamp: timeIncrement(),
    type: 'blur',
    fieldId: 'field_16',
  });

  return events;
}

// 生成完整的 mock 数据
export function generateMockData() {
  const formFields = generateMockFormFields();
  const rules = generateMockRules();
  const events = generateMockEvents(formFields);

  return {
    formFields,
    rules,
    events,
  };
}
