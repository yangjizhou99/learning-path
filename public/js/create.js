/**
 * 创建页逻辑 — 三步向导
 */

let currentStep = 1;
let goalTitle = '';
let goalDesc = '';
let questions = [];
let qaPairs = [];
let currentOutline = null;

document.addEventListener('DOMContentLoaded', () => {
    // 步骤 1 => 2
    document.getElementById('step1Next').addEventListener('click', handleStep1);
    // 步骤 2 => 3
    document.getElementById('step2Back').addEventListener('click', () => goToStep(1));
    document.getElementById('step2Next').addEventListener('click', handleStep2);
    // 步骤 3 操作
    document.getElementById('regenerateBtn').addEventListener('click', handleRegenerate);
    document.getElementById('applyFeedbackBtn').addEventListener('click', handleApplyFeedback);
    document.getElementById('confirmOutlineBtn').addEventListener('click', handleConfirm);
});

function goToStep(step) {
    currentStep = step;
    document.querySelectorAll('.step-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`step${step}`).classList.remove('hidden');

    document.querySelectorAll('.step-item').forEach(el => {
        const s = parseInt(el.dataset.step);
        el.classList.toggle('active', s === step);
        el.classList.toggle('done', s < step);
    });
}

// ========== 步骤1：输入目标 => 生成问题 ==========
async function handleStep1() {
    goalTitle = document.getElementById('goalTitle').value.trim();
    goalDesc = document.getElementById('goalDesc').value.trim();

    if (!goalTitle) {
        showToast('请输入学习目标', 'error');
        return;
    }

    showLoading('AI 正在分析你的学习目标...');
    try {
        const res = await apiCall('/api/goal/questions', {
            goal: goalTitle,
            description: goalDesc
        });
        questions = res.questions || [];
        if (!questions.length) throw new Error('未生成问题');
        renderQuestions();
        goToStep(2);
    } catch (err) {
        showToast('生成问题失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function renderQuestions() {
    const container = document.getElementById('questionsContainer');
    container.innerHTML = questions.map((q, i) => `
    <div class="form-group">
      <label class="form-label">问题 ${i + 1}：${escapeHtml(q)}</label>
      <textarea class="form-textarea" id="answer_${i}" placeholder="请输入你的回答" style="min-height:70px"></textarea>
    </div>
  `).join('');
}

// ========== 步骤2：回答问题 => 生成大纲 ==========
async function handleStep2() {
    qaPairs = questions.map((q, i) => ({
        question: q,
        answer: document.getElementById(`answer_${i}`).value.trim()
    }));

    const unanswered = qaPairs.filter(p => !p.answer);
    if (unanswered.length > 0) {
        showToast('请回答所有问题', 'error');
        return;
    }

    showLoading('AI 正在生成学习大纲...');
    try {
        const res = await apiCall('/api/goal/outline', {
            goal: goalTitle,
            description: goalDesc,
            qaPairs
        });
        currentOutline = res;
        renderOutline();
        goToStep(3);
    } catch (err) {
        showToast('生成大纲失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function renderOutline() {
    const container = document.getElementById('outlineContainer');
    const stages = currentOutline.stages || [];
    container.innerHTML = stages.map((s, i) => `
    <div class="glass-card" style="margin-bottom:12px">
      <div class="flex-between" style="margin-bottom:8px">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="method-step-number">${i + 1}</div>
          <strong style="font-size:0.95rem">${escapeHtml(s.title)}</strong>
        </div>
        ${s.estimatedTime ? `<span class="badge badge-todo">${escapeHtml(s.estimatedTime)}</span>` : ''}
      </div>
      <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:8px">${escapeHtml(s.description)}</p>
      ${s.overview ? `<p style="font-size:0.82rem;color:var(--text-muted)">${escapeHtml(s.overview)}</p>` : ''}
      ${s.advanceCriteria ? `<div style="margin-top:8px;font-size:0.8rem;color:var(--info)">📋 进阶条件：${escapeHtml(s.advanceCriteria)}</div>` : ''}
    </div>
  `).join('');
}

// ========== 步骤3：大纲操作 ==========
async function handleRegenerate() {
    showLoading('AI 正在重新生成大纲...');
    try {
        const res = await apiCall('/api/goal/outline', {
            goal: goalTitle,
            description: goalDesc,
            qaPairs
        });
        currentOutline = res;
        renderOutline();
        showToast('大纲已重新生成', 'success');
    } catch (err) {
        showToast('重新生成失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleApplyFeedback() {
    const feedback = document.getElementById('feedbackText').value.trim();
    if (!feedback) {
        showToast('请先输入修改意见', 'error');
        return;
    }

    showLoading('AI 正在按你的意见修改大纲...');
    try {
        const res = await apiCall('/api/goal/regenerate', {
            goal: goalTitle,
            qaPairs,
            currentOutline,
            feedback
        });
        currentOutline = res;
        renderOutline();
        document.getElementById('feedbackText').value = '';
        showToast('大纲已按意见更新', 'success');
    } catch (err) {
        showToast('修改失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function handleConfirm() {
    if (!currentOutline || !currentOutline.stages || !currentOutline.stages.length) {
        showToast('大纲为空，无法创建', 'error');
        return;
    }

    const pathData = createNewPath(goalTitle, goalDesc, qaPairs, currentOutline.stages);
    savePath(pathData);
    showToast('学习路径创建成功！', 'success');
    setTimeout(() => navigateTo('path.html', { id: pathData.id }), 500);
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
