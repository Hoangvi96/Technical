/* ==========================================================
   Danh sách bài — nguồn dữ liệu duy nhất cho trang mục lục (index.html).
   Thêm bài mới: thêm một mục vào đúng nhóm bên dưới.
     path   : đường dẫn thư mục bài, tính từ gốc repo, kết thúc bằng "/"
     thumb  : kiểu hình nhỏ trên thẻ (log, loop, columns, ring, doc, vector, lanes)
     color  : biến màu CSS làm điểm nhấn của thẻ
     added  : ngày đưa bài lên (YYYY-MM-DD)
   ========================================================== */
window.CATALOG = [
  {
    id: "database",
    title: "Cơ sở dữ liệu và hệ thống dữ liệu",
    desc: "Mỗi hệ thống được kể theo cùng một mạch: vì sao nó ra đời, nó lưu và đọc dữ liệu thế nào, nhân bản và chia nhỏ ra sao, rồi những cấu hình và cạm bẫy hay gặp.",
    items: [
      {
        path: "Database/Kafka/", name: "Apache Kafka", thumb: "log", color: "var(--c2)",
        title: "Cuốn sổ ghi chép khổng lồ cho sự kiện",
        desc: "Lịch sử ra đời, partition và thứ tự theo key, replication, consumer group, lag, rebalance, commit offset, các config quan trọng, CLI và code Go.",
        tags: ["streaming", "log", "replication"], sections: 17, sims: 15, added: "2026-12-19",
      },
      {
        path: "Database/Redis/", name: "Redis", thumb: "loop", color: "var(--red)",
        title: "Tấm bảng ghi chú trong RAM đứng trước cơ sở dữ liệu",
        desc: "Một luồng với event loop, cấu trúc dữ liệu và encoding, TTL và eviction LRU/LFU, RDB/AOF, replication, cluster 16384 slot, các mẫu cache.",
        tags: ["cache", "in-memory", "key-value"], sections: 14, sims: 10, added: "2026-12-19",
      },
      {
        path: "Database/ClickHouse/", name: "ClickHouse", thumb: "columns", color: "var(--gold)",
        title: "Đọc ít nhất, nén chặt nhất, chạy song song nhiều nhất",
        desc: "Lịch sử từ Yandex.Metrica, kiến trúc cluster, MergeTree và data part, sparse index, nén và LowCardinality, các table engine, materialized view, thực hành Docker, SQL, Go.",
        tags: ["OLAP", "columnar", "analytics"], sections: 17, sims: 11, added: "2026-12-19",
      },
      {
        path: "Database/Trino/", name: "Trino", thumb: "fanin", color: "var(--c5)",
        title: "Một câu SQL, đọc mọi nguồn dữ liệu",
        desc: "Lịch sử từ Presto, coordinator và worker, vòng đời một query, connector MongoDB và Redis, hash join và phân phối JOIN, pushdown, dynamic filtering, EXPLAIN.",
        tags: ["SQL", "query engine", "federated"], sections: 16, sims: 12, added: "2026-12-22",
      },
      {
        path: "Database/ScyllaDB/", name: "ScyllaDB", thumb: "ring", color: "var(--c4)",
        title: "Cơ sở dữ liệu wide-column viết lại từng lõi CPU",
        desc: "Shard-per-core với Seastar, partition key, token ring và Murmur3, mức nhất quán tuỳ chỉnh, LSM, bloom filter, compaction, tombstone và repair.",
        tags: ["wide-column", "LSM", "Cassandra"], sections: 14, sims: 9, added: "2026-12-19",
      },
      {
        path: "Database/MongoDB/", name: "MongoDB", thumb: "doc", color: "var(--c3)",
        title: "Cơ sở dữ liệu lưu cả hồ sơ trong một tập",
        desc: "Document và BSON, nhúng hay tham chiếu, WiredTiger, index và quy tắc ESR, aggregation pipeline, replica set với write concern, sharding.",
        tags: ["document", "NoSQL", "sharding"], sections: 13, sims: 10, added: "2026-12-19",
      },
      {
        path: "Database/Milvus/", name: "Milvus", thumb: "vector", color: "var(--c1)",
        title: "Tìm theo ý nghĩa trong hàng tỷ vector",
        desc: "Embedding và độ đo, ANN và recall, IVF với k-means, product quantization, HNSW, hybrid search với RRF, kiến trúc và mức nhất quán.",
        tags: ["vector", "ANN", "RAG"], sections: 15, sims: 10, added: "2026-12-19",
      },
    ],
  },
  {
    id: "language",
    title: "Ngôn ngữ lập trình",
    desc: "Giải thích ngôn ngữ qua cách nó chạy bên dưới, bằng hình ảnh đời thường trước rồi mới tới thuật ngữ.",
    items: [
      {
        path: "Golang/", name: "Golang", thumb: "lanes", color: "var(--c5)",
        title: "Làm nhiều việc cùng lúc, dễ như vận hành một quán nước",
        desc: "Goroutine, channel, bộ lập lịch G·M·P, đồng thời và song song, worker pool, các lỗi kinh điển, go mod tidy và go mod vendor.",
        tags: ["concurrency", "goroutine", "channel"], sections: 10, sims: 6, added: "2026-12-19",
      },
    ],
  },
];
