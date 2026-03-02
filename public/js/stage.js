/**
 * 阶段学习页逻辑
 */

let pathData = null;
let stageData = null;

document.addEventListener('DOMContentLoaded', () => {
    const pathId = getParam('pathId');
    const stageId = getParam('stageId');

    if (!pathId || !stageId) {
        showToast('参数错误', 'error');
        return navigateTo('index.html');
    }

    pathData = getPath(pathId);
    if (!pathData) {
        showToast('路径不存在', 'error');
        return navigateTo('index.html');
    }

    stageData = findStage(pathData.stages, stageId);
    if (!stageData) {
        showToast('阶段不存在', 'error');
        return navigateTo('path.html', { id: pathId });
    }

    // 标记为进行中
    if (stageData.status === 'todo') {
        stageData.status = 'in-progress';
        savePath(pathData);
    }

    document.getElementById('backBtn').onclick = () => navigateTo('path.html', { id: pathId });
    document.getElementById('decomposeSubmit').addEventListener('click', handleDecompose);

    renderHeader();

    // 如果有子阶段，显示子阶段列表
    if (stageData.children && stageData.children.length > 0) {
        renderChildren();
    } else if (stageData.methods) {
        renderMethods(stageData.methods);
    } else {
        loadMethods();
    }
});

function renderHeader() {
    const stagePath = getStagePath(pathData.stages, stageData.id);
    const el = document.getElementById('stageHeader');
    el.innerHTML = `
    <div class="glass-card mb-24">
      <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px">📍 ${escapeHtml(stagePath)}</div>
      <h2 style="font-size:1.2rem;font-weight:600;margin-bottom:8px">${escapeHtml(stageData.title)}</h2>
      <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:12px">${escapeHtml(stageData.description)}</p>
      ${stageData.advanceCriteria ? `<div style="font-size:0.82rem;color:var(--info);padding:10px;background:var(--info-bg);border-radius:var(--radius-sm)">📋 进阶条件：${escapeHtml(stageData.advanceCriteria)}</div>` : ''}
    </div>`;
}

async function loadMethods() {
    showLoading('AI 正在生成学习方法...');
    try {
        const stagePath = getStagePath(pathData.stages, stageData.id);
        const res = await apiCall('/api/stage/methods', {
            goal: pathData.title,
            stagePath,
            stageInfo: {
                title: stageData.title,
                description: stageData.description,
                advanceCriteria: stageData.advanceCriteria
            }
        });

        stageData.methods = res.methods || res;
        savePath(pathData);
        renderMethods(stageData.methods);
    } catch (err) {
        showToast('生成学习方法失败: ' + err.message, 'error');
        document.getElementById('methodsSection').innerHTML = `
      <div class="glass-card text-center">
        <p style="color:var(--text-muted);margin-bottom:16px">加载失败</p>
        <button class="btn btn-primary" onclick="loadMethods()">重试</button>
      </div>`;
    } finally {
        hideLoading();
    }
}

function renderMethods(methods) {
    const el = document.getElementById('methodsSection');
    const steps = methods.steps || [];

    let html = '<h3 class="section-title">📖 学习方法</h3>';

    // 步骤列表
    steps.forEach((step, i) => {
        html += `
      <div class="method-step">
        <div class="method-step-header">
          <div class="method-step-number">${i + 1}</div>
          <div class="method-step-title">${escapeHtml(step.title)}</div>
        </div>
        <div class="method-step-body">
          <p>${escapeHtml(step.description)}</p>
          ${step.practice ? `<p style="margin-top:8px"><strong>🏋️ 练习：</strong>${escapeHtml(step.practice)}</p>` : ''}
          ${step.tips ? `<p style="margin-top:6px"><strong>💡 提示：</strong>${escapeHtml(step.tips)}</p>` : ''}
        </div>
      </div>`;
    });

    // 额外信息
    if (methods.resources) {
        html += `<div class="glass-card mt-16"><strong>📚 推荐资源：</strong><p style="margin-top:6px;color:var(--text-secondary);font-size:0.88rem">${escapeHtml(methods.resources)}</p></div>`;
    }
    if (methods.commonMistakes) {
        html += `<div class="glass-card mt-16"><strong>⚠️ 常见错误：</strong><p style="margin-top:6px;color:var(--text-secondary);font-size:0.88rem">${escapeHtml(methods.commonMistakes)}</p></div>`;
    }

    // 操作按钮
    html += `
    <div class="btn-group mt-24">
      <button class="btn btn-secondary" onclick="openDecompose()">🔽 分解此阶段</button>
      <button class="btn btn-success" onclick="goVerify()" style="flex:1">✅ 申请验证</button>
    </div>`;

    el.innerHTML = html;
}

function renderChildren() {
    const el = document.getElementById('methodsSection');
    let html = '<h3 class="section-title">📂 子阶段列表</h3>';

    stageData.children.forEach(child => {
        const icon = getStatusIcon(child.status);
        html += `
      <div class="glass-card" style="cursor:pointer;margin-bottom:8px" onclick="navigateTo('stage.html',{pathId:'${pathData.id}',stageId:'${child.id}'})">
        <div style="display:flex;align-items:center;gap:12px">
          <span style="font-size:1.2rem">${icon}</span>
          <div style="flex:1">
            <div style="font-weight:500;margin-bottom:2px">${escapeHtml(child.title)}</div>
            <div style="font-size:0.82rem;color:var(--text-secondary)">${escapeHtml(child.description)}</div>
          </div>
          ${getStatusBadge(child.status)}
        </div>
      </div>`;
    });

    // 如果所有子阶段都完成，显示标记父阶段完成的按钮
    const allDone = stageData.children.every(c => c.status === 'done');
    if (allDone && stageData.status !== 'done') {
        html += `<button class="btn btn-success mt-16" style="width:100%" onclick="markStageDone()">🎉 所有子阶段已完成，标记此阶段完成</button>`;
    }

    el.innerHTML = html;
}

function markStageDone() {
    stageData.status = 'done';
    savePath(pathData);
    showToast('阶段已标记为完成！', 'success');
    renderChildren();
}

// ========== 分解 ==========
function openDecompose() {
    document.getElementById('decomposeModal').classList.add('active');
}

function closeModal() {
    document.getElementById('decomposeModal').classList.remove('active');
}

async function handleDecompose() {
    const userRequest = document.getElementById('decomposeInput').value.trim();
    if (!userRequest) {
        showToast('请描述你希望如何分解', 'error');
        return;
    }

    closeModal();
    showLoading('AI 正在分解阶段...');
    try {
        const stagePath = getStagePath(pathData.stages, stageData.id);
        const res = await apiCall('/api/stage/decompose', {
            goal: pathData.title,
            stagePath,
            stageInfo: {
                title: stageData.title,
                description: stageData.description
            },
            userRequest
        });

        const subStages = res.subStages || [];
        if (!subStages.length) throw new Error('未生成子阶段');

        // 添加子阶段到当前阶段
        stageData.children = subStages.map((s, i) => ({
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
        }));

        // 清除原来的方法（因为已分解）
        stageData.methods = null;
        savePath(pathData);

        showToast('阶段已分解为 ' + subStages.length + ' 个子阶段', 'success');
        renderChildren();
    } catch (err) {
        showToast('分解失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function goVerify() {
    navigateTo('verify.html', { pathId: pathData.id, stageId: stageData.id });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
