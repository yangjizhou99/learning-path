/**
 * 学习路径 — Express 服务器入口
 */

require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

// 中间件
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// API 路由
app.use('/api/goal', require('./routes/goal'));
app.use('/api/stage', require('./routes/stage'));
app.use('/api/verify', require('./routes/verify'));

// SPA 回退 — 所有非 API 路由返回 index.html
app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
    } else {
        next();
    }
});

app.listen(PORT, () => {
    console.log(`✅ 学习路径服务器已启动: http://localhost:${PORT}`);
});
