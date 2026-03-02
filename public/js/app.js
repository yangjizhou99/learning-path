/**
 * 全局工具函数 & LocalStorage 管理
 */

const STORAGE_KEY = 'learning_paths';

// ============ UUID 生成 ============
function generateId() {
    return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
        Math.floor(Math.random() * 16).toString(16)
    );
}

// ============ LocalStorage 操作 ============
function getAllPaths() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

function savePaths(paths) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(paths));
}

function getPath(id) {
    return getAllPaths().find(p => p.id === id) || null;
}

function savePath(pathData) {
    const paths = getAllPaths();
    const idx = paths.findIndex(p => p.id === pathData.id);
    pathData.updatedAt = Date.now();
    if (idx >= 0) {
        paths[idx] = pathData;
    } else {
        paths.unshift(pathData);
    }
    savePaths(paths);
}

function deletePath(id) {
    const paths = getAllPaths().filter(p => p.id !== id);
    savePaths(paths);
}

function createNewPath(title, description, qaPairs, stages) {
    return {
        id: generateId(),
        title,
        description,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        qaPairs,
        stages: stages.map((s, i) => ({
            id: generateId(),
            title: s.title,
            description: s.description,
            overview: s.overview || '',
            advanceCriteria: s.advanceCriteria || '',
            estimatedTime: s.estimatedTime || '',
            order: i,
            status: 'todo',
            methods: null,
            verification: { types: [], content: null, result: null },
            children: []
        }))
    };
}

// ============ 阶段操作 ============

/** 递归查找阶段 */
function findStage(stages, stageId) {
    for (const s of stages) {
        if (s.id === stageId) return s;
        if (s.children.length) {
            const found = findStage(s.children, stageId);
            if (found) return found;
        }
    }
    return null;
}

/** 获取阶段路径文字 */
function getStagePath(stages, stageId, prefix = '') {
    for (const s of stages) {
        const path = prefix ? `${prefix} > ${s.title}` : s.title;
        if (s.id === stageId) return path;
        if (s.children.length) {
            const found = getStagePath(s.children, stageId, path);
            if (found) return found;
        }
    }
    return null;
}

/** 计算进度 */
function calcProgress(stages) {
    let total = 0;
    let done = 0;
    function count(list) {
        for (const s of list) {
            if (s.children.length) {
                count(s.children);
            } else {
                total++;
                if (s.status === 'done') done++;
            }
        }
    }
    count(stages);
    return total === 0 ? 0 : Math.round((done / total) * 100);
}

// ============ API 调用 ============
async function apiCall(url, body) {
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '请求失败' }));
        throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
}

// ============ UI 辅助 ============
function showLoading(text = 'AI 正在思考中...') {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `<div class="loading-spinner"></div><div class="loading-text">${text}</div>`;
        document.body.appendChild(overlay);
    } else {
        overlay.querySelector('.loading-text').textContent = text;
    }
    overlay.classList.add('active');
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.classList.remove('active');
}

function showToast(message, type = 'info') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getStatusIcon(status) {
    switch (status) {
        case 'done': return '✅';
        case 'in-progress': return '🔵';
        default: return '⬜';
    }
}

function getStatusBadge(status) {
    const map = {
        'todo': '<span class="badge badge-todo">未开始</span>',
        'in-progress': '<span class="badge badge-progress">进行中</span>',
        'done': '<span class="badge badge-done">已完成</span>'
    };
    return map[status] || map['todo'];
}

function formatDate(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ============ URL 参数 ============
function getParam(key) {
    return new URLSearchParams(window.location.search).get(key);
}

function navigateTo(page, params = {}) {
    const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    window.location.href = qs ? `${page}?${qs}` : page;
}

// ============ 导出 JSON ============
function exportPath(pathData) {
    const blob = new Blob([JSON.stringify(pathData, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `学习路径_${pathData.title}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
}

function importPathFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                if (!data.id || !data.title || !data.stages) {
                    reject(new Error('无效的学习路径文件'));
                    return;
                }
                savePath(data);
                resolve(data);
            } catch (e) {
                reject(new Error('文件解析失败'));
            }
        };
        reader.onerror = () => reject(new Error('文件读取失败'));
        reader.readAsText(file);
    });
}
