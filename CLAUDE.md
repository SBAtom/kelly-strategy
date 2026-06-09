# 凯利公式投资策略 App — CLAUDE.md

## 项目简介

基于凯利公式的个人投资记录与资金管理工具。用户可记录交易订单、计算动态凯利仓位建议、查看绩效统计与图表。

---

## 技术栈

| 工具 | 版本 | 用途 |
|------|------|------|
| React | 18 | UI 框架 |
| TypeScript | 5 | 类型安全 |
| Vite | 6 | 构建工具 |
| Dexie.js | 4 | IndexedDB 封装（三表持久化） |
| Zustand | 5 | 全局状态管理（两个 store） |
| Chart.js + react-chartjs-2 | 4 / 5 | 图表渲染 |
| CSS Variables | — | 主题系统，无 Tailwind |

---

## 项目结构

```
src/
├── main.tsx                   # 入口，已移除 StrictMode（见注意事项）
├── App.tsx                    # 根组件，组合所有区块和 Modal
├── types/index.ts             # 所有共享 TS 类型（Account, Order, CashEntry 等）
│
├── lib/                       # 纯函数工具库（无副作用）
│   ├── kelly.ts               # 凯利公式，返回原始负值（不 clamp）
│   ├── stats.ts               # ordersInRange / calcStats / sortOrders
│   ├── csv.ts                 # CSV 导入导出
│   ├── exportReport.ts        # HTML 报表 + PDF 打印
│   └── utils.ts               # uid / today / fmt / pct / daysHeld / normDate
│
├── db/                        # 数据持久层
│   ├── db.ts                  # Dexie schema（accounts / orders / cashEntries）
│   └── operations.ts          # 类型化 DB 读写封装
│
├── store/                     # Zustand 状态
│   ├── accountStore.ts        # 账户数据 + 所有写操作入口（含 localStorage 迁移）
│   └── uiStore.ts             # UI 状态：filter / sort / modal / pendingUndo（5 秒撤销）
│
├── hooks/                     # 派生计算 hook（不存入 store）
│   ├── useCurrentAccount.ts   # 当前选中账户
│   ├── useStats.ts            # 绩效统计 + 账户余额
│   └── useKellyResult.ts      # 理论/动态凯利计算结果
│
├── components/
│   ├── layout/
│   │   ├── AppHeader.tsx      # 顶栏：Logo + 账户选择器 + 操作按钮
│   │   └── UndoToast.tsx      # 5 秒倒计时撤销 Toast
│   │
│   ├── dashboard/
│   │   ├── Dashboard.tsx      # 两列 Grid 容器
│   │   ├── TheoryPanel.tsx    # 理论策略区（手动输入参数）
│   │   ├── ActualPanel.tsx    # 实际绩效区（统计 + 动态凯利）
│   │   ├── KellyResultBox.tsx # 凯利结果展示（含负值预警）
│   │   └── StatTile.tsx       # 单个统计指标瓦片（含 Tooltip）
│   │
│   ├── charts/
│   │   ├── ChartsSection.tsx  # Tab 容器（4 图切换）
│   │   ├── EquityChart.tsx    # 资金曲线（折线图）
│   │   ├── PnLHistogram.tsx   # 盈亏分布直方图
│   │   ├── WinRateTrend.tsx   # 滚动胜率趋势（20 笔窗口）
│   │   ├── HoldingPeriodChart.tsx  # 持仓天数分布（横向柱状图）
│   │   └── ChartExportButton.tsx   # canvas → PNG 下载
│   │
│   ├── orders/
│   │   ├── OrdersSection.tsx  # 订单区块：工具栏 + 搜索 + 表格
│   │   ├── OrderTable.tsx     # 可排序订单表格
│   │   └── OrderRow.tsx       # 单行订单（含平仓/删除按钮）
│   │
│   ├── modals/
│   │   ├── Modal.tsx          # 通用 backdrop 包装 + Field / ModalActions 工具组件
│   │   ├── AccountModal.tsx   # 新建账户
│   │   ├── AccountEditModal.tsx  # 编辑账户名/启动资金
│   │   ├── CashModal.tsx      # 入出金（两 Tab：记录 + 历史）
│   │   ├── OrderModal.tsx     # 新增订单
│   │   ├── CloseOrderModal.tsx   # 平仓
│   │   └── ImportModal.tsx    # CSV 批量导入
│   │
│   └── ui/                    # 通用 UI 原子组件
│       ├── Button.tsx         # 多变体按钮（primary / ghost / green / red / danger）
│       ├── Badge.tsx          # 状态徽章（open / win / loss）
│       ├── SegmentControl.tsx # 分段选择器
│       └── Tooltip.tsx        # Hover 气泡提示
│
└── styles/
    └── globals.css            # :root CSS 变量 + 全局重置 + 表格/输入/滚动条样式
```

---

## 数据层设计

### Dexie 三表结构

```ts
accounts:    { id, name, capital, theory, createdAt }
orders:      { id, accountId, symbol, price, qty, openDate, openBalance,
               note, status, closePrice, closeDate, pnl, pnlPct }
cashEntries: { id, accountId, type, amount, note, date }
```

### 首次加载迁移

若 IndexedDB 为空且 `localStorage.kelly_app_v1` 存在，`accountStore.loadAll()` 自动将旧数据迁移到 IndexedDB 并清除 localStorage。

---

## 状态管理

- **`accountStore`**：持有 `accounts[]` + `currentId`，所有写操作先写 DB 再刷新内存。含防双重初始化 guard：`if (!get().isLoading) return`
- **`uiStore`**：纯内存 UI 状态（区间 / 筛选 / 搜索 / 排序 / Modal / pendingUndo）
- **计算值**：余额、胜率、凯利结果等在 **hooks** 中派生，不存入 store

---

## 开发规范

### 代码约定

- 语言：TypeScript，禁止使用 `any`
- 组件：函数式组件，不用 class
- 命名：变量/函数用 camelCase，组件用 PascalCase，常量用 UPPER_SNAKE_CASE
- 注释：关键逻辑必须写注释，解释「为什么」而非「是什么」
- 优先复用现有工具函数和组件，先搜索再造轮子
- 文件保持单一职责，超过 ~300 行考虑拆分
- 错误处理：不要静默吞掉异常，明确处理或向上抛出

### Git 分支规范

- 新功能：`feat/功能名`
- Bug 修复：`fix/问题描述`
- 重构：`refactor/模块名`
- 开始新功能前必须从最新的 main 创建分支
- 每完成一个独立功能点自动 commit 一次
- commit message 格式：`feat/fix/refactor: 中文描述`
- 一个 commit 对应一个完整逻辑改动，不提交注释掉的代码或调试输出
- 功能完成后创建 PR，不直接推送到 main

### 版本管理

- 每完成一个里程碑功能打一个 tag，格式：`v大版本.小功能.bugfix`
- 例：`v1.0.0` → `v1.1.0`（新功能）→ `v1.1.1`（修 bug）

### 开发流程

1. 开始新功能前先读取相关 issue
2. 用 Plan 模式制定方案，等确认后再动代码
3. 动手前先读相关文件，理解现有模式再修改
4. 小步快跑：一次只做一个逻辑改动，便于审查和回滚
5. 每完成一个功能点就 commit
6. 改完即验证：每次改动后运行 lint + typecheck + 相关测试
7. 功能完成后创建 PR 并等待 review

---

## 当前进度

- [x] 项目初始化（React + TS + Vite + Dexie + Zustand + Chart.js）
- [x] 数据层：Dexie 三表 schema + DB 操作封装
- [x] localStorage → IndexedDB 一次性迁移
- [x] accountStore + uiStore
- [x] 理论策略区（TheoryPanel + KellyResultBox）
- [x] 实际绩效区（ActualPanel + StatTile + Tooltip）
- [x] 凯利负值预警
- [x] 账户新建 / 编辑 / 删除
- [x] 入出金记录 + 历史列表（含删除撤销）
- [x] 订单新增 / 平仓 / 删除（含 5 秒 Undo Toast）
- [x] 订单搜索（300ms 防抖）+ 多字段排序
- [x] 4 个图表（资金曲线 / 盈亏分布 / 胜率趋势 / 持仓天数）
- [x] 图表 PNG 导出
- [x] CSV 批量导入 + 导出
- [x] HTML 报表导出 + PDF 打印
- [x] 亮色主题 UI 改造（浅蓝灰底 + 白卡片 + 阴影层次）
- [ ] 移动端响应式细化
- [ ] 单元测试覆盖（kelly.ts / stats.ts / csv.ts）

---

## 重要约定

- 不擅自扩大范围：只做被要求的事，发现额外问题先汇报再决定
- 不要在未询问的情况下添加新依赖
- 不要绕过类型检查
- **`verbatimModuleSyntax: true`**：所有 type-only 导入必须用 `import type`，否则编译报错
- **不要恢复 React StrictMode**：已从 `main.tsx` 移除，原因是 StrictMode 双重调用 useEffect 会导致 IndexedDB 初始化竞态，产生重复账户
- **凯利公式不做下限 clamp**：`kelly.ts` 返回原始负值，`KellyResultBox` 负责展示"不建议入场"警告
- **`noUnusedLocals / noUnusedParameters`** 已设为 `false`，不要改回 `true`（会产生大量 false positive）

---

## 常用命令

```bash
# 启动开发服务器
npm run dev

# 类型检查
npx tsc --noEmit

# 构建
npm run build

# 预览构建产物
npm run preview
```

---

## 注意事项

- 不要提交 secrets、API key、`.env` 到仓库
- 修改 Dexie schema（`db.ts`）时必须升级 `version` 号并提供迁移逻辑，否则已有用户数据会报错
- `accountStore.loadAll()` 有防双重初始化 guard，不要轻易修改其执行顺序
- 图表组件使用 Chart.js 全局注册（`ChartJS.register(...)`），同一类型的图表共享注册，新增图表类型时注意不要重复注册
- CSS 主题通过 `globals.css` 的 `:root` CSS 变量统一管理，硬编码颜色值只允许出现在 `globals.css` 中，组件内一律使用 `var(--xxx)`
