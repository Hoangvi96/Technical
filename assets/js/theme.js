/* ==========================================================
   Chọn theme + watermark toán học
   - 2 theme: light (sáng) · dark (navy)
   - nhớ lựa chọn bằng localStorage, phát sự kiện "themechange"
   - nạp file này trong <head>, KHÔNG defer, để tránh nháy màu
   ========================================================== */
(() => {
  const THEMES = [["light", "☀", "Sáng"], ["dark", "☾", "Tối"]];
  const KEY = "tech-theme", root = document.documentElement;
  let cur = root.dataset.theme || "light";
  try { const s = localStorage.getItem(KEY); if (s && THEMES.some(t => t[0] === s)) cur = s; } catch (e) {}
  root.dataset.theme = cur;

  function set(name) {
    cur = name; root.dataset.theme = name;
    try { localStorage.setItem(KEY, name); } catch (e) {}
    document.querySelectorAll(".theme-switch button").forEach(b => b.classList.toggle("on", b.dataset.t === name));
    dispatchEvent(new CustomEvent("themechange", { detail: name }));
  }

  /* ---------- watermark: công thức + hình vẽ toán học ---------- */
  function wave(x0, y0, len, amp, k, f) {
    let d = ""; for (let i = 0; i <= 160; i++) { const x = i / 160, y = f ? f(x * k * 2 * Math.PI) : Math.sin(x * k * 2 * Math.PI);
      d += (i ? "L" : "M") + (x0 + x * len).toFixed(1) + "," + (y0 - y * amp).toFixed(1); } return d;
  }
  const sq5 = t => { let s = 0; for (let n = 1; n <= 9; n += 2) s += Math.sin(n * t) / n; return s * 4 / Math.PI; };
  const bell = (x0, y0, w, h) => { let d = ""; for (let i = 0; i <= 80; i++) { const u = i / 80 * 6 - 3; d += (i ? "L" : "M") + (x0 + (u + 3) / 6 * w).toFixed(1) + "," + (y0 - h * Math.exp(-u * u / 2)).toFixed(1); } return d; };
  // mỗi bài một bộ công thức; "^{…}" là số mũ. Chọn bằng <html data-wm="kafka|redis|…">
  const FORMULAS = {
    kafka: ["partition = murmur2(key) mod N", "lag = LEO − committed", "HW = min LEO(ISR)", "acks = all", "min.insync.replicas = 2", "offset: 0 1 2 3 4 5 …", "RF = 3 ⇒ chịu f = 2 lỗi", "consumers ≤ partitions", "enable.idempotence = true", "append-only log"],
    redis: ["SET k v NX PX 30000", "slot = CRC16(key) mod 16384", "T ≈ t_cache + (1 − h)·t_DB", "GET user:{42}:profile", "maxmemory-policy allkeys-lfu", "appendfsync everysec", "ZADD rank 99 alice", "PSYNC replid offset", "EXPIRE k 60", "O(log n) skiplist"],
    clickhouse: ["ENGINE = MergeTree", "index_granularity = 8192", "ORDER BY (CounterID, EventDate)", "CODEC(DoubleDelta, ZSTD)", "σ ≈ 1.04 / √m", "uniqCombined(UserID)", "avgState → avgMerge", "PARTITION BY toYYYYMM(d)", "SELECT count() FROM hits", "Δ²t = 0"],
    scylla: ["token = murmur3(pk)", "R + W > RF", "QUORUM = ⌊RF/2⌋ + 1", "p = (1 − e^{−kn/m})^{k}", "PRIMARY KEY ((pk), ck)", "1 shard = 1 core", "gc_grace_seconds = 864000", "CONSISTENCY LOCAL_QUORUM", "commitlog → memtable → SSTable", "RF = 3"],
    postgres: ["xmin < xid < xmax", "VACUUM (VERBOSE)", "USING gin (doc jsonb_path_ops)", "EXPLAIN (ANALYZE, BUFFERS)", "WAL → standby", "shared_buffers", "page = 8 KB", "doc @> '{\"a\":1}'", "PARTITION BY RANGE", "n_dead_tup"],
    elastic: ["score = Σ IDF · tf·(k₁+1) / (tf + k₁·(…))", "IDF = ln(1 + (N − n + 0.5)/(n + 0.5))", "running → run", "run → [1, 2]", "\"type\": \"keyword\"", "refresh_interval: 1s", "number_of_shards: 3", "_score", "GET /_analyze", "bool { must, filter }"],
    mysql: ["ENGINE=InnoDB", "PRIMARY KEY (id)", "EXPLAIN SELECT …", "REPEATABLE READ", "binlog → relay log", "innodb_buffer_pool_size", "page = 16 KB", "next-key lock", "GTID", "utf8mb4"],
    mssql: ["CREATE CLUSTERED INDEX", "INCLUDE (cols)", "page = 8 KB", "BACKUP LOG … ", "RESTORE … STOPAT", "READ_COMMITTED_SNAPSHOT", "Index Seek vs Scan", "LSN", "Always On AG", "BEGIN TRAN … COMMIT"],
    mongo: ["{ _id: ObjectId(…) }", "ESR: Equality → Sort → Range", "w: \"majority\"", "match → group → sort", "majority = ⌊n/2⌋ + 1", "BSON ≤ 16 MB", "IXSCAN ≫ COLLSCAN", "shardKey: { userId: \"hashed\" }", "oplog: { op: \"u\", ts, t, o2: { _id } }", "checkpoint mỗi 60 s"],
    milvus: ["cos θ = a·b / ‖a‖‖b‖", "‖a − b‖² = 2 − 2 cos θ", "recall@k = |R ∩ G| / k", "Σ 1/(60 + rᵢ)", "O(N·d)", "nprobe / nlist", "ef ≥ k", "x ≈ [c₁ | c₂ | … | cₘ]", "P(tầng ≥ l) = M^{−l}", "d = 768 · 4 B"],
    home: ["partition = hash(key) mod N", "slot = CRC16(key) mod 16384", "R + W > RF", "HW = min LEO(ISR)", "w: \"majority\"",
      "cos θ = a·b / ‖a‖‖b‖", "granule = 8192 rows", "go f()", "ch <- v", "lag = LEO − committed"],
    trino: ["SELECT … FROM mongodb.shop.orders", "JOIN postgresql.public.users", "EXPLAIN (TYPE DISTRIBUTED)", "coordinator → workers", "split → task → stage", "nextUri", "dynamic filtering", "BROADCAST vs PARTITIONED", "hash(key) mod N", "catalog.schema.table"],
    complexity: ["f(n) ≤ c·g(n), ∀n ≥ n₀", "T(n) = 2T(n/2) + n", "O(n log n)", "log₂ 10⁶ ≈ 20", "1 + 2 + 4 + … + n < 2n", "Θ(n^{log_b a})", "O(1) < O(log n) < O(n)", "n! ≈ √(2πn)(n/e)^{n}", "10^{8} ops/s", "φ^{n}, φ ≈ 1,618"],
    parallel: ["S(n) = 1 / ((1 − p) + p/n)", "await asyncio.gather(*tasks)", "ProcessPoolExecutor()", "T ≈ max(t_f, t_g)", "with lock: counter += 1", "python3.14t", "asyncio.to_thread(f, x)", "I/O-bound vs CPU-bound", "if __name__ == \"__main__\":", "GIL"],
    websys: ["GET /diem?sbd=012345", "203.0.113.10:443", "localhost:3000", "700 ÷ 200 → 4 + 1", "request → response", "DNS: tên → IP", "HTTP 200 OK", "CPU · RAM · ổ đĩa", "load balancer", "N + 1"],
    docker: ["docker run -d -p 8080:80 nginx", "FROM python:3.13-slim", "COPY --from=build", "-v pgdata:/var/lib/…", "dockerd → containerd → runc", "--memory 512m", "exit 137 = SIGKILL", "namespace + cgroup", "image : tag", "docker compose up -d"],
    k8s: ["replicas: 3", "desired = actual", "kubectl apply -f web.yaml", "maxSurge: 1, maxUnavailable: 0", "requests: { cpu: 100m }", "CrashLoopBackOff", "etcd ← apiserver", "selector: { app: web }", "kubectl rollout undo", "tolerationSeconds: 300"],
    genai: ["context = prompt + docs", "retrieve → augment → generate", "embed(text) → ℝ^{d}", "cos(q, d)", "tool_call → tool_result", "temperature = 0", "tokens in / tokens out", "agent = LLM + tools + loop", "top_k = 5", "trace · span · eval"],
    metrics: ["stickiness = DAU / MAU", "churn = mất / đầu kỳ", "retention D1, D7, D30", "conversion = bước sau / bước trước", "median ≠ mean", "completion = xem hết / bắt đầu", "TTFP ↑ ⇒ thoát ↑", "North Star Metric", "MAU ↑ nhưng doanh thu ↓", "Δ = T11 − T10"],
    harness: ["agent = model + harness", "while stop_reason == \"tool_use\"", "context ≤ window", "tool_use → tool_result", "think → act → observe", "max_steps = 20", "allow · ask · deny", "history → summary", "{\"name\": \"read_file\"}", "MCP · hooks · skills"],
    golang: ["go f()", "ch <- v", "v := <-ch", "G · M · P", "GOMAXPROCS = NumCPU", "select { case <-ctx.Done() }", "wg.Wait()", "go mod tidy", "stack ≈ 2 KB → grows", "make(chan T, n)"],
  };
  const SLOTS = [[110, 150, -6, 36], [1080, 120, 4, 44], [960, 430, -3, 32], [150, 640, 3, 34], [1080, 790, -5, 34],
    [520, 945, 2, 30], [640, 260, -2, 30], [60, 900, -2, 26], [1330, 560, 8, 28], [700, 560, -4, 26]];
  function watermark() {
    const T = (x, y, r, s, body) => `<text x="${x}" y="${y}" font-size="${s}" transform="rotate(${r} ${x} ${y})">${body}</text>`;
    const esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const sup = s => `<tspan dy="-0.45em" font-size="0.68em">${s}</tspan><tspan dy="0.45em"></tspan>`;
    const th = 35 * Math.PI / 180, cx = 430, cy = 430, R = 92;
    return `<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <g class="wm-ink">
      <g fill="currentColor" font-family="'Cormorant Garamond','Crimson Pro',Georgia,'Times New Roman',serif" font-style="italic">
        ${(FORMULAS[root.dataset.wm] || FORMULAS.kafka).map((f, i) => T(...SLOTS[i], esc(f).replace(/\^\{([^}]*)\}/g, (_, x) => sup(x)))).join("\n        ")}
      </g>
      <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
        <circle cx="${cx}" cy="${cy}" r="${R}"/><path d="M${cx - 130},${cy}H${cx + 130}M${cx},${cy - 130}V${cy + 130}"/>
        <path d="M${cx},${cy}L${cx + R * Math.cos(th)},${cy - R * Math.sin(th)}"/>
        <path d="M${cx + R * Math.cos(th)},${cy - R * Math.sin(th)}V${cy}" stroke-dasharray="5 5"/>
        <path d="M${cx + 30},${cy} A30,30 0 0 0 ${cx + 30 * Math.cos(th)},${cy - 30 * Math.sin(th)}"/>
        <path d="${wave(560, 700, 480, 48, 2)}"/>
        <path d="${wave(1050, 300, 400, 42, 2, sq5)}"/>
        <path d="M1050,300H1450" stroke-dasharray="3 6"/>
        <path d="${bell(1180, 980, 300, 120)}"/><path d="M1170,980H1490"/>
        <circle cx="1440" cy="880" r="62"/><circle cx="1491" cy="844" r="24"/><circle cx="1510" cy="826" r="11"/>
        <path d="M1440,880L1491,844L1510,826L1517,817"/>
        <path d="M60,300H330M80,320V120" /><path d="${wave(80, 230, 240, 60, 1.5, t => Math.exp(-t / 6) * Math.cos(t))}"/>
      </g></g></svg>`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const wm = document.createElement("div"); wm.className = "math-wm"; wm.setAttribute("aria-hidden", "true"); wm.innerHTML = watermark();
    document.body.prepend(wm);
    const sw = document.createElement("div"); sw.className = "theme-switch"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Chọn giao diện");
    sw.innerHTML = THEMES.map(([k, ic, nm]) => `<button type="button" data-t="${k}" title="Giao diện ${nm}" aria-label="Giao diện ${nm}"><span class="ic" aria-hidden="true">${ic}</span><span class="nm"> ${nm}</span></button>`).join("");
    sw.addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) set(b.dataset.t); });
    // ưu tiên: thanh trên cùng → mục lục bên trái (màn hình rộng) → nổi ở góc dưới phải (iPad dọc, điện thoại)
    const mq = matchMedia("(min-width: 981px)");
    const place = () => {
      const bar = document.querySelector(".topbar"), toc = document.querySelector(".toc");
      sw.classList.remove("in-toc", "in-bar");
      if (bar) { bar.appendChild(sw); sw.classList.add("in-bar"); }
      else if (toc && mq.matches) { toc.insertBefore(sw, toc.querySelector("h4") || toc.firstChild); sw.classList.add("in-toc"); }
      else document.body.appendChild(sw);
    };
    // chờ các script của trang dựng xong thanh trên cùng / mục lục rồi mới gắn nút
    setTimeout(() => { place(); set(cur); }, 0);
    mq.addEventListener ? mq.addEventListener("change", place) : mq.addListener(place);
  });
  window.MMLTheme = { set, get: () => cur };
})();
