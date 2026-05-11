# 表单规则引擎调试回放器

基于 Vue 3 + TypeScript + Vite + Pinia 开发的表单规则引擎调试回放器，用于查看一次表单填写过程中规则如何触发。

## 项目运行命令

```bash
# 安装依赖
npm install

# 启动开发服务器（端口 3000，自动热更新）
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

**开发服务器默认端口**：3000（如果被占用，Vite 会自动尝试其他端口）

---

## 核心功能

1. **表单预览**：左侧显示当前时间点的表单状态
2. **事件时间轴**：中间显示所有事件序列，支持点击跳转
3. **规则执行详情**：右侧显示每个时间点命中的规则详情
4. **播放控制**：支持播放、暂停、单步前进、单步后退、速度调节
5. **错误筛选**：支持筛选只看导致错误变化的事件
6. **状态高亮**：表单字段发生状态变化时有高亮过渡
7. **报告导出**：支持导出调试报告 JSON
8. **本地持久化**：回放进度和筛选状态保存到 localStorage

---

## 事件流格式

事件流是用户填写表单的操作记录序列，支持增量式状态重建。

### 事件类型

| 事件类型 | 说明 |
|---------|------|
| `focus` | 字段获得焦点 |
| `blur` | 字段失去焦点 |
| `value_change` | 字段值变化 |
| `field_visible_change` | 字段可见性变化 |
| `field_required_change` | 字段必填性变化 |

### 事件数据结构

```typescript
// 基础事件接口
interface FormEvent {
  id: string;           // 事件唯一标识
  timestamp: number;    // 事件发生时间戳（毫秒）
  type: FormEventType;  // 事件类型
  fieldId: string;      // 关联字段ID
}

// 值变更事件
interface ValueChangeEvent extends FormEvent {
  type: 'value_change';
  value: any;           // 新值
  previousValue: any;   // 旧值
}

// 焦点事件
interface FocusEvent extends FormEvent {
  type: 'focus' | 'blur';
}

// 字段状态变更事件
interface FieldStateChangeEvent extends FormEvent {
  type: 'field_visible_change' | 'field_required_change';
  value: boolean;       // 新状态
  previousValue: boolean; // 旧状态
}
```

### 事件流示例

```typescript
const events: FormEvent[] = [
  // 用户名输入：获得焦点 → 输入值 → 失去焦点
  {
    id: 'e001',
    timestamp: 1719542400000,
    type: 'focus',
    fieldId: 'field_1'
  },
  {
    id: 'e002',
    timestamp: 1719542401000,
    type: 'value_change',
    fieldId: 'field_1',
    value: 'john_doe',
    previousValue: undefined
  },
  {
    id: 'e003',
    timestamp: 1719542406000,
    type: 'blur',
    fieldId: 'field_1'
  }
];
```

---

## 状态重建算法

**核心思想**：基于事件序列增量式重建任意时间点的表单状态，不使用完整快照。

### 数据结构

```typescript
// 表单字段状态
interface FieldState {
  id: string;           // 字段ID
  label: string;        // 字段标签
  type: FieldType;      // 字段类型（text/number/select/checkbox/radio/date/textarea）
  value: any;           // 当前值
  visible: boolean;     // 是否可见
  required: boolean;    // 是否必填
  disabled: boolean;    // 是否禁用
  dirty: boolean;       // 是否被修改
  errors: string[];     // 错误消息列表
  options?: FieldOption[]; // 选项（用于 select/checkbox/radio）
}

// 表单状态
interface FormState {
  fields: Record<string, FieldState>; // 字段状态映射
  overallValid: boolean;               // 整体是否有效
}

// 时间轴事件（包含规则执行结果）
interface TimelineEvent {
  event: FormEvent;                    // 原始事件
  ruleResults: RuleExecutionResult[];  // 规则执行结果列表
  formState: FormState;                // 事件后的表单状态快照
  errorChange: boolean;                // 是否有错误变化
  previousErrors: Record<string, string[]>; // 事件前的错误状态
  currentErrors: Record<string, string[]>;  // 事件后的错误状态
}
```

### 算法流程

```
┌─────────────────────────────────────────────────────────────┐
│                    状态重建算法流程                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  输入：events（事件序列）、rules（规则定义）、initialState │
│  输出：timelineEvents（时间轴事件数组）                     │
│                                                             │
│  1. 初始化                                                  │
│     currentState = 深拷贝 initialState                      │
│     currentState = validateForm(currentState)              │
│                                                             │
│  2. 遍历事件序列                                            │
│     for (event of events) {                                │
│                                                             │
│     3. 应用事件到状态                                       │
│        currentState = applyEventToState(event, currentState)│
│                                                             │
│     4. 执行规则引擎                                         │
│        ruleResults = executeAllRules(                      │
│          rules, currentState, event.id, event.timestamp   │
│        )                                                    │
│                                                             │
│        说明：executeAllRules 会：                          │
│          - 按优先级排序规则                                 │
│          - 执行规则条件评估                                 │
│          - 条件满足 → 执行动作                              │
│          - 条件不满足 → 跳过动作                            │
│                                                             │
│     5. 执行基础验证                                         │
│        currentState = validateForm(currentState)           │
│                                                             │
│        说明：validateForm 会：                             │
│          - 保留规则引擎的错误（带 [规则] 前缀）            │
│          - 重新计算基础验证错误（必填、类型）              │
│          - 合并：基础验证错误 + 规则错误                    │
│                                                             │
│     6. 创建时间轴事件                                       │
│        timelineEvent = { event, ruleResults, formState... }│
│        timelineEvents.push(timelineEvent)                  │
│     }                                                       │
│                                                             │
│  7. 遍历结束，返回结果                                      │
│     return timelineEvents                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 错误状态管理

**错误来源**：

| 来源 | 前缀 | 示例 |
|-----|------|------|
| 基础验证（validateForm） | 无 | `用户名 是必填项` |
| 规则验证（规则引擎） | `[规则] ` | `[规则] 请输入有效的邮箱地址` |

**生命周期**：

```
事件发生前：
  field.errors = [] 或包含之前的错误

1. applyEventToState（不修改 errors）

2. executeAllRules：
   - add_error:  push `[规则] 错误消息` 到 errors
   - clear_error: filter 掉带 `[规则]` 前缀的错误
   - clear_all_errors: filter 掉所有带 `[规则]` 前缀的

3. validateForm：
   - ruleErrors = errors.filter(e => e.startsWith('[规则] '))
   - validationErrors = [基础验证错误（如：必填检查）]
   - field.errors = [...validationErrors, ...ruleErrors]

结果：
  - 基础验证错误和规则错误分离存储
  - clear_error 不会影响基础验证错误
  - validateForm 不会清除规则错误
```

### 规则过滤

**规则执行结果过滤**：只显示条件满足（真实命中）的规则

```typescript
const currentRuleResults = computed(() => {
  if (!currentTimelineEvent.value) return [];
  // 只显示条件满足（真实命中）的规则
  return currentTimelineEvent.value.ruleResults.filter(
    (result) => result.overallResult === true
  );
});
```

---

## 规则引擎说明

### 规则类型

| 类型 | 说明 | 颜色标识 |
|-----|------|---------|
| `display` | 显示规则 | 蓝色 |
| `validation` | 校验规则 | 橙色 |
| `calculation` | 计算规则 | 绿色 |

### 规则条件操作符

#### 基础比较

| 操作符 | 说明 | 示例 |
|-------|------|------|
| `eq` | 等于 | `field.value === 'developer'` |
| `ne` | 不等于 | `field.value !== 'other'` |
| `gt` | 大于 | `field.value > 18` |
| `lt` | 小于 | `field.value < 100` |
| `gte` | 大于等于 | `field.value >= 18` |
| `lte` | 小于等于 | `field.value <= 150` |

#### 包含检查

| 操作符 | 说明 |
|-------|------|
| `contains` | 包含 |
| `not_contains` | 不包含 |
| `empty` | 为空 |
| `not_empty` | 不为空 |

#### 长度检查

| 操作符 | 说明 | 示例 |
|-------|------|------|
| `length_eq` | 长度等于 | `field.value.length === 11` |
| `length_gt` | 长度大于 | `field.value.length > 3` |
| `length_lt` | 长度小于 | `field.value.length < 20` |
| `length_gte` | 长度大于等于 | `field.value.length >= 8` |
| `length_lte` | 长度小于等于 | `field.value.length <= 16` |

#### 正则匹配

| 操作符 | 说明 |
|-------|------|
| `matches` | 匹配模式 |
| `not_matches` | 不匹配模式 |

**预定义正则模式**：

| 模式 | 说明 |
|-----|------|
| `email` | 邮箱地址格式（如：example@domain.com） |
| `phone` | 手机号码格式（11位数字，以1开头） |
| `url` | URL链接格式 |
| `idcard` | 身份证号格式（15或18位） |
| `number` | 数字格式（整数或小数） |
| `integer` | 整数格式（正或负） |
| `positive` | 正整数格式 |
| `password` | 密码格式（大小写字母+数字，至少8位） |

#### 范围检查

| 操作符 | 说明 |
|-------|------|
| `in_range` | 在范围内 |
| `not_in_range` | 不在范围内 |

#### 列表包含

| 操作符 | 说明 |
|-------|------|
| `in` | 在列表中 |
| `not_in` | 不在列表中 |

### 规则动作类型

#### 显示规则动作

| 动作 | 说明 |
|-----|------|
| `show_field` | 显示字段 |
| `hide_field` | 隐藏字段 |
| `set_required` | 设置为必填 |
| `set_optional` | 设置为可选 |
| `disable_field` | 禁用字段 |
| `enable_field` | 启用字段 |
| `set_value` | 设置值 |

#### 校验规则动作

| 动作 | 说明 |
|-----|------|
| `add_error` | 添加错误消息（带 `[规则]` 前缀） |
| `clear_error` | 清除指定错误（只清除带 `[规则]` 前缀的） |
| `clear_all_errors` | 清除所有规则错误（只清除带 `[规则]` 前缀的） |

#### 计算规则动作

| 动作 | 说明 |
|-----|------|
| `calculate_value` | 计算值并设置到目标字段 |

**计算表达式类型**：

| 类型 | 说明 | 示例 |
|-----|------|------|
| `sum` | 求和 | `a + b + c` |
| `difference` | 差值 | `a - b - c` |
| `product` | 乘积 | `a × b × c` |
| `quotient` | 商 | `a ÷ b` |
| `concat` | 字符串拼接 | `a + " " + b` |
| `min` | 最小值 | `min(a, b, c)` |
| `max` | 最大值 | `max(a, b, c)` |
| `length` | 字符串长度 | `length(a)` |
| `custom` | 自定义表达式 | |

### 规则示例

#### 显示规则示例

```typescript
{
  id: 'rule_1',
  name: '选择其他职业时显示备注',
  type: 'display',
  priority: 1,
  conditions: [
    {
      id: 'cond_1',
      fieldId: 'field_7',
      operator: 'eq',
      value: 'other'
    }
  ],
  conditionLogic: 'and',
  actions: [
    {
      type: 'show_field',
      targetFieldId: 'field_8'
    },
    {
      type: 'set_required',
      targetFieldId: 'field_8'
    }
  ]
}
```

#### 校验规则示例

```typescript
{
  id: 'rule_4',
  name: '邮箱格式校验',
  type: 'validation',
  priority: 2,
  conditions: [
    {
      id: 'cond_4',
      fieldId: 'field_2',
      operator: 'not_empty',
      value: true
    },
    {
      id: 'cond_5',
      fieldId: 'field_2',
      operator: 'not_matches',
      value: 'email'
    }
  ],
  conditionLogic: 'and',
  actions: [
    {
      type: 'add_error',
      targetFieldId: 'field_2',
      errorMessage: '请输入有效的邮箱地址'
    }
  ],
  elseActions: [
    {
      type: 'clear_error',
      targetFieldId: 'field_2',
      errorMessage: '请输入有效的邮箱地址'
    }
  ]
}
```

#### 计算规则示例

```typescript
{
  id: 'rule_13',
  name: '计算总金额',
  type: 'calculation',
  priority: 1,
  conditions: [
    {
      id: 'cond_16',
      fieldId: 'field_12',
      operator: 'not_empty',
      value: true
    },
    {
      id: 'cond_17',
      fieldId: 'field_13',
      operator: 'not_empty',
      value: true
    }
  ],
  conditionLogic: 'and',
  actions: [
    {
      type: 'calculate_value',
      targetFieldId: 'field_14',
      calculation: {
        type: 'product',
        sourceFieldIds: ['field_12', 'field_13']
      }
    }
  ]
}
```

---

## 调试报告导出

点击「导出调试报告」按钮会导出包含以下内容的 JSON 文件：

```typescript
{
  "exportTime": "2026-04-28T12:00:00.000Z",
  "formFields": [...],      // 表单字段定义
  "rules": [...],           // 规则定义
  "events": [...],          // 原始事件序列
  "timelineEvents": [...],  // 时间轴事件（含规则执行结果和表单状态快照）
  "metadata": {
    "totalEvents": 65,
    "totalRules": 14,
    "eventStartTimestamp": 1719542400000,
    "eventEndTimestamp": 1719542415000
  }
}
```

---

## LocalStorage 持久化

以下状态会自动保存到 `localStorage`：

```typescript
{
  "form-debugger-prefs": {
    "currentEventIndex": 30,      // 当前事件索引
    "showOnlyErrorChanges": false,  // 是否只显示错误变化事件
    "playbackSpeed": 1              // 播放速度（0.5/1/2/3）
  }
}
```

页面刷新后会自动恢复这些状态。

---

## 移动端布局

项目支持响应式布局，在移动端（屏幕宽度 < 1024px）会自动调整：

### 布局模式

- **桌面端（≥1024px）**：三栏水平布局
- **移动端（<1024px）**：垂直堆叠布局，支持标签页切换

### 可见标签页

1. **表单预览**：显示当前时间点的表单状态
2. **事件时间轴**：显示事件序列和播放控制
3. **规则执行详情**：显示规则执行详情

### 响应式特性

- 面板宽度自动适应屏幕
- 按钮和交互元素放大，便于触摸操作
- 时间轴事件卡片优化，更适合移动端查看

---

## 技术栈

- **Vue 3**：前端框架
- **TypeScript**：类型安全
- **Vite**：构建工具
- **Pinia**：状态管理
- **Day.js**：时间处理

---

## 目录结构

```
vite-react-app/
├── src/
│   ├── components/
│   │   ├── FormPreview.vue       # 表单预览组件
│   │   ├── TimelinePanel.vue     # 时间轴面板组件
│   │   ├── RuleDetailsPanel.vue  # 规则详情面板组件
│   │   └── PlaybackControls.vue  # 播放控制组件
│   ├── stores/
│   │   └── formStore.ts          # Pinia 状态管理
│   ├── types/
│   │   └── index.ts              # 类型定义
│   ├── utils/
│   │   ├── rulesEngine.ts        # 规则引擎实现
│   │   ├── stateReconstructor.ts # 状态重建算法
│   │   └── mockGenerator.ts      # Mock 数据生成器
│   ├── App.vue                   # 主应用组件
│   └── main.ts                   # 应用入口
├── index.html                    # HTML 入口
├── package.json                  # 项目依赖
├── tsconfig.json                 # TypeScript 配置
├── vite.config.ts                # Vite 配置
└── README.md                     # 本文档
```
