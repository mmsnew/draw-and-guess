import { NextResponse } from "next/server";

type QwenResponse = {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
};

const DEFAULT_MODEL = "qwen3-vl-plus";
const DEFAULT_BASE_URL = "https://dashscope-us.aliyuncs.com/compatible-mode/v1";

export async function POST(request: Request) {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "缺少 DASHSCOPE_API_KEY 环境变量" },
      { status: 500 }
    );
  }

  const { imageDataUrl } = (await request.json()) as { imageDataUrl?: string };
  if (!imageDataUrl || !imageDataUrl.startsWith("data:image/")) {
    return NextResponse.json({ error: "请提供有效的图片" }, { status: 400 });
  }

  if (imageDataUrl.length > 4_000_000) {
    return NextResponse.json(
      { error: "图片过大，请缩小画布或降低笔刷范围" },
      { status: 400 }
    );
  }

  const baseUrl = process.env.DASHSCOPE_BASE_URL || DEFAULT_BASE_URL;
  const model = process.env.QWEN_VL_MODEL || DEFAULT_MODEL;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 128,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "请猜这幅画画的是什么，用一句话回答，尽量简洁。" },
            { type: "image_url", image_url: { url: imageDataUrl } }
          ]
        }
      ]
    })
  });

  const data = (await response.json()) as QwenResponse;
  if (!response.ok) {
    return NextResponse.json(
      { error: data.error?.message || "千问接口调用失败" },
      { status: response.status }
    );
  }

  const guess = data.choices?.[0]?.message?.content?.trim();
  return NextResponse.json({ guess: guess || "AI 没有给出答案" });
}
