"use client";
import { useState, useEffect, useRef } from "react";

const INITIAL_PRICES: Record<string, number> = {
  BTC: 63450,
  ETH: 3120,
  BNB: 598,
  SOL: 142,
};

const EARN_RATES: Record<string, number> = {
  BTC: 1.5,
  ETH: 3.2,
  BNB: 5.8,
  SOL: 6.5,
};

const TOPICS = [
  "market orders",
  "limit orders",
  "stop-loss orders",
  "DCA investing",
  "portfolio diversification",
  "crypto wallets",
  "blockchain basics",
];

const ROADMAP = [
  { id: "basics", title: "Crypto basics", desc: "What is blockchain, BTC, ETH", requires: null, done: true },
  { id: "wallets", title: "Wallets & security", desc: "Hot wallets, cold storage, keys", requires: "basics", done: true },
  { id: "orders", title: "Order types", desc: "Market, limit, stop-loss", requires: "wallets", done: false },
  { id: "risk", title: "Risk management", desc: "Position sizing, stop-loss strategy", requires: "orders", done: false },
  { id: "ta", title: "Technical analysis", desc: "Candlesticks, support & resistance", requires: "risk", done: false },
  { id: "futures", title: "Futures & leverage", desc: "Advanced — unlocks after risk mgmt", requires: "risk", done: false, locked: true },
];

const LANGUAGES = [
  { value: "English", label: "🇬🇧 English" },
  { value: "Pidgin", label: "🇳🇬 Pidgin" },
  { value: "Yoruba", label: "🟢 Yoruba" },
  { value: "Hausa", label: "🔵 Hausa" },
  { value: "French", label: "🇫🇷 French" },
];

type Trade = {
  id: number;
  asset: string;
  amount: number;
  price: number;
  type: string;
  time: string;
};

export default function Home() {
  const [tab, setTab] = useState<"dashboard" | "simulator" | "sentiment" | "earn" | "quiz" | "roadmap">("dashboard");
  const [prices, setPrices] = useState(INITIAL_PRICES);
  const [priceHistory, setPriceHistory] = useState<Record<string, number[]>>({ BTC: [63450], ETH: [3120], BNB: [598], SOL: [142] });
  const [balance, setBalance] = useState(10000);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [coachMsg, setCoachMsg] = useState("Welcome to CryptoCoach! I am your personal AI trading coach. Place a paper trade or take a quiz to get started.");
  const [coachLoading, setCoachLoading] = useState(false);
  const [quiz, setQuiz] = useState<any>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [answered, setAnswered] = useState<number | null>(null);
  const [asset, setAsset] = useState("BTC");
  const [amount, setAmount] = useState(500);
  const [orderType, setOrderType] = useState("Market order");
  const [completedTopics, setCompletedTopics] = useState<string[]>(["basics", "wallets"]);
  const [language, setLanguage] = useState("English");
  const [sentimentScore, setSentimentScore] = useState(50);
  const [sentimentVerdict, setSentimentVerdict] = useState("");
  const [sentimentLoading, setSentimentLoading] = useState(false);
  const [sentimentAsset, setSentimentAsset] = useState("BTC");
  const [earnAsset, setEarnAsset] = useState("BNB");
  const [earnAmount, setEarnAmount] = useState(1);
  const [earnExplanation, setEarnExplanation] = useState("");
  const [earnLoading, setEarnLoading] = useState(false);
  const [compoundYears, setCompoundYears] = useState(3);
  const priceHistoryRef = useRef(priceHistory);

  useEffect(() => { priceHistoryRef.current = priceHistory; }, [priceHistory]);

  useEffect(() => {
    const symbols = ["btcusdt", "ethusdt", "bnbusdt", "solusdt"];
    const streams = symbols.map((s) => `${s}@ticker`).join("/");
    const ws = new WebSocket(
      `wss://stream.binance.com:9443/stream?streams=${streams}`
    );

    ws.onmessage = (event) => {
      const { data } = JSON.parse(event.data);
      if (!data) return;

      const symbolMap: Record<string, string> = {
        BTCUSDT: "BTC",
        ETHUSDT: "ETH",
        BNBUSDT: "BNB",
        SOLUSDT: "SOL",
      };

      const sym = symbolMap[data.s];
      if (!sym) return;

      const newPrice = parseFloat(parseFloat(data.c).toFixed(2));

      setPrices((prev) => {
        const updated = { ...prev, [sym]: newPrice };
        const btcChange = updated.BTC - prev.BTC;
        setSentimentScore((s) =>
          Math.min(100, Math.max(0, s + btcChange * 0.01))
        );
        return updated;
      });

      setPriceHistory((hist) => {
        const arr = [...(hist[sym] || []), newPrice];
        return { ...hist, [sym]: arr.slice(-10) };
      });
    };

    ws.onerror = () => {
      console.log("WebSocket error — falling back to simulated prices");
    };

    return () => ws.close();
  }, []);

  async function askCoach(message: string, context = {}) {
    setCoachLoading(true);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: message, userContext: { level: "beginner", language, ...context } }),
      });
      const data = await res.json();
      setCoachMsg(data.message);
    } catch { setCoachMsg("Could not reach the coach right now. Please try again."); }
    setCoachLoading(false);
  }

  async function analyzeSentiment() {
    setSentimentLoading(true);
    setSentimentVerdict("");
    try {
      const res = await fetch("/api/sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prices, priceHistory: priceHistoryRef.current, selectedAsset: sentimentAsset, language }),
      });
      const data = await res.json();
      setSentimentVerdict(data.verdict || data.error || "Analysis unavailable.");
    } catch { setSentimentVerdict("Could not analyze sentiment right now."); }
    setSentimentLoading(false);
  }

  async function getEarnExplanation() {
    setEarnLoading(true);
    setEarnExplanation("");
    try {
      const res = await fetch("/api/earn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset: earnAsset, amount: earnAmount, language }),
      });
      const data = await res.json();
      setEarnExplanation(data.explanation || data.error || "Explanation unavailable.");
    } catch { setEarnExplanation("Could not load explanation right now."); }
    setEarnLoading(false);
  }

  function handleLanguageChange(newLang: string) {
    setLanguage(newLang);
    setTimeout(() => {
      askCoach("Greet the user warmly and tell them you are their CryptoCoach. Introduce yourself briefly.", { language: newLang });
    }, 100);
  }

  async function placeTrade() {
    if (amount > balance) { setCoachMsg("You do not have enough balance for this trade. Try a smaller amount."); return; }
    if (amount < 10) { setCoachMsg("Minimum trade size is $10."); return; }
    const trade: Trade = { id: Date.now(), asset, amount, price: prices[asset], type: orderType, time: new Date().toLocaleTimeString() };
    setTrades((t) => [trade, ...t]);
    setBalance((b) => b - amount);
    await askCoach(`I just placed a ${orderType} to buy $${amount} of ${asset} at $${prices[asset]}. What should I know?`, { currentAction: `placed a ${orderType} on ${asset}`, positions: [trade] });
  }

  async function loadQuiz() {
    setQuizLoading(true); setAnswered(null); setQuiz(null);
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    try {
      const res = await fetch("/api/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic }) });
      setQuiz(await res.json());
    } catch { setQuiz({ error: "Failed to load quiz. Try again." }); }
    setQuizLoading(false);
  }

  function handleAnswer(index: number) {
    if (answered !== null) return;
    setAnswered(index);
    askCoach(`A beginner answered a quiz. Question: "${quiz.question}". They chose: "${quiz.options[index]}". Correct: "${quiz.options[quiz.correct]}". Give brief encouraging feedback.`);
  }

  // Earn calculations
  const apy = EARN_RATES[earnAsset] || 0;
  const assetPrice = prices[earnAsset] || 0;
  const earnValueUSD = earnAmount * assetPrice;
  const dailyEarnUSD = (earnValueUSD * apy) / 100 / 365;
  const monthlyEarnUSD = dailyEarnUSD * 30;
  const yearlyEarnUSD = dailyEarnUSD * 365;
  const dailyEarnAsset = earnAmount * apy / 100 / 365;

  // Compound projection
  function getCompoundValue(years: number) {
    return earnValueUSD * Math.pow(1 + apy / 100, years);
  }

  const totalPnL = trades.reduce((sum, t) => sum + ((prices[t.asset] - t.price) / t.price) * t.amount, 0);

  function getSentimentLabel(score: number) {
    if (score < 20) return "Extreme Fear";
    if (score < 40) return "Fear";
    if (score < 60) return "Neutral";
    if (score < 80) return "Greed";
    return "Extreme Greed";
  }

  function getSentimentColor(score: number) {
    if (score < 20) return "#f6465d";
    if (score < 40) return "#ff9500";
    if (score < 60) return "#848E9C";
    if (score < 80) return "#8BC34A";
    return "#0ECB81";
  }

  function getTrendIcon(sym: string) {
    const hist = priceHistory[sym] || [];
    if (hist.length < 2) return { icon: "●", color: "#848E9C" };
    const change = ((hist[hist.length - 1] - hist[0]) / hist[0]) * 100;
    if (change > 0.1) return { icon: "▲", color: "#0ECB81" };
    if (change < -0.1) return { icon: "▼", color: "#f6465d" };
    return { icon: "●", color: "#848E9C" };
  }

  const S = {
    page: { minHeight: "100vh", background: "#0B0E11", color: "#EAECEF", fontFamily: "system-ui, -apple-system, sans-serif" } as React.CSSProperties,
    inner: { maxWidth: 720, margin: "0 auto", padding: "20px 16px" } as React.CSSProperties,
    header: { display: "flex", alignItems: "center", gap: 12, marginBottom: 24 } as React.CSSProperties,
    logo: { width: 42, height: 42, background: "#F0B90B", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 20, color: "#000", flexShrink: 0 } as React.CSSProperties,
    coachBox: { background: "#1E2026", border: "1px solid #2B2F36", borderLeft: "3px solid #F0B90B", borderRadius: 10, padding: "14px 16px", marginBottom: 20 } as React.CSSProperties,
    tabBar: { display: "flex", gap: 3, marginBottom: 20, background: "#1E2026", borderRadius: 8, padding: 4, overflowX: "auto" as const } as React.CSSProperties,
    card: { background: "#1E2026", border: "1px solid #2B2F36", borderRadius: 10, padding: "14px 16px", marginBottom: 14 } as React.CSSProperties,
    cardTitle: { fontSize: 13, fontWeight: 600, color: "#EAECEF", marginBottom: 12 } as React.CSSProperties,
    metricGrid: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 } as React.CSSProperties,
    metric: { background: "#2B2F36", borderRadius: 8, padding: "12px 14px" } as React.CSSProperties,
    metricLabel: { fontSize: 11, color: "#848E9C", marginBottom: 4 } as React.CSSProperties,
    divider: { borderBottom: "1px solid #2B2F36" } as React.CSSProperties,
    input: { width: "100%", padding: "9px 12px", background: "#2B2F36", border: "1px solid #474D57", borderRadius: 6, color: "#EAECEF", fontSize: 13, outline: "none" } as React.CSSProperties,
    select: { width: "100%", padding: "9px 12px", background: "#2B2F36", border: "1px solid #474D57", borderRadius: 6, color: "#EAECEF", fontSize: 13, outline: "none" } as React.CSSProperties,
    btnYellow: { width: "100%", padding: "12px", background: "#F0B90B", border: "none", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: "pointer", color: "#000" } as React.CSSProperties,
    btnGhost: { padding: "7px 14px", background: "transparent", border: "1px solid #2B2F36", borderRadius: 6, color: "#848E9C", fontSize: 12, cursor: "pointer" } as React.CSSProperties,
  };

  function TabBtn({ id, label }: { id: typeof tab; label: string }) {
    return (
      <button onClick={() => setTab(id)} style={{ flex: 1, padding: "8px 4px", background: tab === id ? "#2B2F36" : "transparent", border: "none", borderRadius: 6, color: tab === id ? "#F0B90B" : "#848E9C", fontWeight: tab === id ? 700 : 400, cursor: "pointer", fontSize: 11, whiteSpace: "nowrap" as const }}>
        {label}
      </button>
    );
  }

  return (
    <main style={S.page}>
      <div style={S.inner}>

        {/* Header */}
        <div style={S.header}>
          <div style={S.logo}>C</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 20 }}>CryptoCoach AI</div>
            <div style={{ fontSize: 12, color: "#848E9C" }}>Powered by Groq · Built for Binance</div>
          </div>
          <select value={language} onChange={(e) => handleLanguageChange(e.target.value)}
            style={{ padding: "7px 10px", background: "#1E2026", border: "1px solid #2B2F36", borderRadius: 8, color: "#EAECEF", fontSize: 13, cursor: "pointer", outline: "none" }}>
            {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>

        {/* Coach Bubble */}
        <div style={S.coachBox}>
          <div style={{ fontSize: 10, color: "#F0B90B", fontWeight: 700, marginBottom: 6, letterSpacing: "0.08em" }}>AI COACH · {language.toUpperCase()}</div>
          <div style={{ fontSize: 14, color: coachLoading ? "#848E9C" : "#EAECEF", lineHeight: 1.7, minHeight: 22 }}>
            {coachLoading ? "Thinking..." : coachMsg}
          </div>
          <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={S.btnGhost} onClick={() => askCoach("Give me one important tip for a crypto beginner today.")}>Get a tip</button>
            <button style={S.btnGhost} onClick={() => askCoach("What is the biggest mistake beginners make when trading crypto?")}>Common mistakes</button>
            <button style={S.btnGhost} onClick={() => askCoach("Explain what Binance Earn is and how staking works for beginners.")}>What is Binance Earn?</button>
          </div>
        </div>

        {/* Tab Bar */}
        <div style={S.tabBar}>
          <TabBtn id="dashboard" label="Dashboard" />
          <TabBtn id="simulator" label="Simulator" />
          <TabBtn id="sentiment" label="Sentiment" />
          <TabBtn id="earn" label="Earn" />
          <TabBtn id="quiz" label="Quiz" />
          <TabBtn id="roadmap" label="Roadmap" />
        </div>

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div>
            <div style={S.metricGrid}>
              <div style={S.metric}><div style={S.metricLabel}>Paper balance</div><div style={{ fontSize: 18, fontWeight: 700 }}>${balance.toLocaleString()}</div></div>
              <div style={S.metric}><div style={S.metricLabel}>Total P&L</div><div style={{ fontSize: 18, fontWeight: 700, color: totalPnL >= 0 ? "#0ECB81" : "#F6465D" }}>{totalPnL >= 0 ? "+" : ""}${totalPnL.toFixed(2)}</div></div>
              <div style={S.metric}><div style={S.metricLabel}>Open trades</div><div style={{ fontSize: 18, fontWeight: 700 }}>{trades.length}</div></div>
            </div>
            <div style={{ ...S.card, marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={S.cardTitle}>Market sentiment</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: getSentimentColor(sentimentScore) }}>{getSentimentLabel(sentimentScore)}</div>
              </div>
              <div style={{ height: 8, background: "#2B2F36", borderRadius: 99, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${sentimentScore}%`, background: getSentimentColor(sentimentScore), borderRadius: 99, transition: "width 1s, background 1s" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span style={{ fontSize: 10, color: "#f6465d" }}>Extreme Fear</span>
                <span style={{ fontSize: 10, color: "#0ECB81" }}>Extreme Greed</span>
              </div>
            </div>
            <div style={S.card}>
              <div style={S.cardTitle}>Live market prices</div>
              {Object.entries(prices).map(([sym, price], i) => {
                const trend = getTrendIcon(sym);
                return (
                  <div key={sym}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#2B2F36", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#F0B90B" }}>{sym[0]}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{sym}</div>
                          <div style={{ fontSize: 11, color: "#848E9C" }}>{sym === "BTC" ? "Bitcoin" : sym === "ETH" ? "Ethereum" : sym === "BNB" ? "Binance Coin" : "Solana"}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 600 }}>${price.toLocaleString()}</div>
                        <div style={{ fontSize: 12, color: trend.color }}>{trend.icon} Trend</div>
                      </div>
                    </div>
                    {i < Object.entries(prices).length - 1 && <div style={S.divider} />}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── EARN TAB ── */}
        {tab === "earn" && (
          <div>
            {/* Header card */}
            <div style={{ ...S.card, borderLeft: "3px solid #F0B90B" }}>
              <div style={{ fontSize: 11, color: "#F0B90B", fontWeight: 700, marginBottom: 6, letterSpacing: "0.08em" }}>BINANCE EARN SIMULATOR</div>
              <div style={{ fontSize: 13, color: "#848E9C", lineHeight: 1.6 }}>
                See how much you can earn by staking your crypto on Binance Earn. These are estimated APY rates — actual rates may vary.
              </div>
            </div>

            {/* APY rates */}
            <div style={S.card}>
              <div style={S.cardTitle}>Current estimated APY rates</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {Object.entries(EARN_RATES).map(([sym, rate]) => (
                  <div key={sym} onClick={() => setEarnAsset(sym)}
                    style={{ background: earnAsset === sym ? "#2B2F36" : "#16181D", border: `1px solid ${earnAsset === sym ? "#F0B90B" : "#2B2F36"}`, borderRadius: 8, padding: "12px 14px", cursor: "pointer" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{sym}</div>
                        <div style={{ fontSize: 11, color: "#848E9C", marginTop: 2 }}>${prices[sym]?.toLocaleString()}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 18, fontWeight: 800, color: "#0ECB81" }}>{rate}%</div>
                        <div style={{ fontSize: 10, color: "#848E9C" }}>APY</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculator */}
            <div style={S.card}>
              <div style={S.cardTitle}>Earnings calculator — {earnAsset}</div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "#848E9C", marginBottom: 6 }}>Amount of {earnAsset} to stake</div>
                <input style={S.input} type="number" value={earnAmount} min={0.001} step={0.1}
                  onChange={(e) => setEarnAmount(parseFloat(e.target.value) || 0)} />
                <div style={{ fontSize: 12, color: "#848E9C", marginTop: 6 }}>
                  Value: <span style={{ color: "#EAECEF", fontWeight: 600 }}>${earnValueUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  {" "}· APY: <span style={{ color: "#0ECB81", fontWeight: 600 }}>{apy}%</span>
                </div>
              </div>

              {/* Earnings breakdown */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                <div style={S.metric}>
                  <div style={S.metricLabel}>Daily</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0ECB81" }}>${dailyEarnUSD.toFixed(4)}</div>
                  <div style={{ fontSize: 10, color: "#848E9C", marginTop: 2 }}>{dailyEarnAsset.toFixed(6)} {earnAsset}</div>
                </div>
                <div style={S.metric}>
                  <div style={S.metricLabel}>Monthly</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0ECB81" }}>${monthlyEarnUSD.toFixed(2)}</div>
                  <div style={{ fontSize: 10, color: "#848E9C", marginTop: 2 }}>{(dailyEarnAsset * 30).toFixed(4)} {earnAsset}</div>
                </div>
                <div style={S.metric}>
                  <div style={S.metricLabel}>Yearly</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0ECB81" }}>${yearlyEarnUSD.toFixed(2)}</div>
                  <div style={{ fontSize: 10, color: "#848E9C", marginTop: 2 }}>{(dailyEarnAsset * 365).toFixed(4)} {earnAsset}</div>
                </div>
              </div>

              {/* Compound projector */}
              <div style={{ background: "#16181D", border: "1px solid #2B2F36", borderRadius: 8, padding: "12px 14px", marginBottom: 14 }}>
                <div style={{ fontSize: 12, color: "#848E9C", marginBottom: 10 }}>Compound growth projector</div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: "#848E9C", whiteSpace: "nowrap" }}>Years:</span>
                  <input type="range" min={1} max={10} value={compoundYears} onChange={(e) => setCompoundYears(Number(e.target.value))}
                    style={{ flex: 1 }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#EAECEF", minWidth: 20 }}>{compoundYears}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[1, compoundYears, 10].map((yr) => (
                    <div key={yr} style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 10, color: "#848E9C", marginBottom: 3 }}>{yr} year{yr > 1 ? "s" : ""}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: yr === compoundYears ? "#F0B90B" : "#0ECB81" }}>
                        ${getCompoundValue(yr).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button style={S.btnYellow} onClick={getEarnExplanation}>
                {earnLoading ? "Loading explanation..." : `Explain ${earnAsset} staking to me`}
              </button>
            </div>

            {/* AI Explanation */}
            {earnExplanation && !earnLoading && (
              <div style={{ ...S.card, borderLeft: "3px solid #0ECB81" }}>
                <div style={{ fontSize: 10, color: "#0ECB81", fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>AI EXPLANATION · {language.toUpperCase()}</div>
                <div style={{ fontSize: 14, color: "#EAECEF", lineHeight: 1.7 }}>{earnExplanation}</div>
              </div>
            )}
            {earnLoading && (
              <div style={{ ...S.card }}>
                <div style={{ color: "#848E9C", fontSize: 14 }}>Loading AI explanation...</div>
              </div>
            )}

            {/* Risk notice */}
            <div style={{ background: "#2b1d0d", border: "1px solid #ff9500", borderRadius: 8, padding: "12px 14px", fontSize: 12, color: "#ff9500", lineHeight: 1.6 }}>
              ⚠️ This is a simulator using estimated APY rates. Real Binance Earn rates change frequently. Always check the official Binance Earn page before staking real funds.
            </div>
          </div>
        )}

        {/* ── SENTIMENT TAB ── */}
        {tab === "sentiment" && (
          <div>
            <div style={S.card}>
              <div style={S.cardTitle}>Market fear & greed index</div>
              <div style={{ textAlign: "center", padding: "10px 0 20px" }}>
                <div style={{ fontSize: 52, fontWeight: 800, color: getSentimentColor(sentimentScore), lineHeight: 1 }}>{Math.round(sentimentScore)}</div>
                <div style={{ fontSize: 18, fontWeight: 600, color: getSentimentColor(sentimentScore), marginTop: 4 }}>{getSentimentLabel(sentimentScore)}</div>
              </div>
              <div style={{ height: 12, background: "linear-gradient(to right, #f6465d, #ff9500, #848E9C, #8BC34A, #0ECB81)", borderRadius: 99, marginBottom: 6, position: "relative" }}>
                <div style={{ position: "absolute", top: -4, width: 20, height: 20, background: "#fff", borderRadius: "50%", border: `3px solid ${getSentimentColor(sentimentScore)}`, left: `calc(${sentimentScore}% - 10px)`, transition: "left 1s" }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                <span style={{ fontSize: 11, color: "#f6465d" }}>0 Extreme Fear</span>
                <span style={{ fontSize: 11, color: "#0ECB81" }}>100 Extreme Greed</span>
              </div>
            </div>
            <div style={S.card}>
              <div style={S.cardTitle}>Asset trend indicators</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {Object.entries(prices).map(([sym, price]) => {
                  const trend = getTrendIcon(sym);
                  const hist = priceHistory[sym] || [];
                  const change = hist.length > 1 ? ((hist[hist.length - 1] - hist[0]) / hist[0] * 100).toFixed(3) : "0.000";
                  return (
                    <div key={sym} onClick={() => setSentimentAsset(sym)}
                      style={{ background: sentimentAsset === sym ? "#2B2F36" : "#16181D", border: `1px solid ${sentimentAsset === sym ? "#F0B90B" : "#2B2F36"}`, borderRadius: 8, padding: "12px", cursor: "pointer" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{sym}</div>
                        <div style={{ fontSize: 18, color: trend.color }}>{trend.icon}</div>
                      </div>
                      <div style={{ fontSize: 13, color: "#EAECEF", marginTop: 4 }}>${price.toLocaleString()}</div>
                      <div style={{ fontSize: 11, color: trend.color, marginTop: 2 }}>{Number(change) >= 0 ? "+" : ""}{change}% recent</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={S.card}>
              <div style={S.cardTitle}>AI sentiment verdict — {sentimentAsset}</div>
              {sentimentVerdict && !sentimentLoading && (
                <div style={{ background: "#2B2F36", borderLeft: "3px solid #F0B90B", borderRadius: 8, padding: "12px 14px", marginBottom: 14, fontSize: 14, color: "#EAECEF", lineHeight: 1.7 }}>
                  <div style={{ fontSize: 10, color: "#F0B90B", fontWeight: 700, marginBottom: 6, letterSpacing: "0.08em" }}>AI VERDICT · {language.toUpperCase()}</div>
                  {sentimentVerdict}
                </div>
              )}
              {sentimentLoading && <div style={{ color: "#848E9C", fontSize: 14, marginBottom: 14 }}>Analyzing market sentiment...</div>}
              {sentimentScore < 25 && <div style={{ background: "#2b0d12", border: "1px solid #f6465d", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#f6465d" }}>⚠️ Extreme Fear — High risk for new traders.</div>}
              {sentimentScore > 80 && <div style={{ background: "#0d2b1f", border: "1px solid #0ECB81", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#0ECB81" }}>⚠️ Extreme Greed — Watch out for FOMO trades.</div>}
              <button style={S.btnYellow} onClick={analyzeSentiment}>{sentimentLoading ? "Analyzing..." : `Analyze ${sentimentAsset} sentiment`}</button>
            </div>
          </div>
        )}

        {/* ── SIMULATOR ── */}
        {tab === "simulator" && (
          <div>
            {sentimentScore < 30 && <div style={{ background: "#2b0d12", border: "1px solid #f6465d", borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#f6465d" }}>⚠️ Market is in Fear zone — Consider waiting before placing a trade.</div>}
            <div style={S.card}>
              <div style={S.cardTitle}>Place a paper trade</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#848E9C", marginBottom: 6 }}>Asset</div>
                  <select style={S.select} value={asset} onChange={(e) => setAsset(e.target.value)}>{Object.keys(prices).map((s) => <option key={s}>{s}</option>)}</select>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#848E9C", marginBottom: 6 }}>Order type</div>
                  <select style={S.select} value={orderType} onChange={(e) => { setOrderType(e.target.value); askCoach(`Explain what a ${e.target.value} is in simple terms for a beginner.`); }}>
                    <option>Market order</option><option>Limit order</option><option>Stop-loss</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "#848E9C", marginBottom: 6 }}>Amount in USD — available: ${balance.toLocaleString()}</div>
                <input style={S.input} type="number" value={amount} min={10} max={balance} onChange={(e) => setAmount(Number(e.target.value))} />
              </div>
              <div style={{ fontSize: 12, color: "#848E9C", marginBottom: 14 }}>
                Current {asset}: <span style={{ color: "#EAECEF", fontWeight: 600 }}>${prices[asset].toLocaleString()}</span> · Approx <span style={{ color: "#F0B90B", fontWeight: 600 }}>{(amount / prices[asset]).toFixed(6)} {asset}</span>
              </div>
              <button style={S.btnYellow} onClick={placeTrade}>Execute paper trade</button>
            </div>
            {trades.length > 0 && (
              <div style={S.card}>
                <div style={S.cardTitle}>Your open positions</div>
                {trades.map((t, i) => {
                  const pnl = ((prices[t.asset] - t.price) / t.price) * t.amount;
                  return (
                    <div key={t.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0" }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>{t.asset} · {t.type}</div>
                          <div style={{ fontSize: 12, color: "#848E9C", marginTop: 2 }}>Entry ${t.price.toLocaleString()} · Size ${t.amount} · {t.time}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontWeight: 700, color: pnl >= 0 ? "#0ECB81" : "#F6465D" }}>{pnl >= 0 ? "+" : ""}${pnl.toFixed(2)}</div>
                          <div style={{ fontSize: 11, color: "#848E9C" }}>{((pnl / t.amount) * 100).toFixed(2)}%</div>
                        </div>
                      </div>
                      {i < trades.length - 1 && <div style={S.divider} />}
                    </div>
                  );
                })}
              </div>
            )}
            {trades.length === 0 && <div style={{ textAlign: "center", color: "#848E9C", fontSize: 13, padding: "20px 0" }}>No trades yet. Place your first paper trade above.</div>}
          </div>
        )}

        {/* ── QUIZ ── */}
        {tab === "quiz" && (
          <div>
            <div style={S.card}>
              <div style={S.cardTitle}>AI-generated quiz</div>
              {!quiz && !quizLoading && (
                <div>
                  <div style={{ fontSize: 13, color: "#848E9C", marginBottom: 16, lineHeight: 1.6 }}>Each question is generated by AI based on real crypto concepts.</div>
                  <button style={S.btnYellow} onClick={loadQuiz}>Generate a question</button>
                </div>
              )}
              {quizLoading && <div style={{ color: "#848E9C", fontSize: 14, padding: "10px 0" }}>Generating your question...</div>}
              {quiz && !quiz.error && (
                <div>
                  <div style={{ fontSize: 14, lineHeight: 1.7, color: "#EAECEF", marginBottom: 18 }}>{quiz.question}</div>
                  {quiz.options?.map((opt: string, i: number) => {
                    let bg = "#2B2F36", border = "#474D57", color = "#EAECEF";
                    if (answered !== null) {
                      if (i === quiz.correct) { bg = "#0d2b1f"; border = "#0ECB81"; color = "#0ECB81"; }
                      else if (i === answered) { bg = "#2b0d12"; border = "#F6465D"; color = "#F6465D"; }
                      else { color = "#848E9C"; }
                    }
                    return (
                      <div key={i} onClick={() => handleAnswer(i)}
                        style={{ padding: "11px 14px", borderRadius: 8, marginBottom: 8, cursor: answered === null ? "pointer" : "default", fontSize: 14, border: `1px solid ${border}`, background: bg, color, transition: "all 0.15s" }}>
                        <span style={{ fontWeight: 600, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt}
                      </div>
                    );
                  })}
                  {answered !== null && (
                    <div>
                      <div style={{ fontSize: 13, color: "#848E9C", marginTop: 10, lineHeight: 1.6, padding: "10px 14px", background: "#2B2F36", borderRadius: 8 }}>{quiz.explanation}</div>
                      <button style={{ ...S.btnYellow, marginTop: 12 }} onClick={loadQuiz}>Next question</button>
                    </div>
                  )}
                </div>
              )}
              {quiz?.error && <div><div style={{ color: "#F6465D", fontSize: 13, marginBottom: 12 }}>{quiz.error}</div><button style={S.btnYellow} onClick={loadQuiz}>Try again</button></div>}
            </div>
          </div>
        )}

        {/* ── ROADMAP ── */}
        {tab === "roadmap" && (
          <div>
            <div style={S.card}>
              <div style={S.cardTitle}>Your learning roadmap</div>
              {ROADMAP.map((step, i) => {
                const unlocked = !step.requires || completedTopics.includes(step.requires);
                const done = completedTopics.includes(step.id) || step.done;
                return (
                  <div key={step.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 0" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, background: done ? "#0d2b1f" : step.locked ? "#1a1a1a" : unlocked ? "#fef9c3" : "#1E2026", color: done ? "#0ECB81" : step.locked ? "#444" : unlocked ? "#b07a00" : "#848E9C", border: done ? "1px solid #0ECB81" : step.locked ? "1px solid #333" : unlocked ? "1px solid #F0B90B" : "1px solid #2B2F36" }}>
                        {done ? "✓" : step.locked ? "🔒" : i + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: step.locked ? "#444" : "#EAECEF" }}>{step.title}</div>
                        <div style={{ fontSize: 12, color: "#848E9C", marginTop: 2 }}>{step.desc}</div>
                      </div>
                      <div style={{ fontSize: 11, padding: "3px 10px", borderRadius: 99, background: done ? "#0d2b1f" : step.locked ? "#1a1a1a" : unlocked ? "#fef9c3" : "#1E2026", color: done ? "#0ECB81" : step.locked ? "#555" : unlocked ? "#b07a00" : "#848E9C" }}>
                        {done ? "Done" : step.locked ? "Locked" : unlocked ? "In progress" : "Locked"}
                      </div>
                    </div>
                    {i < ROADMAP.length - 1 && <div style={S.divider} />}
                  </div>
                );
              })}
            </div>
            <div style={{ ...S.card, borderLeft: "3px solid #F0B90B" }}>
              <div style={{ fontSize: 11, color: "#F0B90B", fontWeight: 700, marginBottom: 8, letterSpacing: "0.08em" }}>AI COACH · {language.toUpperCase()}</div>
              <div style={{ fontSize: 13, color: "#848E9C", lineHeight: 1.7 }}>Futures and leverage are locked until you complete Risk Management. This is intentional — traders who skip risk management lose money fast.</div>
              <button style={{ ...S.btnGhost, marginTop: 12 }} onClick={() => askCoach("Why is risk management the most important skill for a new crypto trader?")}>Ask coach about risk management</button>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}