/* ==========================================================
   Danh sách bài — nguồn dữ liệu duy nhất cho trang mục lục (index.html).
   Thêm bài mới: thêm một mục vào đúng nhóm bên dưới.
     path   : đường dẫn thư mục bài, tính từ gốc repo, kết thúc bằng "/"
     thumb  : kiểu hình nhỏ trên thẻ (log, loop, columns, ring, doc, vector, fanin, btree, table, versions, magnify, lanes, curves, web, container, cluster, map, rag, chain, graph, stack, trace, gateway, agents, form, checkpoint, flow, hub, platform, funnel)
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
    desc: "Một trang web chạy ra sao, đóng gói và chạy ứng dụng bằng Docker và Kubernetes, cách chương trình dùng CPU và thời gian chờ.",
    items: [
      {
        path: "System/Bai_0_Nen_tang/", name: "Bài 0 · Nền tảng", thumb: "web", color: "var(--c1)",
        title: "Một trang web chạy như thế nào?",
        desc: "Đọc trước tiên, không cần biết lập trình: request và server, CPU, RAM, ổ đĩa, IP, cổng, localhost, load balancer, và vì sao cần Docker và Kubernetes.",
        tags: ["server", "network", "người mới"], sections: 7, sims: 3, added: "2026-12-22",
      },
      {
        path: "System/Docker/", name: "Docker", thumb: "container", color: "var(--c1)",
        title: "Đóng gói một lần, chạy ở đâu cũng giống nhau",
        desc: "Trước và sau Docker, image và container, namespace và cgroup, dockerd → containerd → runc, Dockerfile và build cache, multi-stage, volume, mạng, Compose, lệnh và lỗi hay gặp.",
        tags: ["container", "Dockerfile", "DevOps"], sections: 11, sims: 6, added: "2026-12-22",
      },
      {
        path: "System/K8s/", name: "Kubernetes", thumb: "cluster", color: "var(--c4)",
        title: "Khai báo điều mình muốn, cụm máy tự giữ cho đúng",
        desc: "Bốn thời kỳ chạy ứng dụng, máy chết lúc 2 giờ sáng, desired state và vòng lặp đối chiếu, control plane và worker node, Deployment, Service, rolling update, lỗi hay gặp.",
        tags: ["Kubernetes", "container", "DevOps"], sections: 10, sims: 6, added: "2026-12-22",
      },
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
        path: "GenerativeAI/Bai_0_Ban_do/", name: "Bài 0 · Bản đồ GenAI", thumb: "map", color: "var(--c4)",
        title: "16 cái tên, mỗi cái nằm ở đâu và để làm gì",
        desc: "Nhập môn AI tạo sinh, bản đồ tổng thể, từ điển bỏ túi, thứ tự học và cần gì thì chọn gì.",
        tags: ["GenAI", "người mới"], sections: 5, sims: 1, added: "2026-12-22",
      },
      {
        path: "GenAI/Harness/", name: "Agent Harness", thumb: "loop", color: "var(--c4)",
        title: "Bộ yên cương biến bộ não AI thành người làm việc",
        desc: "Lịch sử, model trần thiếu gì, vòng lặp agent, gọi công cụ, context window và context engineering, trí nhớ, quyền hạn và sandbox, prompt injection, sub-agent, hooks, skills, MCP, harness mini bằng Python.",
        tags: ["agent", "LLM", "tool use"], sections: 17, sims: 8, added: "2026-12-21",
      },
      {
        path: "GenerativeAI/RAG_System/", name: "RAG System", thumb: "rag", color: "var(--c1)",
        title: "Cho AI mở sách trước khi trả lời",
        desc: "LLM (mô hình ngôn ngữ, bộ não phía sau ChatGPT, Claude) chỉ biết những gì nó đã học. Nó chưa từng đọc chính sách đổi trả của cửa hàng bạn. RAG là cách tìm đúng đoạn tài liệu rồi đưa cho nó đọc ngay lúc trả lời.",
        tags: ["RAG", "LLM", "vector"], sections: 10, sims: 3, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/LangChain/", name: "LangChain", thumb: "chain", color: "var(--c2)",
        title: "Bộ đồ nghề ráp sẵn để làm ứng dụng AI",
        desc: "LLM chỉ biết đọc chữ và viết chữ. Muốn nó tra đơn hàng, nhớ hội thoại, gọi API thì phải viết rất nhiều code nối. LangChain gom phần code nối đó thành các mảnh ghép có sẵn.",
        tags: ["framework", "LLM", "agent"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/LangGraph/", name: "LangGraph", thumb: "graph", color: "var(--c2)",
        title: "Vẽ đường đi cho agent, và nhớ nó đang đi tới đâu",
        desc: "Agent tự do giống taxi không bản đồ: có khi tới, có khi lạc. LangGraph cho bạn vẽ sẵn các trạm và lối rẽ, đồng thời lưu lại vị trí sau mỗi trạm để dừng rồi đi tiếp được.",
        tags: ["agent", "workflow", "framework"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/LlamaIndex/", name: "LlamaIndex", thumb: "stack", color: "var(--c3)",
        title: "Người thủ thư nối tài liệu của bạn với AI",
        desc: "Bạn có hàng trăm file PDF, Word, trang web. LLM chưa đọc cái nào. LlamaIndex lo việc đọc, sắp xếp, tìm kiếm trong đống tài liệu đó rồi đưa đúng phần cần thiết cho LLM.",
        tags: ["RAG", "framework"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/LangSmith/", name: "LangSmith", thumb: "trace", color: "var(--c5)",
        title: "Phòng thí nghiệm và phòng giám sát của ứng dụng AI",
        desc: "Làm chatbot chạy được thì nhanh. Biết nó trả lời đúng bao nhiêu phần trăm, và tuần này tốt hơn tuần trước không, mới khó. LangSmith của công ty LangChain lo phần khó đó.",
        tags: ["observability", "evaluation"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/Langfuse/", name: "Langfuse", thumb: "trace", color: "var(--c3)",
        title: "Camera hành trình cho ứng dụng AI",
        desc: "Khách chụp màn hình gửi: “AI của shop trả lời sai”. Lúc đó AI đã đọc tài liệu nào, gọi công cụ gì, prompt ra sao? Không ghi lại thì không ai biết. Langfuse ghi lại tất cả.",
        tags: ["observability", "open source"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/LiteLLM/", name: "LiteLLM", thumb: "gateway", color: "var(--c1)",
        title: "Ổ cắm đa năng cho mọi hãng AI",
        desc: "Mỗi hãng AI một kiểu phích cắm. LiteLLM là ổ cắm đa năng: bạn viết code một kiểu, nó tự đổi sang kiểu của hơn trăm hãng. Nó còn chạy được thành một AI Gateway cho cả công ty.",
        tags: ["gateway", "LLM"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/AI_Gateway/", name: "AI Gateway", thumb: "gateway", color: "var(--red)",
        title: "Một cửa duy nhất để cả công ty gọi AI",
        desc: "Mười đội, mỗi đội tự cầm một chìa khoá API và tự gọi một hãng AI. Cuối tháng hoá đơn về, không ai biết tiền đi đâu. AI Gateway gom tất cả về một cửa có người gác.",
        tags: ["gateway", "bảo mật", "chi phí"], sections: 10, sims: 3, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/OpenAI_Agents_SDK/", name: "OpenAI Agents SDK", thumb: "agents", color: "var(--c5)",
        title: "Đội nhân viên AI biết chuyển máy cho nhau",
        desc: "Gọi tổng đài, lễ tân nghe rồi chuyển máy sang đúng phòng. OpenAI Agents SDK giúp bạn dựng đúng mô hình đó bằng rất ít code: vài agent, mỗi agent một việc, biết chuyển cho nhau.",
        tags: ["agent", "framework"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/PydanticAI/", name: "PydanticAI", thumb: "form", color: "var(--red)",
        title: "Bắt AI điền đúng tờ khai",
        desc: "LLM thích viết văn. Phần mềm lại cần dữ liệu đúng mẫu: số là số, ngày là ngày. PydanticAI đặt ra một tờ khai, AI điền sai ô nào thì trả về bắt điền lại.",
        tags: ["agent", "structured output"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/AutoGen/", name: "AutoGen", thumb: "agents", color: "var(--c4)",
        title: "Cho nhiều AI họp với nhau để làm một việc",
        desc: "Một AI viết, một AI bắt lỗi, một AI chạy thử. AutoGen của Microsoft là framework làm nổi tiếng ý tưởng “nhiều agent trò chuyện với nhau”. Nay dự án đã đóng, nhưng ý tưởng thì vẫn đáng học.",
        tags: ["agent", "multi-agent"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/Temporal/", name: "Temporal", thumb: "checkpoint", color: "var(--c4)",
        title: "Quy trình dài không bao giờ quên mình đang làm tới đâu",
        desc: "Trừ tiền xong, máy chủ sập, chưa kịp giao hàng. Bật lại thì làm gì: trừ tiền lần nữa hay bỏ qua? Temporal ghi nhớ từng bước, để quy trình chạy tiếp đúng chỗ dở dang.",
        tags: ["workflow", "durable execution"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/n8n/", name: "n8n", thumb: "flow", color: "var(--red)",
        title: "Dây chuyền tự động nối mọi ứng dụng, có thêm bộ não AI",
        desc: "Có email khiếu nại thì đọc, tạo ticket, báo Slack, ghi vào Google Sheets. Mỗi ngày làm 50 lần bằng tay. n8n nối các ứng dụng lại để việc đó tự chạy, và cho AI làm bước cần đọc hiểu.",
        tags: ["workflow", "low-code", "automation"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/Dify/", name: "Dify", thumb: "flow", color: "var(--c1)",
        title: "Dựng ứng dụng AI bằng kéo thả",
        desc: "Bạn có ý tưởng chatbot nhưng đội lập trình đang bận. Dify cho bạn nạp tài liệu, viết lời dặn, nối các bước bằng chuột, rồi bấm nút để có ngay một chatbot dùng được.",
        tags: ["low-code", "chatbot"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/Hugging_Face/", name: "Hugging Face", thumb: "hub", color: "var(--gold)",
        title: "Chợ và kho chung của các model AI mở",
        desc: "Muốn có một model đọc cảm xúc tiếng Việt, bạn không cần tự huấn luyện từ số 0. Rất có thể ai đó đã làm và đặt lên Hugging Face. Bạn tải về dùng, hoặc gọi qua mạng.",
        tags: ["model", "open source"], sections: 10, sims: 2, added: "2026-12-22",
      },
      {
        path: "GenerativeAI/Enterprise_AI_Platform/", name: "Enterprise AI Platform", thumb: "platform", color: "var(--c2)",
        title: "Hạ tầng AI dùng chung cho cả công ty",
        desc: "Một đội làm một chatbot thì dễ. Hai mươi đội làm hai mươi chatbot, mỗi đội một kiểu, thì loạn. Enterprise AI Platform là phần nền chung: đội nào cũng dùng, làm nhanh hơn mà vẫn an toàn.",
        tags: ["platform", "kiến trúc"], sections: 10, sims: 2, added: "2026-12-22",
      },
    ],
  },
  {
    id: "product",
    title: "Sản phẩm và số liệu",
    desc: "Đo một sản phẩm số bằng những con số nào, đọc chúng ra sao để không tự lừa mình.",
    items: [
      {
        path: "ProductMetrics/", name: "Product Metrics", thumb: "funnel", color: "var(--c2)",
        title: "Vụ án ở Cú Đêm: 10 metric của một nền tảng xem phim",
        desc: "Lần theo từng con số như thám tử: DAU, MAU, stickiness, engagement, watch time, completion rate, time to first play, retention, conversion, churn, North Star Metric và cây metric.",
        tags: ["metric", "product", "analytics"], sections: 14, sims: 6, added: "2026-12-22",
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
