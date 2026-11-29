import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";

const SYSTEM = "Ты помощник зоотехника молочной фермы. Отвечай по-русски, кратко, списком. Не ставь диагнозов и не называй болезней: только указывай, какие отклонения в данных стоит проверить и что осмотреть. Опирайся только на переданные данные, не выдумывай цифр.";

export async function briefFromData(task: string, data: unknown): Promise<{ text: string } | { error: string }> {
  try {
    const r = await generateResponse({
      model: "openai/gpt-6.1-sol",
      instructions: SYSTEM,
      input: `${task}\n\nДанные (JSON):\n${JSON.stringify(data).slice(0, 60000)}`,
    });
    const out = (r as { output?: { type: string; content?: { type: string; text?: string }[] }[] }).output ?? [];
    const text = out.flatMap((o) => o.content ?? []).filter((c) => c.type === "output_text").map((c) => c.text ?? "").join("\n").trim();
    return text ? { text } : { error: "Модель не вернула ответ" };
  } catch (e) {
    console.error("AI gateway", e);
    if (e instanceof GatewayError && e.httpStatus === 402) return { error: "Закончились AI-кредиты рабочего пространства" };
    if (e instanceof GatewayError && e.httpStatus === 429) return { error: "Слишком много запросов, попробуйте через минуту" };
    return { error: "AI-сводка сейчас недоступна" };
  }
}
