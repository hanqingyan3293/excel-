// ============================================================
// 提示词标签管理器 - 渲染 & 交互模块
// ============================================================

const App = {
  /** 当前筛选状态 */
  state: {
    activeTag: "all",
    searchKeyword: ""
  },

  /** DOM 引用 */
  els: {},

  /** 初始化：缓存 DOM、绑定事件、首次渲染 */
  init() {
    this.els = {
      cardList: document.getElementById("cardList"),
      tagList: document.getElementById("tagList"),
      searchInput: document.getElementById("searchInput"),
      addBtn: document.getElementById("addBtn")
    };

    this.bindEvents();
    this.render();
  },

  /** 绑定事件 */
  bindEvents() {
    // 搜索输入
    this.els.searchInput.addEventListener("input", (e) => {
      this.state.searchKeyword = e.target.value.trim();
      this.render();
    });

    // 添加按钮（占位，Step 6 实现）
    this.els.addBtn.addEventListener("click", () => {
      // Step 6 将在此处打开弹窗
    });
  },

  /** 主渲染入口 */
  render() {
    this.renderTagBar();
    this.renderCardList();
  },

  // ── 标签栏 ──

  renderTagBar() {
    const tags = DataStore.getAllTags();
    const { activeTag } = this.state;

    // "全部"按钮
    let html = `<button class="tag-filter${activeTag === "all" ? " active" : ""}" data-tag="all">全部</button>`;

    // 动态标签
    tags.forEach((tag) => {
      const active = activeTag === tag ? " active" : "";
      html += `<button class="tag-filter${active}" data-tag="${this.escapeHtml(tag)}">${this.escapeHtml(tag)}</button>`;
    });

    this.els.tagList.innerHTML = html;

    // 绑定标签点击事件（事件委托）
    this.els.tagList.querySelectorAll(".tag-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.activeTag = btn.dataset.tag;
        this.render();
      });
    });
  },

  // ── 卡片列表 ──

  renderCardList() {
    let prompts = DataStore.getAll();
    const { activeTag, searchKeyword } = this.state;

    // 标签筛选
    if (activeTag !== "all") {
      prompts = prompts.filter((p) => p.tags.includes(activeTag));
    }

    // 关键词搜索（匹配标题和内容）
    if (searchKeyword) {
      const kw = searchKeyword.toLowerCase();
      prompts = prompts.filter(
        (p) =>
          p.title.toLowerCase().includes(kw) ||
          p.content.toLowerCase().includes(kw)
      );
    }

    if (prompts.length === 0) {
      this.renderEmptyState();
      return;
    }

    const cards = prompts.map((p) => this.buildCard(p)).join("");
    this.els.cardList.innerHTML = cards;
  },

  /** 构建单张卡片 HTML */
  buildCard(p) {
    const tagsHtml = p.tags
      .map((t) => `<span class="prompt-card-tag">${this.escapeHtml(t)}</span>`)
      .join("");

    return `
      <div class="prompt-card" data-id="${p.id}">
        <div class="prompt-card-header">
          <span class="prompt-card-title">${this.escapeHtml(p.title)}</span>
        </div>
        <div class="prompt-card-content">${this.escapeHtml(p.content)}</div>
        <div class="prompt-card-footer">
          <div class="prompt-card-tags">${tagsHtml}</div>
          <div class="prompt-card-actions">
            <button class="btn-icon btn-edit" data-id="${p.id}" title="编辑">✏️</button>
            <button class="btn-icon btn-copy" data-id="${p.id}" title="复制">📋</button>
            <button class="btn-icon danger btn-delete" data-id="${p.id}" title="删除">🗑️</button>
          </div>
        </div>
      </div>
    `;
  },

  /** 空状态 */
  renderEmptyState() {
    this.els.cardList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <div class="empty-state-text">
          ${this.state.searchKeyword ? "没有找到匹配的提示词" : "还没有提示词，点击上方按钮添加第一个"}
        </div>
      </div>
    `;
  },

  /** 防 XSS 转义 */
  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }
};

// ===== 页面加载后启动 =====
document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
