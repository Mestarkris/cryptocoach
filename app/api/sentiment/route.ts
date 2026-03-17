import Groq from "groq-sdk";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return Response.json({ error: "GROQ_API_KEY missing" });
    }

    const { prices, priceHistory, selectedAsset, language } = await req.json();

    const languageInstruction =
      language === "Pidgin"
        ? "Respond in Nigerian Pidgin English like a friendly Lagos street mentor."
        : language === "Yoruba"
        ? "Respond in simple everyday Yoruba."
        : language === "Hausa"
        ? "Respond in simple everyday Hausa."
        : language === "French"
        ? "Respond in simple clear French."
        : "Respond in clear simple English.";

    const groq = new Groq({ apiKey });

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content: `You are a crypto market sentiment analyst for beginners. ${languageInstruction}
Give a verdict in exactly this format — 3 short sentences max:
1. Current market mood (fearful/neutral/greedy)
2. What this means for the selected asset
3. One clear action advice for a beginner
Never give financial advice. Be direct and simple.`,
        },
        {
          role: "user",
          content: `Current prices: ${JSON.stringify(prices)}
Selected asset: ${selectedAsset}
Recent price trend (last 10 ticks): ${JSON.stringify(priceHistory[selectedAsset] || [])}
Analyze the market sentiment and give your verdict.`,
        },
      ],
    });

    const verdict = completion.choices[0]?.message?.content || "Market analysis unavailable.";
    return Response.json({ verdict });

  } catch (error: any) {
    console.error("Sentiment error:", error);
    return Response.json({ error: error?.message || "Unknown error" }, { status: 500 });
  }
}