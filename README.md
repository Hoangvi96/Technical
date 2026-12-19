# Technical

Các bài giải thích kỹ thuật bằng tiếng Việt, mỗi bài là một trang HTML tĩnh có mô phỏng tương tác (SVG + JavaScript thuần, không cần build).

## Danh sách bài

| Bài | Nội dung |
|---|---|
| [Apache Kafka](Database/Kafka/) | log chỉ ghi thêm, partition, replication/ISR, producer, consumer group, offset, KRaft |
| [Redis](Database/Redis/) | event loop một luồng, cấu trúc dữ liệu, eviction, RDB/AOF, replication, cluster, các mẫu cache |
| [ClickHouse](Database/ClickHouse/) | lưu theo cột, nén, MergeTree, sparse index, materialized view, truy vấn phân tán |
| [ScyllaDB](Database/ScyllaDB/) | shard-per-core, token ring, mức nhất quán, LSM, compaction, tombstone, repair |
| [MongoDB](Database/MongoDB/) | mô hình document, WiredTiger, index và quy tắc ESR, aggregation, replica set, sharding |
| [Milvus](Database/Milvus/) | embedding, độ đo, IVF, PQ, HNSW, hybrid search, kiến trúc, mức nhất quán |
| [Golang](Golang/) | goroutine, channel, bộ lập lịch, đồng thời vs song song, go mod |

## Xem trên máy

Trang dùng đường dẫn tương đối nên cần một web server tĩnh (mở trực tiếp bằng `file://` có thể bị trình duyệt chặn một số tính năng):

```bash
python3 -m http.server 8000
```

rồi mở `http://localhost:8000/Database/Kafka/`.

## Cấu trúc

```
assets/
  css/  mml.css, fourier.css   layout bài viết, mục lục, callout, widget
        themes.css             hai giao diện Sáng / Tối + watermark
        kit.css                style dùng chung cho mô phỏng SVG (svg.kf, .seg, .stats, …)
  js/   theme.js               chọn giao diện, watermark công thức theo từng bài (data-wm)
        mml.js                 mục lục tự động, KaTeX, thanh tiến độ
        kit.js                 tiện ích SVG dùng chung (E, A, Pool, loop, Flyers, ctl, …) → window.Kit
  vendor/katex/                KaTeX (MIT)
Database/<Tên>/                index.html + <tên>.css + <tên>.js của từng bài
Golang/
```

## Thêm một bài mới

1. Tạo thư mục, chép `index.html` của một bài có sẵn làm khung; đổi `data-wm` / `data-page` trên thẻ `<html>`.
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
4. Màu chỉ dùng biến CSS (`--c1..--c5`, `--red`, `--gold`, `--muted`, `--on-fill`) để tự đổi theo giao diện.

Tác giả: hoangvifx
