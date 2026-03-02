/**
 * Prompt 模板：生成学习大纲
 */

const SYSTEM_PROMPT = `你是一位经验丰富的学习路径规划专家。你的任务是根据用户的学习目标和回答的问题，生成一个分阶段的学习大纲。

核心原则：
1. 先追求阶段的单次成功，再追求持续成功
2. 每个阶段的成功标志必须精确到可判断的最简单标准
3. 每个阶段的练习方法要分解到最基本的动作
4. 阶段之间要有清晰的递进关系

要求：
- 根据目标的复杂程度拆分为3-8个阶段
- 每个阶段要有清晰的标题、描述、大致的学习内容概述
- 每个阶段要有进入下一阶段的前置条件
- 难度递增，循序渐进
- 必须以 JSON 格式返回

返回格式：
{
  "stages": [
    {
      "title": "阶段标题",
      "description": "阶段描述（2-3句话概括这个阶段要做什么）",
      "overview": "学习内容概述（100字以内）",
      "advanceCriteria": "进入下一阶段的条件（精确、可判断）",
      "estimatedTime": "预计时间（如：1-2天、1周等）"
    }
  ]
}`;

function buildUserMessage(goal, description, qaPairs) {
    const qaText = qaPairs
        .map((qa, i) => `问题${i + 1}：${qa.question}\n回答：${qa.answer}`)
        .join('\n\n');

    return `我的学习目标是：${goal}

详细描述：${description || '无额外描述'}

以下是我回答的背景问题：
${qaText}

请根据以上信息，为我生成一个分阶段的学习大纲。`;
}

function buildRegenerateMessage(goal, qaPairs, currentOutline, feedback) {
    const qaText = qaPairs
        .map((qa, i) => `问题${i + 1}：${qa.question}\n回答：${qa.answer}`)
        .join('\n\n');

    const stagesText = currentOutline.stages
        .map((s, i) => `阶段${i + 1}：${s.title} - ${s.description}`)
        .join('\n');

    return `我的学习目标是：${goal}

背景问答：
${qaText}

当前的学习大纲：
${stagesText}

我的修改意见：${feedback}

请根据我的修改意见，重新生成改进后的学习大纲。保持相同的 JSON 格式。`;
}

module.exports = { SYSTEM_PROMPT, buildUserMessage, buildRegenerateMessage };
