# Technical

Các bài giải thích kỹ thuật bằng tiếng Việt, mỗi bài là một trang HTML tĩnh có mô phỏng tương tác (SVG + JavaScript thuần, không cần build).

**Đọc trên web:** https://hoangvi96.github.io/Technical/ (trang mục lục, có tìm kiếm và lọc theo chủ đề)

## Danh sách bài

| Bài | Nội dung |
|---|---|
| [Apache Kafka](Database/Kafka/) | log chỉ ghi thêm, partition, replication/ISR, producer, consumer group, offset, KRaft |
| [Redis](Database/Redis/) | event loop một luồng, cấu trúc dữ liệu, eviction, RDB/AOF, replication, cluster, các mẫu cache |
| [ClickHouse](Database/ClickHouse/) | lưu theo cột, nén, MergeTree, sparse index, materialized view, truy vấn phân tán |
| [Trino](Database/Trino/) | query engine SQL phân tán: coordinator và worker, connector, JOIN, pushdown, dynamic filtering |
| [ScyllaDB](Database/ScyllaDB/) | shard-per-core, token ring, mức nhất quán, LSM, compaction, tombstone, repair |
| [MongoDB](Database/MongoDB/) | mô hình document, WiredTiger, index và quy tắc ESR, aggregation, replica set, sharding |
| [Milvus](Database/Milvus/) | embedding, độ đo, IVF, PQ, HNSW, hybrid search, kiến trúc, mức nhất quán |
| [Độ phức tạp thuật toán](Algorithm/Complexity/) | đếm bước, Big-O/Ω/Θ, các lớp tăng trưởng, đọc từ code, đệ quy và định lý Master, amortized, bộ nhớ, chọn thuật toán từ n |
| [Bài 0 · Nền tảng](System/Bai_0_Nen_tang/) | đọc trước tiên: request và server, CPU, RAM, ổ đĩa, IP, cổng, load balancer, vì sao cần Docker và Kubernetes |
| [Docker](System/Docker/) | image và container, namespace và cgroup, dockerd/containerd/runc, Dockerfile và build cache, volume, mạng, Compose |
| [Kubernetes](System/K8s/) | desired state, control plane và worker node, Deployment, Service, rolling update, lỗi hay gặp |
| [Parallel Processing](System/Parallel%20Processing/) | concurrency vs parallelism, I/O-bound và CPU-bound, async/event loop, thread, process, GIL, Amdahl, race condition |
| [Agent Harness](GenAI/Harness/) | vòng lặp agent, gọi công cụ, context window, trí nhớ, quyền hạn và sandbox, prompt injection, sub-agent, hooks, skills, MCP |
| [Bộ bài GenAI](GenerativeAI/Bai_0_Ban_do/) | bản đồ 16 công cụ: RAG, LangChain, LangGraph, LlamaIndex, LangSmith, Langfuse, LiteLLM, AI Gateway, OpenAI Agents SDK, PydanticAI, AutoGen, Temporal, n8n, Dify, Hugging Face, Enterprise AI Platform |
| [Product Metrics](ProductMetrics/) | DAU/MAU, stickiness, retention, conversion, churn, North Star Metric, cây metric, kể như một vụ án |
| [Golang](Golang/) | goroutine, channel, bộ lập lịch, đồng thời vs song song, go mod |

## Xem trên máy

Trang dùng đường dẫn tương đối nên cần một web server tĩnh (mở trực tiếp bằng `file://` có thể bị trình duyệt chặn một số tính năng):

```bash
python3 -m http.server 8000
```

rồi mở `http://localhost:8000/`.

## Cấu trúc

```
assets/
  css/  mml.css, fourier.css   layout bài viết, mục lục, callout, widget
        themes.css             hai giao diện Sáng / Tối + watermark
        kit.css                style dùng chung cho mô phỏng SVG (svg.kf, .seg, .stats, …)
        home.css               style trang mục lục
        notes.css              style chung cho bài kiểu ghi chú
  js/   theme.js               chọn giao diện, watermark công thức theo từng bài (data-wm)
        catalog.js             danh sách bài: nguồn dữ liệu duy nhất cho trang mục lục
        notes.js               tiện ích canvas + dòng thời gian cho bài kiểu ghi chú (các bài trong Database)
        home.js                dựng trang mục lục, tìm kiếm, lọc tag
        thumbs.js              hình nhỏ cho từng kiểu bài, dùng chung cho trang mục lục và cột phải trong bài
        sitenav.js             cây "Các bài viết" trong từng bài (cột phải, hoặc cuối mục lục trên màn hình hẹp)
        mml.js                 mục lục tự động, KaTeX, thanh tiến độ
        kit.js                 tiện ích SVG dùng chung (E, A, Pool, loop, Flyers, ctl, …) → window.Kit
  vendor/katex/                KaTeX (MIT)
index.html                     trang mục lục
Database/<Tên>/                index.html + <tên>.css + <tên>.js của từng bài
Algorithm/<Tên>/               các bài thuật toán, cùng cấu trúc
Golang/
GenAI/<Tên>/                  các bài về AI tạo sinh, cùng cấu trúc
```

## Thêm một bài mới

1. Tạo thư mục, chép `index.html` của một bài có sẵn làm khung; đổi `data-wm` / `data-page` trên thẻ `<html>` và đường dẫn link `← Mục lục` nếu thư mục nằm ở độ sâu khác.
2. Thêm bộ công thức watermark vào `FORMULAS` trong `assets/js/theme.js` (khoá trùng `data-wm`).
3. Trong file JS của bài, lấy tiện ích từ `Kit`:
   ```js
   (() => {
     "use strict";
     const { E, A, Pool, loop, ctl, Flyers } = Kit;
     // mỗi widget: const svg = root.querySelector("svg.kf"); ...
   })();
   ```
   Chọn SVG bằng `svg.kf`, không dùng `querySelector("svg")` vì KaTeX cũng sinh SVG trong công thức.
4. Thêm bài vào `assets/js/catalog.js` (đúng nhóm) để nó hiện trên trang mục lục, và cuối `<head>` của bài nạp `assets/js/catalog.js` `assets/js/thumbs.js` rồi `assets/js/sitenav.js` để có cây "Các bài viết".
5. Màu chỉ dùng biến CSS (`--c1..--c5`, `--red`, `--gold`, `--muted`, `--on-fill`) để tự đổi theo giao diện.

Tác giả: hoangvifx
