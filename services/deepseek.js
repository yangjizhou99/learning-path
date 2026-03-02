/**
 * DeepSeek API 统一封装
 * 使用 OpenAI 兼容接口调用 DeepSeek
 */

const DEEPSEEK_BASE_URL = 'https://api.deepseek.com';
const MODEL = 'deepseek-chat';

/**
 * 调用 DeepSeek API
 * @param {string} systemPrompt - 系统提示词
 * @param {string} userMessage - 用户消息
 * @param {boolean} jsonMode - 是否要求 JSON 格式输出
 * @returns {Promise<string>} AI 返回的内容
 */
async function callDeepSeek(systemPrompt, userMessage, jsonMode = false) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    throw new Error('请在 .env 文件中配置 DEEPSEEK_API_KEY');
  }

  const body = {
    model: MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage }
    ],
    temperature: 0.7,
    max_tokens: 4096
  };

  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(`${DEEPSEEK_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`DeepSeek API 调用失败 (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * 调用 DeepSeek 并解析 JSON 返回
 * @param {string} systemPrompt
 * @param {string} userMessage
 * @returns {Promise<object>} 解析后的 JSON 对象
 */
async function callDeepSeekJSON(systemPrompt, userMessage) {
  const raw = await callDeepSeek(systemPrompt, userMessage, true);
  try {
    return JSON.parse(raw);
  } catch (e) {
    // 尝试提取 JSON 块
    const match = raw.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) {
      return JSON.parse(match[1]);
    }
    // 尝试找到第一个 { 或 [
    const start = raw.search(/[\[{]/);
    const end = raw.lastIndexOf(raw[start] === '[' ? ']' : '}');
    if (start !== -1 && end !== -1) {
      return JSON.parse(raw.slice(start, end + 1));
    }
    throw new Error('无法解析 AI 返回的 JSON: ' + raw.substring(0, 200));
  }
}

module.exports = { callDeepSeek, callDeepSeekJSON };
