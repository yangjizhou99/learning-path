/**
 * 目标相关 API 路由
 */

const express = require('express');
const router = express.Router();
const { callDeepSeekJSON } = require('../services/deepseek');
const questionsPrompt = require('../prompts/questions');
const outlinePrompt = require('../prompts/outline');

// POST /api/goal/questions - 生成提问
router.post('/questions', async (req, res) => {
    try {
        const { goal, description } = req.body;
        if (!goal) {
            return res.status(400).json({ error: '请输入学习目标' });
        }

        const userMsg = questionsPrompt.buildUserMessage(goal, description);
        const result = await callDeepSeekJSON(questionsPrompt.SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成提问失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/goal/outline - 生成大纲
router.post('/outline', async (req, res) => {
    try {
        const { goal, description, qaPairs } = req.body;
        if (!goal || !qaPairs || !qaPairs.length) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = outlinePrompt.buildUserMessage(goal, description, qaPairs);
        const result = await callDeepSeekJSON(outlinePrompt.SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成大纲失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/goal/regenerate - 重新生成大纲
router.post('/regenerate', async (req, res) => {
    try {
        const { goal, qaPairs, currentOutline, feedback } = req.body;
        if (!goal || !feedback) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = outlinePrompt.buildRegenerateMessage(goal, qaPairs, currentOutline, feedback);
        const result = await callDeepSeekJSON(outlinePrompt.SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('重新生成大纲失败:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
