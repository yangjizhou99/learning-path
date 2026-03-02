/**
 * 阶段学习页逻辑
 */

let pathData = null;
let stageData = null;
let currentStepIndexForLink = -1;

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

    const confirmAddLinkBtn = document.getElementById('confirmAddLinkBtn');
    if (confirmAddLinkBtn) {
        confirmAddLinkBtn.addEventListener('click', confirmAddLink);
    }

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
        const hasMaterial = step.material;
        html += `
      <div class="method-step" id="step-${i}">
        <div class="method-step-header">
          <div class="method-step-number">${i + 1}</div>
          <div class="method-step-title">${escapeHtml(step.title)}</div>
        </div>
        <div class="method-step-body">
          <p>${escapeHtml(step.description)}</p>
          ${step.practice ? `<p style="margin-top:8px"><strong>🏋️ 练习：</strong>${escapeHtml(step.practice)}</p>` : ''}
          ${step.tips ? `<p style="margin-top:6px"><strong>💡 提示：</strong>${escapeHtml(step.tips)}</p>` : ''}
          <div style="margin-top:12px; display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${hasMaterial
                ? `<button class="btn btn-material" onclick="toggleMaterial(${i})">📚 查看学习材料 <span class="material-toggle-icon" id="toggleIcon-${i}">▼</span></button>`
                : `<button class="btn btn-material" id="genBtn-${i}" onclick="generateMaterial(${i})">📚 AI 生成材料</button>`
            }
            <button class="btn btn-secondary" onclick="openAddLinkModal(${i})" style="padding: 5px 12px; font-size: 0.82rem;">➕ 添加外部链接</button>
          </div>
          <div class="material-section ${hasMaterial ? '' : 'hidden'}" id="material-${i}">
            ${hasMaterial ? renderMaterial(step.material, i) : ''}
          </div>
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

// ========== 学习材料（分段生成） ==========
async function generateMaterial(stepIndex) {
    const btn = document.getElementById(`genBtn-${stepIndex}`);
    const step = stageData.methods.steps[stepIndex];
    const container = document.getElementById(`material-${stepIndex}`);

    // 初始化 material 对象
    if (!step.material) step.material = {};

    btn.disabled = true;
    container.classList.remove('hidden');

    const stagePath = getStagePath(pathData.stages, stageData.id);
    const basePayload = {
        goal: pathData.title,
        stagePath,
        stageInfo: { title: stageData.title, description: stageData.description },
        stepInfo: {
            title: step.title,
            description: step.description,
            practice: step.practice || '',
            tips: step.tips || ''
        }
    };

    // ---- 第1段：知识讲解 ----
    btn.innerHTML = '⏳ 生成知识讲解... (1/3)';
    container.innerHTML = '<div class="material-loading">📖 正在生成知识讲解...</div>';
    try {
        const res1 = await apiCall('/api/stage/material/explain', basePayload);
        step.material.explanation = res1.explanation;
        step.material.keyPoints = res1.keyPoints;
        savePath(pathData);
        container.innerHTML = renderMaterial(step.material, stepIndex);
    } catch (err) {
        container.innerHTML = `<div class="material-error">❌ 知识讲解生成失败：${escapeHtml(err.message)} <button class="btn btn-material" onclick="generateMaterial(${stepIndex})">🔄 重试</button></div>`;
        btn.disabled = false;
        btn.innerHTML = '📚 生成学习材料';
        return;
    }

    // ---- 第2段：示例 ----
    btn.innerHTML = '⏳ 生成示例... (2/3)';
    container.innerHTML = renderMaterial(step.material, stepIndex) + '<div class="material-loading">💡 正在生成示例...</div>';
    try {
        const res2 = await apiCall('/api/stage/material/examples', {
            ...basePayload,
            explanation: (step.material.explanation || '').substring(0, 300)
        });
        step.material.examples = res2.examples;
        savePath(pathData);
        container.innerHTML = renderMaterial(step.material, stepIndex);
    } catch (err) {
        showToast('示例生成失败，已保留已完成部分', 'error');
    }

    // ---- 第3段：练习题 ----
    btn.innerHTML = '⏳ 生成练习题... (3/3)';
    container.innerHTML = renderMaterial(step.material, stepIndex) + '<div class="material-loading">✏️ 正在生成练习题...</div>';
    try {
        const res3 = await apiCall('/api/stage/material/exercises', {
            ...basePayload,
            explanation: (step.material.explanation || '').substring(0, 300)
        });
        step.material.exercises = res3.exercises;
        step.material.summary = res3.summary;
        savePath(pathData);
        container.innerHTML = renderMaterial(step.material, stepIndex);
    } catch (err) {
        showToast('练习题生成失败，已保留已完成部分', 'error');
    }

    // 替换按钮为折叠切换
    btn.outerHTML = `<button class="btn btn-material" onclick="toggleMaterial(${stepIndex})">📚 查看学习材料 <span class="material-toggle-icon" id="toggleIcon-${stepIndex}">▲</span></button>`;
    container.innerHTML = renderMaterial(step.material, stepIndex);
}

function toggleMaterial(stepIndex) {
    const container = document.getElementById(`material-${stepIndex}`);
    const icon = document.getElementById(`toggleIcon-${stepIndex}`);
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden');
        if (icon) icon.textContent = '▲';
    } else {
        container.classList.add('hidden');
        if (icon) icon.textContent = '▼';
    }
}

function renderMaterial(material, stepIndex = -1) {
    let html = '';

    // 知识讲解
    if (material.explanation) {
        html += `
        <div class="material-block">
          <h4>📖 知识讲解</h4>
          <div class="material-text">${formatText(material.explanation)}</div>
        </div>`;
    }

    // 关键术语
    if (material.keyPoints && material.keyPoints.length) {
        html += `<div class="material-block"><h4>🔑 关键概念</h4>`;
        material.keyPoints.forEach(kp => {
            html += `
            <div class="material-keypoint">
              <div class="keypoint-term">${escapeHtml(kp.term)}</div>
              <div class="keypoint-def">${escapeHtml(kp.definition)}</div>
              ${kp.example ? `<div class="keypoint-example">例：${escapeHtml(kp.example)}</div>` : ''}
            </div>`;
        });
        html += `</div>`;
    }

    // 示例
    if (material.examples && material.examples.length) {
        html += `<div class="material-block"><h4>💡 示例</h4>`;
        material.examples.forEach(ex => {
            html += `
            <div class="material-example">
              <div class="material-example-title">${escapeHtml(ex.title)}</div>
              <div class="material-text">${formatText(ex.content)}</div>
            </div>`;
        });
        html += `</div>`;
    }

    // 练习题
    if (material.exercises && material.exercises.length) {
        html += `<div class="material-block"><h4>✏️ 练习题</h4>`;
        material.exercises.forEach((ex, i) => {
            html += `
            <div class="material-exercise">
              <div class="exercise-question">${i + 1}. ${escapeHtml(ex.question)}</div>
              <div class="exercise-options" id="exOpts-${i}">
                ${(ex.options || []).map((opt, oi) => `
                  <div class="exercise-option" onclick="checkAnswer(this, '${escapeAttr(ex.answer)}', '${escapeAttr(opt.charAt(0))}', 'exExpl-${i}')">${escapeHtml(opt)}</div>
                `).join('')}
              </div>
              <div class="exercise-explanation hidden" id="exExpl-${i}">
                <strong>解析：</strong>${escapeHtml(ex.explanation || '')}
              </div>
            </div>`;
        });
        html += `</div>`;
    }

    // 总结
    if (material.summary) {
        html += `
        <div class="material-block material-summary">
          <strong>📌 要点总结：</strong>${escapeHtml(material.summary)}
        </div>`;
    }

    // 外部链接
    if (material.links && material.links.length) {
        html += `<div class="material-block"><h4>🔗 参考链接</h4><ul style="padding-left:20px;margin-top:8px;">`;
        material.links.forEach((link, idx) => {
            html += `<li style="margin-bottom:6px;">
                <a href="${escapeAttr(link.url)}" target="_blank" style="color:var(--info);text-decoration:none;">${escapeHtml(link.title)}</a>
                ${stepIndex >= 0 ? `<span style="color:var(--error);cursor:pointer;margin-left:12px;font-size:0.8rem;" onclick="removeLink(${stepIndex}, ${idx})" title="删除">❌</span>` : ''}
            </li>`;
        });
        html += `</ul></div>`;
    }

    return html;
}

function checkAnswer(el, correctAnswer, selectedLetter, explId) {
    const parent = el.parentElement;
    // 防止重复点击
    if (parent.classList.contains('answered')) return;
    parent.classList.add('answered');

    const correct = selectedLetter.toUpperCase() === correctAnswer.toUpperCase();
    el.classList.add(correct ? 'correct' : 'wrong');

    // 高亮正确答案
    if (!correct) {
        parent.querySelectorAll('.exercise-option').forEach(opt => {
            if (opt.textContent.charAt(0).toUpperCase() === correctAnswer.toUpperCase()) {
                opt.classList.add('correct');
            }
        });
    }

    // 显示解析
    const expl = document.getElementById(explId);
    if (expl) expl.classList.remove('hidden');
}

function escapeAttr(str) {
    return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function formatText(text) {
    return escapeHtml(text).replace(/\n/g, '<br>');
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

// ========== 添加链接 ==========
function openAddLinkModal(stepIndex) {
    currentStepIndexForLink = stepIndex;
    document.getElementById('linkTitleInput').value = '';
    document.getElementById('linkUrlInput').value = '';
    document.getElementById('addLinkModal').classList.add('active');
}

function closeAddLinkModal() {
    document.getElementById('addLinkModal').classList.remove('active');
    currentStepIndexForLink = -1;
}

function confirmAddLink() {
    if (currentStepIndexForLink < 0) return;
    const title = document.getElementById('linkTitleInput').value.trim();
    const url = document.getElementById('linkUrlInput').value.trim();

    if (!title || !url) {
        showToast('标题和链接均不能为空', 'error');
        return;
    }

    // 简单验证链接
    let finalUrl = url;
    if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = 'http://' + finalUrl;
    }

    const step = stageData.methods.steps[currentStepIndexForLink];
    if (!step.material) {
        step.material = {};
    }
    if (!step.material.links) {
        step.material.links = [];
    }

    step.material.links.push({ title, url: finalUrl });
    savePath(pathData);
    showToast('链接添加成功', 'success');

    // 重新渲染方法区
    renderMethods(stageData.methods);

    // 保持该步骤的材料区展开
    const container = document.getElementById(`material-${currentStepIndexForLink}`);
    const icon = document.getElementById(`toggleIcon-${currentStepIndexForLink}`);
    container.classList.remove('hidden');
    if (icon) icon.textContent = '▲';

    closeAddLinkModal();
}

function removeLink(stepIndex, linkIndex) {
    if (confirm('确定要删除这个链接吗？')) {
        const step = stageData.methods.steps[stepIndex];
        if (step && step.material && step.material.links) {
            step.material.links.splice(linkIndex, 1);
            savePath(pathData);
            showToast('链接已删除', 'success');
            renderMethods(stageData.methods);

            // 保持展开
            const container = document.getElementById(`material-${stepIndex}`);
            const icon = document.getElementById(`toggleIcon-${stepIndex}`);
            container.classList.remove('hidden');
            if (icon) icon.textContent = '▲';
        }
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
