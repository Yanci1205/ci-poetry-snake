# 《词》Tech Stack

## 1. 目标

定义首版原型和后续接入真实生成接口时采用的技术方案。

## 2. 当前策略

先做最小原型，再接真实后端。

## 3. 前端

首版采用：

- HTML
- CSS
- JavaScript
- Canvas：收集玩法
- DOM：首页、词栏、提示层、结果页

原因：

- 启动成本低
- 改动快
- 便于先验证闭环

## 4. 后端

建议首版采用：

- Node.js
- Express

最小接口：

- `POST /api/generate-poems`

## 5. 模型接入

后续采用：

- OpenAI Responses API

原则：

- API Key 仅放后端环境变量
- 前端不直连模型接口
- 输出优先使用结构化 JSON

## 6. 请求结构

建议请求字段：

- `theme`
- `baseLexicon`
- `customTerms`
- `collectedTerms`
- `duration`
- `date`

## 7. 返回结构

建议返回字段：

- `title`
- `poem`
- `used_terms`
- `adapted_terms`
- `tone`
- `card_subtitle`

## 8. 前端状态流

1. Start
2. Game
3. Loading
4. Result

## 9. 首版非目标

- 不先上框架化前端
- 不先做数据库
- 不先做账号系统
- 不先做复杂服务拆分

## 10. 后续可演进方向

- 前端迁移到 React 或其他框架
- 增加后端内容校验
- 接入持久化存储
- 增加结果卡模板系统
