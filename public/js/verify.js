/**
 * 验证页逻辑 — 多种验证方式
 */

let pathData = null;
let stageData = null;
let verifyContent = null;
let selectedTypes = [];

document.addEventListener('DOMContentLoaded', () => {
    const pathId = getParam('pathId');
    const stageId = getParam('stageId');

    if (!pathId || !stageId) {
        showToast('参数错误', 'error');
        return navigateTo('index.html');
    }

    pathData = getPath(pathId);
    stageData = pathData ? findStage(pathData.stages, stageId) : null;

    if (!pathData || !stageData) {
        showToast('数据不存在', 'error');
        return navigateTo('index.html');
    }

    document.getElementById('stageTitle').textContent = stageData.title;
    document.getElementById('backBtn').onclick = () =>
        navigateTo('stage.html', { pathId: pathData.id, stageId: stageData.id });

    document.getElementById('startVerifyBtn').addEventListener('click', handleStartVerify);
});

async function handleStartVerify() {
    const checkboxes = document.querySelectorAll('.chip-checkbox input:checked');
    selectedTypes = Array.from(checkboxes).map(cb => cb.value);

    if (!selectedTypes.length) {
        showToast('请至少选择一种验证方式', 'error');
        return;
    }

    showLoading('AI 正在生成验证内容...');
    try {
        const res = await apiCall('/api/verify/generate', {
            goal: pathData.title,
            stageInfo: {
                title: stageData.title,
                description: stageData.description,
                advanceCriteria: stageData.advanceCriteria
            },
            verifyTypes: selectedTypes
        });

        verifyContent = res.verification || res;
        stageData.verification.types = selectedTypes;
        stageData.verification.content = verifyContent;
        savePath(pathData);

        document.getElementById('selectSection').classList.add('hidden');
        renderVerifyContent();
    } catch (err) {
        showToast('生成验证内容失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function renderVerifyContent() {
    const container = document.getElementById('verifyContent');
    container.classList.remove('hidden');
    let html = '';

    // 自我确认
    if (verifyContent.selfCheck && verifyContent.selfCheck.length) {
        html += `<div class="glass-card mb-16">
      <h3 class="section-title">📋 自我确认清单</h3>
      <div id="selfCheckList">
        ${verifyContent.selfCheck.map((item, i) => `
          <div class="check-item">
            <input type="checkbox" id="sc_${i}">
            <label for="sc_${i}">
              <strong>${escapeHtml(item.item)}</strong>
              ${item.detail ? `<br><span style="font-size:0.82rem;color:var(--text-muted)">${escapeHtml(item.detail)}</span>` : ''}
            </label>
          </div>
        `).join('')}
      </div>
    </div>`;
    }

    // 选择题
    if (verifyContent.quiz && verifyContent.quiz.length) {
        html += `<div class="glass-card mb-16">
      <h3 class="section-title">📝 选择题</h3>
      ${verifyContent.quiz.map((q, qi) => `
        <div class="quiz-item" id="quiz_${qi}">
          <div class="quiz-question">${qi + 1}. ${escapeHtml(q.question)}</div>
          <div class="quiz-options">
            ${(q.options || []).map((opt, oi) => `
              <div class="quiz-option" data-quiz="${qi}" data-option="${oi}" onclick="selectQuizOption(${qi}, ${oi})">
                ${escapeHtml(opt)}
              </div>
            `).join('')}
          </div>
          <div class="quiz-explanation hidden" id="quizExp_${qi}" style="margin-top:8px;font-size:0.82rem;color:var(--text-secondary)"></div>
        </div>
      `).join('')}
    </div>`;
    }

    // 实操题
    if (verifyContent.practice) {
        const p = verifyContent.practice;
        html += `<div class="glass-card mb-16">
      <h3 class="section-title">🏋️ 实操题</h3>
      <p style="margin-bottom:12px">${escapeHtml(p.task)}</p>
      ${p.requirements ? `<div style="margin-bottom:12px">
        <strong style="font-size:0.85rem">要求：</strong>
        <ul style="padding-left:20px;margin-top:6px;font-size:0.88rem;color:var(--text-secondary)">
          ${p.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>` : ''}
      <div class="form-group">
        <label class="form-label">请描述你的完成情况</label>
        <textarea class="form-textarea" id="practiceAnswer" placeholder="描述你做了什么、结果是什么..."></textarea>
      </div>
    </div>`;
    }

    // 条件核对
    if (verifyContent.criteria && verifyContent.criteria.length) {
        html += `<div class="glass-card mb-16">
      <h3 class="section-title">🎯 条件核对</h3>
      ${verifyContent.criteria.map((c, i) => `
        <div class="check-item">
          <input type="checkbox" id="crit_${i}">
          <label for="crit_${i}">
            <strong>${escapeHtml(c.condition)}</strong>
            ${c.how_to_verify ? `<br><span style="font-size:0.82rem;color:var(--text-muted)">${escapeHtml(c.how_to_verify)}</span>` : ''}
          </label>
        </div>
      `).join('')}
    </div>`;
    }

    // 提交按钮
    html += `<button class="btn btn-primary mt-16" style="width:100%" id="submitVerifyBtn" onclick="handleSubmitVerify()">📤 提交验证</button>`;

    container.innerHTML = html;
}

// 选择题交互
const quizAnswers = {};

function selectQuizOption(quizIdx, optIdx) {
    quizAnswers[quizIdx] = optIdx;
    const options = document.querySelectorAll(`[data-quiz="${quizIdx}"]`);
    options.forEach((opt, i) => {
        opt.classList.toggle('selected', i === optIdx);
    });
}

// 提交验证
async function handleSubmitVerify() {
    // 收集所有答案
    const userAnswer = {};

    // 自我确认
    if (verifyContent.selfCheck) {
        const checks = verifyContent.selfCheck.map((_, i) =>
            document.getElementById(`sc_${i}`)?.checked || false
        );
        userAnswer.selfCheck = checks;
    }

    // 选择题
    if (verifyContent.quiz) {
        userAnswer.quiz = verifyContent.quiz.map((q, i) => ({
            question: q.question,
            selectedOption: quizAnswers[i] !== undefined ? q.options[quizAnswers[i]] : '未作答',
            correctAnswer: q.answer
        }));
    }

    // 实操题
    if (verifyContent.practice) {
        userAnswer.practice = document.getElementById('practiceAnswer')?.value || '未提交';
    }

    // 条件核对
    if (verifyContent.criteria) {
        userAnswer.criteria = verifyContent.criteria.map((_, i) =>
            document.getElementById(`crit_${i}`)?.checked || false
        );
    }

    showLoading('AI 正在评判你的验证结果...');
    try {
        const res = await apiCall('/api/verify/evaluate', {
            goal: pathData.title,
            stageInfo: {
                title: stageData.title,
                description: stageData.description
            },
            verifyType: selectedTypes.join(', '),
            userAnswer
        });

        const result = res;
        stageData.verification.result = result;

        if (result.passed) {
            stageData.status = 'done';
        }
        savePath(pathData);

        renderResult(result);
    } catch (err) {
        showToast('评判失败: ' + err.message, 'error');
    } finally {
        hideLoading();
    }
}

function renderResult(result) {
    // 显示选择题答案
    if (verifyContent.quiz) {
        verifyContent.quiz.forEach((q, i) => {
            const options = document.querySelectorAll(`[data-quiz="${i}"]`);
            const correctLetter = q.answer?.trim().charAt(0).toUpperCase();

            options.forEach((opt, oi) => {
                const optLetter = opt.textContent.trim().charAt(0).toUpperCase();
                if (optLetter === correctLetter) {
                    opt.classList.add('correct');
                } else if (opt.classList.contains('selected')) {
                    opt.classList.add('wrong');
                }
                opt.onclick = null;
                opt.style.cursor = 'default';
            });

            const exp = document.getElementById(`quizExp_${i}`);
            if (exp && q.explanation) {
                exp.textContent = '💡 ' + q.explanation;
                exp.classList.remove('hidden');
            }
        });
    }

    // 禁用提交按钮
    const submitBtn = document.getElementById('submitVerifyBtn');
    if (submitBtn) submitBtn.classList.add('hidden');

    // 结果卡片
    const section = document.getElementById('resultSection');
    section.classList.remove('hidden');
    section.innerHTML = `
    <div class="result-card ${result.passed ? 'passed' : 'failed'} mt-24">
      <div class="result-icon">${result.passed ? '🎉' : '💪'}</div>
      <div class="result-score" style="color:${result.passed ? 'var(--success)' : 'var(--error)'}">
        ${result.score !== undefined ? result.score + ' 分' : (result.passed ? '通过' : '未通过')}
      </div>
      <div class="result-feedback">${escapeHtml(result.feedback || '')}</div>
      ${result.details ? `<p style="margin-top:12px;font-size:0.85rem;color:var(--text-secondary)">${escapeHtml(result.details)}</p>` : ''}
      ${result.improvements && result.improvements.length ? `
        <div style="text-align:left;margin-top:16px">
          <strong style="font-size:0.85rem">改进建议：</strong>
          <ul style="padding-left:20px;margin-top:6px;font-size:0.85rem;color:var(--text-secondary)">
            ${result.improvements.map(imp => `<li>${escapeHtml(imp)}</li>`).join('')}
          </ul>
        </div>` : ''}
    </div>
    <div class="btn-group mt-24">
      ${!result.passed ? `<button class="btn btn-secondary" onclick="location.reload()">🔄 重新验证</button>` : ''}
      <button class="btn btn-primary" style="flex:1" onclick="navigateTo('path.html',{id:'${pathData.id}'})">
        ${result.passed ? '🎯 返回路径继续学习' : '📖 返回路径'}
      </button>
    </div>`;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
