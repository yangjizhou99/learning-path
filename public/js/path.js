/**
 * 路径详情页逻辑 — 树状结构展示
 */

let pathData = null;

document.addEventListener('DOMContentLoaded', () => {
    const pathId = getParam('id');
    if (!pathId) {
        showToast('缺少路径ID', 'error');
        return navigateTo('index.html');
    }

    pathData = getPath(pathId);
    if (!pathData) {
        showToast('路径不存在', 'error');
        return navigateTo('index.html');
    }

    renderAll();
});

function renderAll() {
    renderHeader();
    renderProgress();
    renderStages();
}

function renderHeader() {
    const el = document.getElementById('pathHeader');
    el.innerHTML = `
    <header class="app-header" style="padding-top:8px">
      <h1>${escapeHtml(pathData.title)}</h1>
      ${pathData.description ? `<p>${escapeHtml(pathData.description)}</p>` : ''}
    </header>`;
}

function renderProgress() {
    const progress = calcProgress(pathData.stages);
    const el = document.getElementById('progressSection');
    el.innerHTML = `
    <div class="progress-container">
      <div class="progress-info">
        <span>总体进度</span>
        <span>${progress}%${progress === 100 ? ' 🎉' : ''}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${progress}%"></div>
      </div>
    </div>`;
}

function renderStages() {
    const el = document.getElementById('stageTree');
    el.innerHTML = `<ul class="stage-tree">${renderStageNodes(pathData.stages)}</ul>`;
}

function renderStageNodes(stages) {
    return stages.map(s => {
        const hasChildren = s.children && s.children.length > 0;
        const icon = getStatusIcon(s.status);
        return `
      <li class="stage-node">
        <div class="stage-item" onclick="handleStageClick('${s.id}')">
          <span class="stage-status">${icon}</span>
          <div class="stage-info">
            <div class="stage-title">${escapeHtml(s.title)}</div>
            <div class="stage-desc">${escapeHtml(s.description)}</div>
          </div>
          ${getStatusBadge(s.status)}
          ${hasChildren ? `<span class="stage-expand-btn expanded" onclick="event.stopPropagation();toggleChildren(this)">▶</span>` : ''}
        </div>
        ${hasChildren ? `<ul class="stage-children">${renderStageNodes(s.children)}</ul>` : ''}
      </li>`;
    }).join('');
}

function toggleChildren(btn) {
    btn.classList.toggle('expanded');
    const childrenUl = btn.closest('.stage-node').querySelector('.stage-children');
    if (childrenUl) {
        childrenUl.classList.toggle('hidden');
    }
}

function handleStageClick(stageId) {
    navigateTo('stage.html', { pathId: pathData.id, stageId });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
