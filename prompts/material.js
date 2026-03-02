/**
 * Prompt 模板：为单个学习步骤分段生成学习材料
 * 拆分为3个独立请求，避免超时和生成失败
 */

// ===== 第一段：知识讲解 + 关键概念 =====
const EXPLAIN_SYSTEM_PROMPT = `你是一位经验丰富的教学内容编写专家和私人导师。你的任务是为某个学习步骤生成**详细的知识讲解和关键概念**。

核心原则：
1. 内容要详尽深入，像一本迷你教科书
2. 用通俗易懂的语言讲解，多用类比和对比
3. 覆盖：背景引入、核心概念、详细解释、对比辨析、实际应用、常见误区

要求：
- 知识讲解至少400字以上，分段讲解
- 关键术语/概念单独列出，每个都要有定义和使用例子
- 必须以 JSON 格式返回

返回格式：
{
  "explanation": "详细的知识讲解（用换行符\\n分段，覆盖背景引入、核心概念定义、详细解释、对比辨析、实际应用场景、常见误区）",
  "keyPoints": [
    {
      "term": "关键术语或概念名称",
      "definition": "准确的定义说明",
      "example": "一个具体的使用例子"
    }
  ]
}`;

function buildExplainMessage(goal, stagePath, stageInfo, stepInfo) {
  return `整体学习目标：${goal}
当前阶段路径：${stagePath}
当前阶段：${stageInfo.title} — ${stageInfo.description}

当前学习步骤：
- 标题：${stepInfo.title}
- 描述：${stepInfo.description}
${stepInfo.practice ? `- 练习要求：${stepInfo.practice}` : ''}
${stepInfo.tips ? `- 提示：${stepInfo.tips}` : ''}

请为这个步骤生成详尽的知识讲解和关键概念列表。内容要足够详细，让用户仅靠阅读就能理解全部知识点。`;
}

// ===== 第二段：示例 =====
const EXAMPLES_SYSTEM_PROMPT = `你是一位教学示例编写专家。你的任务是为某个学习步骤生成**丰富、具体的示例**，帮助用户从不同角度理解知识点。

核心原则：
1. 示例要丰富多样，覆盖不同场景
2. 每个示例要有完整语境，不是简单列举
3. 示例要从简单到复杂递进

要求：
- 生成3-5个不同场景的示例
- 每个示例要包含场景说明、具体用法、为什么这样用
- 必须以 JSON 格式返回

返回格式：
{
  "examples": [
    {
      "title": "示例场景标题",
      "content": "完整的示例内容（包括语境说明、具体用法演示、对比说明等，每个示例3-5句话以上）"
    }
  ]
}`;

function buildExamplesMessage(goal, stageInfo, stepInfo, explanation) {
  return `整体学习目标：${goal}
当前阶段：${stageInfo.title}
当前步骤：${stepInfo.title} — ${stepInfo.description}

已生成的知识讲解摘要：
${explanation.substring(0, 300)}...

请基于这个步骤的内容，生成3-5个不同场景的丰富示例。每个示例要有完整语境和详细说明。`;
}

// ===== 第三段：练习题 + 总结 =====
const EXERCISES_SYSTEM_PROMPT = `你是一位教学评估专家。你的任务是为某个学习步骤生成**选择题练习和学习总结**。

核心原则：
1. 练习题以选择题为主，从简单到复杂递进
2. 每道题的解析要详细，说明对错原因
3. 总结要概括核心要点

要求：
- 生成4-6道选择题，难度递进
- 每道题要有详细解析
- 总结要3-5句话
- 必须以 JSON 格式返回

返回格式：
{
  "exercises": [
    {
      "type": "choice",
      "question": "题目",
      "options": ["A. 选项一", "B. 选项二", "C. 选项三", "D. 选项四"],
      "answer": "A",
      "explanation": "详细的答案解析"
    }
  ],
  "summary": "3-5句话总结本步骤的核心要点和学习建议"
}`;

function buildExercisesMessage(goal, stageInfo, stepInfo, explanation) {
  return `整体学习目标：${goal}
当前阶段：${stageInfo.title}
当前步骤：${stepInfo.title} — ${stepInfo.description}

已生成的知识讲解摘要：
${explanation.substring(0, 300)}...

请基于这个步骤的内容，生成4-6道从简单到复杂的选择题，以及3-5句话的总结。`;
}

module.exports = {
  EXPLAIN_SYSTEM_PROMPT, buildExplainMessage,
  EXAMPLES_SYSTEM_PROMPT, buildExamplesMessage,
  EXERCISES_SYSTEM_PROMPT, buildExercisesMessage
};
