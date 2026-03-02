/**
 * 阶段相关 API 路由
 */

const express = require('express');
const router = express.Router();
const { callDeepSeekJSON } = require('../services/deepseek');
const methodsPrompt = require('../prompts/methods');
const decomposePrompt = require('../prompts/decompose');
const materialPrompt = require('../prompts/material');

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

// POST /api/stage/material/explain - 第一段：知识讲解+关键概念
router.post('/material/explain', async (req, res) => {
    try {
        const { goal, stagePath, stageInfo, stepInfo } = req.body;
        if (!goal || !stageInfo || !stepInfo) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = materialPrompt.buildExplainMessage(goal, stagePath, stageInfo, stepInfo);
        const result = await callDeepSeekJSON(materialPrompt.EXPLAIN_SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成知识讲解失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/stage/material/examples - 第二段：示例
router.post('/material/examples', async (req, res) => {
    try {
        const { goal, stageInfo, stepInfo, explanation } = req.body;
        if (!goal || !stageInfo || !stepInfo) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = materialPrompt.buildExamplesMessage(goal, stageInfo, stepInfo, explanation || '');
        const result = await callDeepSeekJSON(materialPrompt.EXAMPLES_SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成示例失败:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/stage/material/exercises - 第三段：练习题+总结
router.post('/material/exercises', async (req, res) => {
    try {
        const { goal, stageInfo, stepInfo, explanation } = req.body;
        if (!goal || !stageInfo || !stepInfo) {
            return res.status(400).json({ error: '缺少必要参数' });
        }

        const userMsg = materialPrompt.buildExercisesMessage(goal, stageInfo, stepInfo, explanation || '');
        const result = await callDeepSeekJSON(materialPrompt.EXERCISES_SYSTEM_PROMPT, userMsg);
        res.json(result);
    } catch (err) {
        console.error('生成练习题失败:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
