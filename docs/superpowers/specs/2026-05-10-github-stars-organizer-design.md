# GitHub Stars Organizer Design

- Date: 2026-05-10
- Project: GitHub Star/收藏仓库整理（CLI）
- Status: Approved

## 1. Goal

构建一个命令行工具，自动拉取用户 GitHub Stars 仓库，基于 `topics + description` 进行分类，并输出：

- 人类可读的 Markdown 报告
- 程序可处理的 JSON 结果

同时支持可选 AI 概述生成（可关闭，默认关闭），在失败时自动降级，不影响主流程。

## 2. Scope

### In Scope (V1)

- 使用 GitHub Personal Access Token 认证
- 拉取全部 Stars（分页）
- 按规则进行自动分类
- 生成 Markdown + JSON 两种输出
- 每个项目包含 `summary` 内容概述
- 可选 AI 概述（带数量上限、缓存、降级）

### Out of Scope (V1)

- Web 可视化界面
- 自动修改 GitHub 仓库元数据
- 多账号统一管理后台

## 3. CLI Shape

建议命令：

1. `stars-organizer sync`
2. `stars-organizer sync --username <name>`
3. `stars-organizer sync --rules <path>`
4. `stars-organizer sync --dry-run`
5. `stars-organizer init-rules`

AI 概述相关参数：

- `--ai-summary`：启用 AI 概述（默认关闭）
- `--ai-max <N>`：本次最多生成 N 条 AI 概述

## 4. Proposed Project Structure

- `src/cli.ts`：命令入口
- `src/github.ts`：GitHub API 拉取与分页
- `src/classifier.ts`：分类逻辑与打分
- `src/rules/default-rules.json`：默认分类规则
- `src/output/markdown.ts`：Markdown 报告输出
- `src/output/json.ts`：JSON 输出
- `src/types.ts`：类型定义
- `data/cache-stars.json`：调试缓存（可选）
- `reports/stars-report.md`：报告输出
- `reports/stars-report.json`：结构化输出

## 5. Classification Design

### 5.1 Rule Schema

每个分类建议包含：

- `name`
- `topicKeywords`
- `descKeywords`
- `topicWeight`
- `descWeight`
- `excludeKeywords`

### 5.2 Scoring

1. 文本标准化（小写、去噪声标点）
2. 逐分类计算分数：
- 命中 topic: `+topicWeight`
- 命中 description 关键词: `+descWeight`
- 命中排除词: `-penalty`
3. 选最高分为主分类
4. 并列时按可配置优先级决策
5. 低于阈值归类 `uncategorized`

### 5.3 Explainability

每个仓库保留：

- `matchedTopics`
- `matchedDescKeywords`
- `scoreBreakdown`
- `finalCategory`

## 6. Summary Generation

### 6.1 Default Summary (No AI)

- 优先使用仓库 `description`
- 若为空或过短，则用 `topics + language + repo name` 生成一行概述
- 做长度限制，保证可读性

### 6.2 Optional AI Summary

- 通过 `--ai-summary` 启用
- 仅对描述为空/过短或目标集合生成
- `--ai-max` 控制成本
- 已生成内容本地缓存，避免重复调用
- 调用失败自动回退默认概述

## 7. Output Contracts

### 7.1 JSON

顶层字段建议：

- `generatedAt`
- `username`
- `totalStarred`
- `categories`
- `uncategorized`
- `summary`

每个仓库建议字段：

- `name`, `fullName`, `url`, `description`, `topics`, `language`, `stars`
- `summary`
- `finalCategory`, `scoreBreakdown`, `matchedTopics`, `matchedDescKeywords`

### 7.2 Markdown

章节建议：

1. 概览（总数、已分类、未分类、覆盖率）
2. 分类统计表
3. 分类别仓库清单（含概述与命中信息）
4. 未分类清单
5. 规则改进建议（高频词提示）

## 8. Error Handling

1. GitHub 限流/网络失败：指数退避重试，提示等待
2. Token 无效：明确报错并终止
3. 单仓库异常：跳过并记录
4. AI 失败：降级默认概述
5. 文件写入失败：保留结果并提示路径/权限问题

## 9. Test Strategy

1. 单元测试
- 分类打分
- 并列冲突
- 阈值归类
- 排除词规则
- 概述生成与降级

2. 集成测试
- 模拟 GitHub 分页响应
- 验证全流程输出 JSON + Markdown

3. 回归样本
- 固定样本仓库集，比较规则改动前后结果

## 10. Milestones

1. M1：CLI 骨架 + GitHub 拉取 + 基础输出
2. M2：规则分类器 + 可解释打分
3. M3：可选 AI 概述 + 缓存 + 成本控制
4. M4：测试补齐 + 文档 + 首个可用版本发布

## 11. Acceptance Criteria (V1)

- 可通过一条命令完成 Stars 拉取、分类与双格式输出
- 分类结果包含可解释打分信息
- 每个仓库都有可读概述（默认或 AI）
- AI 开关关闭时流程仍完整可用
- 异常情况下有可理解报错且不会无提示失败

## 12. Next Step

基于本设计进入 implementation planning，并拆解为可执行任务列表与优先级。
