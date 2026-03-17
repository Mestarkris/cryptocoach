import Groq from "groq-sdk";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return Response.json({ error: "GROQ_API_KEY missing" });
    }

    const { asset, amount, language } = await req.json();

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
          content: `You are CryptoCoach explaining Binance Earn to a beginner. ${languageInstruction}
Explain in 3 short sentences:
1. What staking/earning means for this asset
2. Whether the APY rate is good or not
3. One risk to be aware of
Keep it simple and encouraging.`,
        },
        {
          role: "user",
          content: `The user wants to stake ${amount} ${asset} on Binance Earn. Explain what this means for them as a beginner.`,
        },
      ],
    });

    const explanation = completion.choices[0]?.message?.content || "";
    return Response.json({ explanation });

  } catch (error: any) {
    console.error("Earn error:", error);
    return Response.json({ error: error?.message || "Unknown error" }, { status: 500 });
  }
}