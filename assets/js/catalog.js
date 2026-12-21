/* ==========================================================
   Danh sách bài — nguồn dữ liệu duy nhất cho trang mục lục (index.html).
   Thêm bài mới: thêm một mục vào đúng nhóm bên dưới.
     path   : đường dẫn thư mục bài, tính từ gốc repo, kết thúc bằng "/"
     thumb  : kiểu hình nhỏ trên thẻ (log, loop, columns, ring, doc, vector, fanin, btree, table, versions, magnify, lanes, curves)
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
        desc: "Lịch sử, vì sao nhanh, kiểu dữ liệu, các kiến trúc Standalone, Sentinel, Cluster, hash slot và hash tag, master và replica, failover, cấu hình client: pool, timeout, retry.",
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
        path: "Database/MySQL/", name: "MySQL", thumb: "table", color: "var(--c1)",
        title: "Database quan hệ quen thuộc của web",
        desc: "Lịch sử, kiến trúc, InnoDB và clustered index, B+tree và EXPLAIN, buffer pool và redo log, MVCC, isolation và lock, binlog và replication.",
        tags: ["SQL", "relational", "InnoDB"], sections: 13, sims: 10, added: "2026-12-22",
      },
      {
        path: "Database/PostgreSQL/", name: "PostgreSQL", thumb: "versions", color: "var(--c1)",
        title: "Database quan hệ đa năng, mở rộng bằng extension",
        desc: "Lịch sử từ Berkeley, mỗi kết nối một process, heap và index, MVCC và VACUUM, các loại index, EXPLAIN, JSONB, WAL, replication, partitioning.",
        tags: ["SQL", "relational", "MVCC"], sections: 14, sims: 10, added: "2026-12-22",
      },
      {
        path: "Database/MSSQL/", name: "SQL Server", thumb: "btree", color: "var(--c4)",
        title: "Database quan hệ cho ứng dụng nghiệp vụ",
        desc: "Lịch sử, page và index, execution plan, transaction log và ACID, isolation và lock, backup và restore, Always On, so sánh với các database khác.",
        tags: ["SQL", "relational", "T-SQL"], sections: 13, sims: 10, added: "2026-12-22",
      },
      {
        path: "Database/ScyllaDB/", name: "ScyllaDB", thumb: "ring", color: "var(--c4)",
        title: "Cơ sở dữ liệu wide-column viết lại từng lõi CPU",
        desc: "Lịch sử từ Dynamo và Cassandra, partition key và clustering key, thiết kế bảng theo query, shard-per-core, replication, LSM, TTL và tombstone, bài toán bookmark.",
        tags: ["wide-column", "LSM", "Cassandra"], sections: 13, sims: 11, added: "2026-12-19",
      },
      {
        path: "Database/MongoDB/", name: "MongoDB", thumb: "doc", color: "var(--c3)",
        title: "Cơ sở dữ liệu lưu cả hồ sơ trong một tập",
        desc: "Lịch sử, document và BSON, index: COLLSCAN và IXSCAN, B-tree, compound index, leftmost prefix; aggregation, replica set, sharding, so với ScyllaDB.",
        tags: ["document", "NoSQL", "sharding"], sections: 13, sims: 10, added: "2026-12-19",
      },
      {
        path: "Database/Elasticsearch/", name: "Elasticsearch", thumb: "magnify", color: "var(--gold)",
        title: "Tìm chữ trong hàng triệu tài liệu, xếp theo độ liên quan",
        desc: "Lịch sử từ Lucene, pipeline full-text search, text analysis, inverted index, BM25, mapping, shard và replica, refresh và segment.",
        tags: ["search", "full-text", "Lucene"], sections: 13, sims: 10, added: "2026-12-22",
      },
      {
        path: "Database/Milvus/", name: "Milvus", thumb: "vector", color: "var(--c1)",
        title: "Tìm theo ý nghĩa trong hàng tỷ vector",
        desc: "Lịch sử, embedding và độ đo, ANN, index IVF và HNSW, kiến trúc, segment và flush, consistency level, tune recall và latency.",
        tags: ["vector", "ANN", "RAG"], sections: 13, sims: 10, added: "2026-12-19",
      },
    ],
  },
  {
    id: "algorithm",
    title: "Thuật toán",
    desc: "Nền tảng để đánh giá và chọn thuật toán: bắt đầu từ trực giác đời thường, rồi tới ký hiệu, cách tính và mô phỏng đếm bước thật.",
    items: [
      {
        path: "Algorithm/Complexity/", name: "Độ phức tạp thuật toán", thumb: "curves", color: "var(--c2)",
        title: "Dữ liệu gấp đôi thì chương trình chậm đi bao nhiêu?",
        desc: "Đếm bước thay vì bấm giờ, Big-O, Ω, Θ, các lớp từ O(1) tới O(n!), đọc độ phức tạp từ code, cây đệ quy và định lý Master, tốt nhất và xấu nhất, amortized, bộ nhớ, chọn thuật toán từ n.",
        tags: ["Big-O", "algorithm", "complexity"], sections: 12, sims: 10, added: "2026-12-21",
      },
    ],
  },
  {
    id: "system",
    title: "Hệ thống",
    desc: "Cách chương trình dùng CPU, bộ nhớ và thời gian chờ: bắt đầu từ ví dụ đời thường, rồi tới mô phỏng và code chạy được.",
    items: [
      {
        path: "System/Parallel Processing/", name: "Parallel Processing", thumb: "lanes", color: "var(--c2)",
        title: "Tuần tự, async, thread hay process?",
        desc: "Lịch sử, concurrency và parallelism, I/O-bound và CPU-bound, event loop, GIL, ví dụ f(x) + g(x), đua 4 kiểu, định luật Amdahl, race condition, mẫu code Python.",
        tags: ["concurrency", "asyncio", "GIL"], sections: 11, sims: 8, added: "2026-12-21",
      },
    ],
  },
  {
    id: "genai",
    title: "AI tạo sinh (GenAI)",
    desc: "Mô hình ngôn ngữ và những gì bao quanh nó, giải thích từ hình ảnh đời thường, đủ dễ cho học sinh cấp 3.",
    items: [
      {
        path: "GenAI/Harness/", name: "Agent Harness", thumb: "loop", color: "var(--c4)",
        title: "Bộ yên cương biến bộ não AI thành người làm việc",
        desc: "Lịch sử, model trần thiếu gì, vòng lặp agent, gọi công cụ, context window và context engineering, trí nhớ, quyền hạn và sandbox, prompt injection, sub-agent, hooks, skills, MCP, harness mini bằng Python.",
        tags: ["agent", "LLM", "tool use"], sections: 17, sims: 8, added: "2026-12-21",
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
