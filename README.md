# UBC 华语背景公开线索教师索引

一个小型静态信息检索页。教师数据在 `data/faculty.json`，页面通过浏览器直接读取 JSON 并渲染卡片、统计、搜索和筛选。

## 本地运行

```powershell
cd outputs\ubc-faculty-index
python -m http.server 8080
```

然后打开 <http://127.0.0.1:8080/>。

## 维护数据

新增教师时编辑 `data/faculty.json` 中的 `people` 数组。每条记录都需要保留：

- `name`
- `title`
- `rank`
- `faculty`
- `department`
- `discipline`
- `researchKeywords`
- `labSummary`
- `email`
- `ubcUrl`
- `labUrl` 或 `personalUrl`
- `courses`
- `status`
- `basis`
- `sources`
- `lastChecked`

`status` 只能使用：

- `public-signal`: 公开资料有较明确线索，例如中文名、中文教育经历、中文采访语言、华语研究或课程。
- `candidate`: 有较强公开线索，但仍应人工复核。
- `review`: 目前线索较弱，不能推断身份。
