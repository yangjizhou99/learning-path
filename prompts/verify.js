/**
 * Prompt 模板：生成验证内容 & 评判结果
 */

const GENERATE_SYSTEM_PROMPT = `你是一位严格但公正的学习评估专家。你的任务是为学习阶段生成验证内容，帮助用户确认是否真正掌握了该阶段的内容。

验证方式说明：
- self-check（自我确认）：生成一个具体的检查清单，每一项都是可以明确判断"是/否"的条件
- quiz（选择题/判断题）：生成题目和选项，以及正确答案
- practice（实操题）：生成一个需要动手完成的任务，并说明评判标准
- criteria（条件核对）：生成精确的通过条件列表，每个条件都是具体可衡量的

要求：
- 验证内容要与阶段学习目标紧密相关
- 标准要精确、可判断，不能模糊
- 必须以 JSON 格式返回

返回格式：
{
  "verification": {
    "selfCheck": [
      { "item": "检查项描述", "detail": "如何判断是否达标" }
    ],
    "quiz": [
      {
        "question": "题目",
        "type": "choice | truefalse",
        "options": ["A. 选项", "B. 选项", "C. 选项", "D. 选项"],
        "answer": "正确答案（如 A）",
        "explanation": "解析"
      }
    ],
    "practice": {
      "task": "实操任务描述",
      "requirements": ["具体要求1", "具体要求2"],
      "evaluationCriteria": "评判标准"
    },
    "criteria": [
      { "condition": "条件描述", "how_to_verify": "如何验证这个条件" }
    ]
  }
}

注意：只生成用户选择的验证方式对应的字段，未选择的字段不需要生成。`;

function buildGenerateMessage(goal, stageInfo, verifyTypes) {
    return `整体学习目标：${goal}

当前阶段信息：
- 标题：${stageInfo.title}
- 描述：${stageInfo.description}
- 进阶条件：${stageInfo.advanceCriteria || '无'}

用户选择的验证方式：${verifyTypes.join('、')}

请为这个阶段生成对应的验证内容。只生成用户选择的验证方式。`;
}

const EVALUATE_SYSTEM_PROMPT = `你是一位严格但公正的学习评估专家。你需要根据用户提交的验证答案，判断用户是否通过了该阶段的验证。

要求：
- 给出明确的通过/未通过判断
- 提供具体的反馈和建议
- 如果未通过，指出不足之处和改进方向
- 评分（0-100）
- 必须以 JSON 格式返回

返回格式：
{
  "passed": true/false,
  "score": 85,
  "feedback": "总体评价",
  "details": "具体的分析和建议",
  "improvements": ["改进建议1", "改进建议2"]
}`;

function buildEvaluateMessage(goal, stageInfo, verifyType, userAnswer) {
    return `整体学习目标：${goal}

当前阶段信息：
- 标题：${stageInfo.title}
- 描述：${stageInfo.description}

验证方式：${verifyType}
用户提交的答案/结果：
${JSON.stringify(userAnswer, null, 2)}

请评判用户是否通过了这个阶段的验证。`;
}

module.exports = {
    GENERATE_SYSTEM_PROMPT,
    buildGenerateMessage,
    EVALUATE_SYSTEM_PROMPT,
    buildEvaluateMessage
};
