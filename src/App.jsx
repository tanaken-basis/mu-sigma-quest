import React, { useMemo, useState, useEffect } from "react";

/**
 * 平均・標準偏差 推測ゲーム（単一ファイル App.jsx）
 * - Vite の src/App.jsx として使用可能
 * - 数直線上のデータ点 + ヒストグラム（等幅）を表示
 * - ヒストグラムのオン/オフ、階級の始まり・終わり・幅を調整可能
 * - データ数 N を指定してランダム生成（正規分布・一様分布）
 * - 平均と標準偏差をスライダー/数値入力で推測 → ボタンで採点（100点 & S/A/B/C/F）
 * - ここでは母平均・母標準偏差（母分散）で計算
 */

// セットアップ
// npm create vite@latest mu-sigma-quest -- --template react
// cd mu-sigma-quest
// npm i
// # src/App.jsx をこのコードで置き換え
// npm run dev

// 多言語辞書
const translations = {
  ja: {
    title: "平均・標準偏差 推測ゲーム",
    dataSettings: "データ設定",
    nPoints: "データ数 N",
    distType: "分布",
    normal: "正規",
    uniform: "一様",
    regenerate: "データ再生成",
    nextData: "次のデータ",
    vizSettings: "表示設定",
    showHistogram: "ヒストグラムを表示",
    domainStart: "階級の始まり",
    domainEnd: "階級の終わり",
    binWidth: "階級幅",
    binCount: "階級数",
    guessing: "推測（グラフ上の推測線が動きます）",
    guessMean: "平均 μ",
    guessStd: "標準偏差 σ",
    evaluate: "採点する",
    score: "得点",
    grade: "評価",
    trueValues: "正解値",
    mean: "平均",
    std: "標準偏差",
    help: "データを眺めて平均と標準偏差を推測してみよう！",
    toggleLang: "Language",
  },
  en: {
    title: "Guess the Mean & StdDev",
    dataSettings: "Data Settings",
    nPoints: "Number of points N",
    distType: "Distribution",
    normal: "Normal",
    uniform: "Uniform",
    regenerate: "Regenerate",
    nextData: "Next",
    vizSettings: "Visualization",
    showHistogram: "Show histogram",
    domainStart: "Bin start",
    domainEnd: "Bin end",
    binWidth: "Bin width",
    binCount: "Number of bins",
    guessing: "Guess (the guide lines move)",
    guessMean: "Guess Mean μ",
    guessStd: "Guess Std σ",
    evaluate: "Evaluate",
    score: "Score",
    grade: "Grade",
    trueValues: "True Values",
    mean: "Mean",
    std: "Std Dev",
    help: "Look at the data and guess the mean and standard deviation!",
    toggleLang: "Language",
  },
};

export default function App() {
  const [lang, setLang] = useState("ja");
  const t = (k) => (translations[lang] && translations[lang][k]) || k;

  // ========== データ生成の設定 ==========
  const [N, setN] = useState(25);
  const [dist, setDist] = useState("normal"); // "normal" | "uniform"
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));

  // ヒストグラムの設定（等幅）
  const [showHist, setShowHist] = useState(true);
  const [binCount, setBinCount] = useState(10);

  // 推測値
  const [guessMu, setGuessMu] = useState(0);
  const [guessSigma, setGuessSigma] = useState(1);

  // 採点結果
  const [score, setScore] = useState(null);
  const [grade, setGrade] = useState(null);

  // state: S 連続記録
  const [trophies, setTrophies] = useState(0);

  // 設定表示のトグル
  const [showSettings, setShowSettings] = useState(false);

  // ========== 疑似乱数（シード制御） ==========
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randn(rng) {
    // Box-Muller
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // ========== データ生成 ==========
  const data = useMemo(() => {
    const rng = mulberry32(seed);
    const arr = [];
    // 毎回ランダムな中心とスケールを付与
    const center = -2 + 4 * rng();    // おおよそ [-2, 2]
    const spread = 0.5 + 1.5 * rng(); // おおよそ [0.5, 2.0]
    if (dist === "normal") {
      for (let i = 0; i < N; i++) arr.push(center + spread * randn(rng));
    } else {
      const half = spread;                        // 一様の半幅
      for (let i = 0; i < N; i++) arr.push(center + (rng() * 2 - 1) * half);
    }
    return arr;
  }, [N, dist, seed]);

  // 真の平均・標準偏差（母集団として計算）
  const trueStats = useMemo(() => {
    const n = data.length;
    if (n === 0) return { mu: NaN, sigma: NaN };
    const mu = data.reduce((a, b) => a + b, 0) / n;
    const v = data.reduce((acc, x) => acc + (x - mu) ** 2, 0) / n; // 母分散
    const sigma = Math.sqrt(v);
    return { mu, sigma };
  }, [data]);

  // ===== 可視化スケール =====
  const width = 800;
  const height = 360;
  const pad = 40;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;

  const rawMin = useMemo(() => (data.length ? Math.min(...data) : -1), [data]);
  const rawMax = useMemo(() => (data.length ? Math.max(...data) : 1), [data]);
  const autoPad = Math.max(1e-3, (rawMax - rawMin) * 0.10 || 0.5);
  const domainMin = rawMin - autoPad;
  const domainMax = rawMax + autoPad;
  const range = domainMax - domainMin || 1;

  const sx = (x) => pad + ((x - domainMin) / range) * plotW;
  const sy = (y) => pad + (1 - y) * plotH; // 0..1 を縦に使う簡易スケール

  // ===== ヒストグラム =====
  const bins = useMemo(() => {
    const start = domainMin;
    const end = domainMax;
    const k = Math.max(1, Math.floor(binCount));
    const w = (end - start) / k;
    const edges = Array.from({ length: k + 1 }, (_, i) => start + i * w);
    const counts = Array.from({ length: k }, () => 0);
    for (const x of data) {
      const idx = Math.floor((x - start) / w);
      if (idx >= 0 && idx < k) counts[idx]++;
      else if (x === end) counts[k - 1]++; // 右端を含める
    }
    const maxC = Math.max(1, ...counts);
    return { edges, counts, maxC, k, w };
  }, [data, binCount, domainMin, domainMax]);

  // ===== 採点ロジック =====
  function evaluate() {
    const { mu, sigma } = trueStats;
    if (!Number.isFinite(mu) || !Number.isFinite(sigma)) return;

    // 誤差（レンジ正規化）
    const em = Math.abs(guessMu - mu) / range;       // 平均
    const es = Math.abs(guessSigma - sigma) / range; // 標準偏差

    // 厳しめスコア（平均をやや重め、非線形でペナルティ増）
    const composite = 0.7 * em + 0.3 * es;
    // const penalty = Math.min(1, Math.pow(composite, 0.9) * 2.2); // 厳しく
    const penalty = Math.min(1, Math.pow(composite, 0.95) * 1.9); // 易しく
    const sc = Math.max(0, (1 - penalty) * 100);

    setScore(Number(sc.toFixed(2)));

    const g = sc >= 95 ? "S" : sc >= 85 ? "A" : sc >= 75 ? "B" : sc >= 65 ? "C" : "F";
    setGrade(g);

    // S評価連続管理
    if (g === "S") {
      setTrophies((prev) => prev + 1);
    } else {
      setTrophies(0);
    }
  }

  // データ再生成(seed変更)のたびに推測値をランダム初期化
  useEffect(() => {
    const { mu, sigma } = trueStats;
    if (!Number.isFinite(mu) || !Number.isFinite(sigma)) return;
    const r = Math.random;

    // 平均はレンジの 10〜30% 程度ずらす（方向はランダム）
    const muJitter = (domainMax - domainMin) * (0.10 + 0.20 * r());
    const muSigned = r() < 0.5 ? -muJitter : muJitter;
    setGuessMu(mu + muSigned);

    // σ は 0.6〜1.4倍を基準に、レンジ下限を確保
    const base = Math.max((domainMax - domainMin) * 0.05, sigma);
    const sigmaScaled = base * (0.6 + 0.8 * r());
    setGuessSigma(Math.min(domainMax - domainMin, sigmaScaled));

    // 採点表示を消す
    setScore(null);
    setGrade(null);
  }, [seed, trueStats.mu, trueStats.sigma, domainMin, domainMax]);

  function TrophyDock({ count }) {
    const maxIcons = 8; // 並べる最大個数
    const icons = Math.min(count, maxIcons);
    const more = Math.max(0, count - maxIcons);

    return (
      <div
        style={{
          position: "fixed",
          left: 16,
          bottom: 16,
          zIndex: 50,
          padding: "8px 12px",
          borderRadius: 12,
          background: "rgba(255,255,255,0.92)",
          border: "1px solid rgba(0,0,0,0.15)",
          boxShadow: "0 6px 20px rgba(0,0,0,0.18)",
          backdropFilter: "blur(2px)",
          pointerEvents: "none", // クリックを邪魔しない
        }}
      >
        <div style={{ fontSize: 12, color: "#555", marginBottom: 4, textAlign: "center" }}>
          S-streak
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ fontSize: 20, lineHeight: 1 }}>
            {Array.from({ length: icons }).map((_, i) => (
              <span key={i}>🏆</span>
            ))}
            {more > 0 && <span style={{ marginLeft: 6, fontWeight: 800 }}>+{more}</span>}
            {count === 0 && <span>🏆×0</span>}
          </div>
        </div>
      </div>
    );
  }

  const numberFmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—");

  const gradeStyle = useMemo(() => {
    const base = { padding: "8px 12px", borderRadius: 12, fontWeight: 900, fontSize: 24, textAlign: "center" };
    switch (grade) {
      case "S": return { ...base, background: "#4caf50", color: "#fff", boxShadow: "0 0 20px rgba(76,175,80,0.5)" };
      case "A": return { ...base, background: "#2196f3", color: "#fff", boxShadow: "0 0 20px rgba(33,150,243,0.5)" };
      case "B": return { ...base, background: "#673ab7", color: "#fff", boxShadow: "0 0 20px rgba(103,58,183,0.4)" };
      case "C": return { ...base, background: "#ff9800", color: "#fff", boxShadow: "0 0 20px rgba(255,152,0,0.4)" };
      case "F": return { ...base, background: "#f44336", color: "#fff", boxShadow: "0 0 20px rgba(244,67,54,0.5)" };
      default: return base;
    }
  }, [grade]);

  {/* flashy overlay styles */ }
  <style>{`
    @keyframes pop {
      0% { transform: scale(0.9); opacity: .7; }
      60% { transform: scale(1.08); opacity: 1; }
      100% { transform: scale(1); opacity: 1; }
    }
    .score-pop { animation: pop 600ms ease-out; }
  `}</style>

  return (
    <div style={{ fontFamily: "ui-sans-serif, system-ui, -apple-system", padding: 16 }}>
      {/* ヘッダ */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>{t("title")}</h1>
        <div style={{ marginLeft: "auto" }}>
          <label>
            {t("toggleLang")}: {" "}
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="ja">日本語</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
      </div>
      <div style={{ color: "#555", marginTop: 4 }}>{t("help")}</div>

      {/* Top Controls: prominent bar */}
      <div style={{ marginTop: 12, padding: 12, border: "2px solid #1976d2", borderRadius: 12, background: "#e3f2fd" }}>

        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          alignItems: "center",
          textAlign: "center",
          gap: 12
        }}>
          <div style={{ fontSize: 20 }}>
            <label>
              {t("guessMean")}
              {/* ({numberFmt(domainMin)} ~ {numberFmt(domainMax)}) */}
              &nbsp;&nbsp;
              <input type="range" min={domainMin} max={domainMax} step={range / 200} value={guessMu} onChange={(e) => setGuessMu(Number(e.target.value))} />
              &nbsp;&nbsp;
              <input
                type="number"
                step={range / 200}
                value={Number(guessMu.toFixed(2))}
                onChange={(e) => setGuessMu(Number(e.target.value))}
                style={{ width: 120, fontSize: 20 }}
              />
            </label>
          </div>
          <div style={{ fontSize: 20 }}>
            <label>
              {t("guessStd")}
              {/* (0 ~ {numberFmt(range)}) */}
              &nbsp;&nbsp;
              <input type="range" min={0} max={range} step={range / 200} value={guessSigma} onChange={(e) => setGuessSigma(Math.max(0, Number(e.target.value)))} />
              &nbsp;&nbsp;
              <input
                type="number"
                min={0}
                step={range / 200}
                value={Number(guessSigma.toFixed(2))}
                onChange={(e) => setGuessSigma(Math.max(0, Number(e.target.value)))}
                style={{ width: 120, fontSize: 20 }}
              />
            </label>
          </div>

          <div>
            <button
              onClick={() => {
                if (score == null) {
                  evaluate(); // まだ採点していなければ採点
                } else {
                  setSeed(Math.floor(Math.random() * 1e9)); // 採点済なら次のデータへ
                  setScore(null);
                  setGrade(null);
                }
              }}
              style={{
                padding: "10px 14px", fontWeight: 800, fontSize: 20,
                border: "2px solid #d32f2f", background: "#ffebee", borderRadius: 8
              }}
            >
              {score == null ? "✅ " + t("evaluate") : "🔁 " + t("nextData")}
            </button>
          </div>
        </div>
      </div>

      {/* グラフ */}
      <div style={{ marginTop: 16, position: "relative", display: "flex", justifyContent: "center" }}>
        <svg width={width} height={height} style={{ background: "#fff", border: "1px solid #eee", borderRadius: 8 }}>

          {/* 軸 */}
          <line x1={sx(domainMin)} y1={sy(0)} x2={sx(domainMax)} y2={sy(0)} stroke="#222" />
          {Array.from({ length: 11 }).map((_, i) => {
            const x = domainMin + (range * i) / 10;
            return (
              <g key={i}>
                <line x1={sx(x)} y1={sy(0)} x2={sx(x)} y2={sy(0) + 6} stroke="#222" />
                <text x={sx(x)} y={sy(0) + 18} fontSize={16} textAnchor="middle">{x.toFixed(1)}</text>
              </g>
            );
          })}

          {/* ヒストグラム */}
          {showHist && (
            <g>
              {bins.counts.map((c, i) => {
                const x0 = bins.edges[i];
                const x1 = bins.edges[i + 1];
                const bw = sx(x1) - sx(x0);
                const h = (c / bins.maxC) * (plotH * 0.7);
                const x = sx(x0);
                const y = sy(0) - h; // 上に伸ばす
                return (
                  <rect key={i} x={x} y={y} width={bw - 1} height={h} fill="rgba(33,150,243,0.25)" stroke="#1e88e5" strokeWidth={0.5} />
                );
              })}
            </g>
          )}

          {/* 数直線上のデータ点 */}
          {data.map((v, i) => (
            <circle key={i} cx={sx(v)} cy={sy(0) - 4} r={3} fill="#555" />
          ))}

          {/* 推測ライン（平均） */}
          <line x1={sx(guessMu)} y1={sy(0) - plotH * 0.75} x2={sx(guessMu)} y2={sy(0) + 2} stroke="#2e7d32" strokeDasharray="6 4" strokeWidth={2} />
          <text x={sx(guessMu) + 6} y={sy(0) - plotH * 0.75 + 14} fontSize={16} fill="#2e7d32">μ={numberFmt(guessMu)}</text>

          {/* 推測バンド（±σ） */}
          <rect
            x={sx(guessMu - guessSigma)}
            y={sy(0) - 8}
            width={sx(guessMu + guessSigma) - sx(guessMu - guessSigma)}
            height={16}
            fill="rgba(46,125,50,0.18)"  /* 緑寄りの薄塗り */
            stroke="#2e7d32"
            strokeDasharray="4 3"
          />
          {/* 左右に分けて表示（下側） */}
          <text x={sx(guessMu - guessSigma)} y={sy(0) + 24} fontSize={16} fill="#2e7d32">μ−σ</text>
          <text x={sx(guessMu + guessSigma)} y={sy(0) + 24} fontSize={16} fill="#2e7d32" textAnchor="end">μ＋σ</text>

          {/* 真の平均・σ帯（評価後にうっすら出す） */}
          {score != null && (
            <g>
              <line x1={sx(trueStats.mu)} y1={sy(0) - plotH * 0.75} x2={sx(trueStats.mu)} y2={sy(0) + 2} stroke="#d32f2f" strokeDasharray="6 4" strokeWidth={2} />
              <text x={sx(trueStats.mu) + 6} y={sy(0) - plotH * 0.75 + 8} fontSize={16} fill="#d32f2f">μ₀={numberFmt(trueStats.mu)}</text>
              <rect
                x={sx(trueStats.mu - trueStats.sigma)}
                y={sy(0) - 8}
                width={sx(trueStats.mu + trueStats.sigma) - sx(trueStats.mu - trueStats.sigma)}
                height={16}
                fill="rgba(211,47,47,0.18)"  /* 赤寄りの薄塗り */
                stroke="#d32f2f"
                strokeDasharray="4 3"
              />
              {/* 左右に分けて表示（下側） */}
              <text x={sx(trueStats.mu - trueStats.sigma)} y={sy(0) + 32} fontSize={16} fill="#d32f2f">μ₀−σ₀</text>
              <text x={sx(trueStats.mu + trueStats.sigma)} y={sy(0) + 32} fontSize={16} fill="#d32f2f" textAnchor="end">μ₀＋σ₀</text>
            </g>
          )}
        </svg>

        {score != null && (
          <div
            className="score-pop"
            style={{
              position: "absolute", top: 10, right: 12,
              display: "flex", gap: 12, alignItems: "center",
              borderRadius: 14, padding: "10px 14px",
              color: "#fff",
              background:
                grade === "S" ? "linear-gradient(135deg,#00c853,#4caf50)"
                  : grade === "A" ? "linear-gradient(135deg,#2196f3,#42a5f5)"
                    : grade === "B" ? "linear-gradient(135deg,#673ab7,#7e57c2)"
                      : grade === "C" ? "linear-gradient(135deg,#ff9800,#ffb74d)"
                        : "linear-gradient(135deg,#f44336,#ef5350)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.25), 0 0 28px rgba(255,255,255,0.2) inset",
              border: "2px solid rgba(255,255,255,0.3)",
              backdropFilter: "blur(2px)"
            }}>
            <div style={{ fontSize: 28, fontWeight: 900 }}>
              {score >= 95 ? "🏆" : score >= 85 ? "🎉" : score >= 75 ? "✨" : score >= 65 ? "💪" : "🔥"} Score: {score}
            </div>
            <div style={{
              padding: "6px 10px", borderRadius: 10, fontWeight: 900, fontSize: 22,
              background: "rgba(0,0,0,0.18)", border: "2px solid rgba(255,255,255,0.35)"
            }}>
              {grade}
            </div>

          </div>
        )}

      </div>

      {/* 設定 */}
      <button
        onClick={() => setShowSettings(s => !s)}
        style={{ marginTop: 12, padding: "8px 12px", fontWeight: 800, borderRadius: 8 }}
      >
        {showSettings ? "▼ 設定を閉じる" : "▶ 設定を開く"}
      </button>

      {showSettings && (
        <section style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {/* 左：データ設定 */}
          <div>
            <div style={{ fontWeight: 700, marginTop: 16, marginBottom: 6 }}>{t("dataSettings")}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginLeft: 12 }}>
              <label style={{ marginTop: 8 }}>
                {t("nPoints")}
                <input type="number" min={5} max={1000} value={N} onChange={(e) => setN(Math.max(5, Math.min(1000, Number(e.target.value) || 5)))} style={{ width: 120, marginLeft: 8 }} />
              </label>
              <br />
              <label style={{ marginTop: 8 }}>
                {t("distType")}
                <select value={dist} onChange={(e) => setDist(e.target.value)} style={{ marginLeft: 8 }}>
                  <option value="normal">{t("normal")}</option>
                  <option value="uniform">{t("uniform")}</option>
                </select>
              </label>
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 700, marginTop: 16, marginBottom: 6 }}>{t("vizSettings")}</div>
            <label style={{ display: "block", marginTop: 8, marginBottom: 8, marginLeft: 12 }}>
              <input type="checkbox" checked={showHist} onChange={(e) => setShowHist(e.target.checked)} /> {t("showHistogram")}
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8, marginTop: 8, marginLeft: 12, maxWidth: 260 }}>
              <label>
                {t("binCount")}
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={binCount}
                  onChange={(e) => setBinCount(Math.max(2, Math.min(60, Number(e.target.value) || 10)))}
                  style={{ width: "80%", marginLeft: 8 }}
                />
              </label>
            </div>
          </div>

        </section>
      )}

      <TrophyDock count={trophies} />

    </div>
  );
}
