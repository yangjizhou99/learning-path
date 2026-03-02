/**
 * 验证相关 API 路由
 */

const express = require('express');
const router = express.Router();
const { callDeepSeekJSON } = require('../services/deepseek');
const verifyPrompt = require('../prompts/verify');

// POST /api/verify/generate - 生成验证内容
router.post('/generate', async (req, res) => {
    try {
        const { goal, stageInfo, verifyTypes } = req.body;
        if (!goal || !stageInfo || !verifyTypes || !verifyTypes.length) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = verifyPrompt.buildGenerateMessage(goal, stageInfo, verifyTypes);
        const result = await callDeepSeekJSON(verifyPrompt.GENERATE_SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成验证内容失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/verify/evaluate - 评判验证结果
router.post('/evaluate', async (req, res) => {
    try {
        const { goal, stageInfo, verifyType, userAnswer } = req.body;
        if (!goal || !stageInfo || !verifyType || userAnswer === undefined) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = verifyPrompt.buildEvaluateMessage(goal, stageInfo, verifyType, userAnswer);
        const result = await callDeepSeekJSON(verifyPrompt.EVALUATE_SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('评判验证结果失败:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
