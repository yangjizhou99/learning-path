/**
 * 阶段相关 API 路由
 */

const express = require('express');
const router = express.Router();
const { callDeepSeekJSON } = require('../services/deepseek');
const methodsPrompt = require('../prompts/methods');
const decomposePrompt = require('../prompts/decompose');

// POST /api/stage/methods - 生成学习方法
router.post('/methods', async (req, res) => {
    try {
        const { goal, stagePath, stageInfo } = req.body;
        if (!goal || !stageInfo) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = methodsPrompt.buildUserMessage(goal, stagePath, stageInfo);
        const result = await callDeepSeekJSON(methodsPrompt.SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成学习方法失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/stage/decompose - 分解阶段
router.post('/decompose', async (req, res) => {
    try {
        const { goal, stagePath, stageInfo, userRequest } = req.body;
        if (!goal || !stageInfo || !userRequest) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = decomposePrompt.buildUserMessage(goal, stagePath, stageInfo, userRequest);
        const result = await callDeepSeekJSON(decomposePrompt.SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('分解阶段失败:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
