/**
 * 首页逻辑 — 路径列表管理
 */
document.addEventListener('DOMContentLoaded', () => {
    renderPathList();

    // 导入文件
    document.getElementById('importFile').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await importPathFromFile(file);
            showToast('导入成功！', 'success');
            renderPathList();
        } catch (err) {
            showToast(err.message, 'error');
        }
        e.target.value = '';
    });
});

function renderPathList() {
    const container = document.getElementById('pathList');
    const paths = getAllPaths();

    if (paths.length === 0) {
        container.innerHTML = `
      <div class="empty-state">
        <div class="icon">📚</div>
        <p>还没有学习路径，创建一个开始你的学习之旅吧！</p>
        <a href="create.html" class="btn btn-primary">✨ 创建第一个学习路径</a>
      </div>`;
        return;
    }

    container.innerHTML = paths.map(p => {
        const progress = calcProgress(p.stages);
        const stageCount = countAllStages(p.stages);
        return `
      <div class="glass-card" style="cursor:pointer" onclick="navigateTo('path.html', {id:'${p.id}'})">
        <div class="flex-between mb-16">
          <div>
            <h3 style="font-size:1.05rem;font-weight:600;margin-bottom:4px">${escapeHtml(p.title)}</h3>
            <span style="font-size:0.8rem;color:var(--text-muted)">${formatDate(p.createdAt)} · ${stageCount} 个阶段</span>
          </div>
          <div class="btn-group" onclick="event.stopPropagation()">
            <button class="btn btn-icon btn-secondary" title="导出" onclick="handleExport('${p.id}')">📤</button>
            <button class="btn btn-icon btn-danger" title="删除" onclick="handleDelete('${p.id}')">🗑️</button>
          </div>
        </div>
        <div class="progress-container" style="margin-bottom:0">
          <div class="progress-info">
            <span>总进度</span>
            <span>${progress}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${progress}%"></div>
          </div>
        </div>
      </div>`;
    }).join('');
}

function countAllStages(stages) {
    let count = 0;
    stages.forEach(s => {
        count++;
        if (s.children.length) count += countAllStages(s.children);
    });
    return count;
}

function handleExport(id) {
    const p = getPath(id);
    if (p) exportPath(p);
}

function handleDelete(id) {
    if (confirm('确定要删除这个学习路径吗？此操作不可撤销。')) {
        deletePath(id);
        showToast('已删除', 'info');
        renderPathList();
    }
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
