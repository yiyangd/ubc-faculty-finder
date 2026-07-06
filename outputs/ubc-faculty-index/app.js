const statusLabels = {
  "public-signal": "public-signal",
  candidate: "candidate",
  review: "review"
};

const state = {
  people: [],
  coverage: [],
  filters: {
    search: "",
    faculty: "All",
    department: "All",
    rank: "All",
    status: "All"
  }
};

const fields = {
  search: document.querySelector("#searchInput"),
  faculty: document.querySelector("#facultyFilter"),
  department: document.querySelector("#departmentFilter"),
  rank: document.querySelector("#rankFilter"),
  status: document.querySelector("#statusFilter"),
  cards: document.querySelector("#cards"),
  stats: document.querySelector("#stats"),
  resultCount: document.querySelector("#resultCount"),
  coverage: document.querySelector("#coverageGrid"),
  reset: document.querySelector("#resetButton"),
  lastUpdated: document.querySelector("#lastUpdated")
};

fetch("data/faculty.json")
  .then((response) => response.json())
  .then((data) => {
    state.people = data.people;
    state.coverage = data.coverage;
    fields.lastUpdated.textContent = `Last updated: ${data.metadata.lastUpdated} | Checked: ${data.metadata.lastChecked}`;
    hydrateFilters();
    render();
    renderCoverage();
  })
  .catch(() => {
    fields.cards.innerHTML = '<div class="empty">数据加载失败，请确认 data/faculty.json 可以访问。</div>';
  });

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function setOptions(select, values) {
  select.innerHTML = ["All", ...values]
    .map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`)
    .join("");
}

function hydrateFilters() {
  setOptions(fields.faculty, unique(state.people.map((person) => person.faculty)));
  setOptions(fields.department, unique(state.people.flatMap((person) => [person.department, person.discipline])));
  setOptions(fields.rank, unique(state.people.flatMap((person) => [person.rank, person.title])));
  setOptions(fields.status, Object.keys(statusLabels));

  fields.search.addEventListener("input", (event) => {
    state.filters.search = event.target.value.trim().toLowerCase();
    render();
  });

  ["faculty", "department", "rank", "status"].forEach((key) => {
    fields[key].addEventListener("change", (event) => {
      state.filters[key] = event.target.value;
      render();
    });
  });

  fields.reset.addEventListener("click", () => {
    state.filters = { search: "", faculty: "All", department: "All", rank: "All", status: "All" };
    fields.search.value = "";
    fields.faculty.value = "All";
    fields.department.value = "All";
    fields.rank.value = "All";
    fields.status.value = "All";
    render();
  });
}

function matches(person) {
  const haystack = [
    person.name,
    person.title,
    person.rank,
    person.faculty,
    person.department,
    person.discipline,
    person.labSummary,
    person.email,
    person.status,
    person.basis,
    ...(person.researchKeywords || []),
    ...(person.courses || [])
  ].join(" ").toLowerCase();

  const departmentMatch =
    state.filters.department === "All" ||
    person.department === state.filters.department ||
    person.discipline === state.filters.department;

  const rankMatch =
    state.filters.rank === "All" ||
    person.rank === state.filters.rank ||
    person.title === state.filters.rank;

  return (
    (!state.filters.search || haystack.includes(state.filters.search)) &&
    (state.filters.faculty === "All" || person.faculty === state.filters.faculty) &&
    departmentMatch &&
    rankMatch &&
    (state.filters.status === "All" || person.status === state.filters.status)
  );
}

function render() {
  const filtered = state.people.filter(matches);
  fields.resultCount.textContent = `显示 ${filtered.length} / ${state.people.length} 条记录`;
  renderStats(filtered);
  renderCards(filtered);
}

function renderStats(records) {
  const publicSignal = records.filter((person) => person.status === "public-signal").length;
  const candidate = records.filter((person) => person.status === "candidate").length;
  const review = records.filter((person) => person.status === "review").length;
  const faculties = unique(records.map((person) => person.faculty)).length;
  const departments = unique(records.map((person) => person.department)).length;
  const stats = [
    ["总人数", records.length],
    ["public-signal", publicSignal],
    ["candidate", candidate],
    ["review", review],
    ["覆盖学院数", faculties],
    ["覆盖部门数", departments]
  ];

  fields.stats.innerHTML = stats
    .map(([label, value]) => `<article class="stat"><b>${value}</b><span>${label}</span></article>`)
    .join("");
}

function renderCards(records) {
  if (!records.length) {
    fields.cards.innerHTML = '<div class="empty">没有匹配记录。试试清除筛选或换一个关键词。</div>';
    return;
  }

  fields.cards.innerHTML = records
    .map((person) => {
      const keywords = (person.researchKeywords || []).slice(0, 5);
      const courses = person.courses?.length ? `<span class="pill">Courses: ${escapeHtml(person.courses.join(", "))}</span>` : "";
      const homepage = person.labUrl || person.personalUrl;
      const homepageLink = homepage ? `<a href="${homepage}" target="_blank" rel="noreferrer">Lab / personal</a>` : "";
      const mail = person.email ? `<a href="mailto:${person.email}">${person.email}</a>` : "";

      return `
        <article class="card">
          <div class="card-top">
            <div>
              <h3>${escapeHtml(person.name)}</h3>
              <p class="title">${escapeHtml(person.title)}</p>
            </div>
            <span class="badge ${person.status}">${statusLabels[person.status]}</span>
          </div>
          <div class="meta">
            <span class="pill">${escapeHtml(person.faculty)}</span>
            <span class="pill">${escapeHtml(person.department)}</span>
            <span class="pill">${escapeHtml(person.rank)}</span>
            ${courses}
          </div>
          <p class="summary">${escapeHtml(person.labSummary || "暂无公开摘要。")}</p>
          <div class="meta">${keywords.map((keyword) => `<span class="pill">${escapeHtml(keyword)}</span>`).join("")}</div>
          <p class="basis"><strong>Basis:</strong> ${escapeHtml(person.basis)}</p>
          <div class="links">
            <a href="${person.ubcUrl}" target="_blank" rel="noreferrer">UBC profile</a>
            ${homepageLink}
            ${mail}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCoverage() {
  const groups = {
    checked: "已检索",
    partial: "部分检索",
    "not-checked": "尚未检索",
    unstructured: "没有结构化 faculty 页面"
  };

  fields.coverage.innerHTML = Object.entries(groups)
    .map(([status, label]) => {
      const items = state.coverage.filter((item) => item.status === status);
      return `
        <article class="coverage-card">
          <h3>${label}</h3>
          <ul>
            ${
              items.length
                ? items.map((item) => `<li>${escapeHtml(item.faculty)}: ${escapeHtml(item.departments.join(", "))}</li>`).join("")
                : "<li>暂无</li>"
            }
          </ul>
        </article>
      `;
    })
    .join("");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
