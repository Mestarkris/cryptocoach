import Groq from "groq-sdk";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return Response.json({ error: "DEBUG: GROQ_API_KEY is missing from .env.local" });
    }

    const { topic } = await req.json();

    const groq = new Groq({ apiKey });

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      max_tokens: 400,
      messages: [
        {
          role: "user",
          content: `Generate a beginner crypto quiz question about: ${topic}
Return ONLY valid JSON, no markdown, no explanation, no code blocks:
{
  "question": "question text here",
  "options": ["option A", "option B", "option C", "option D"],
  "correct": 0,
  "explanation": "why this answer is correct"
}`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    const cleaned = raw.replace(/```json|```/g, "").trim();

    return Response.json(JSON.parse(cleaned));

  } catch (error: any) {
    console.error("Groq quiz error:", error);
    return Response.json(
      { error: `DEBUG ERROR: ${error?.message || "Unknown error"}` },
      { status: 500 }
    );
  }
}