// 文件路径：api/chat.js
// 这个函数会接收前端的对话历史，调用腾讯元器 API，返回 AI 回答

export default async function handler(req, res) {
    // 只允许 POST 请求
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Invalid messages format' });
    }

    // 从环境变量读取 APPID 和 APPKEY（你在 Vercel 中设置的）
    const APPID = process.env.APPID;
    const APPKEY = process.env.APPKEY;

    if (!APPID || !APPKEY) {
        console.error('Missing APPID or APPKEY in environment variables');
        return res.status(500).json({ error: 'Server configuration error' });
    }

    const API_URL = `https://yuanqi.tencent.com/openapi/v1/app/${APPID}/chat/completions`;

    // 构造请求体，兼容 OpenAI 格式
    const requestBody = {
        messages: messages,
        stream: false,   // 不使用流式，简化处理
        // 有些版本可能需要 model 参数，根据你的应用实际情况可加
        // model: "default",
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${APPKEY}`,
            },
            body: JSON.stringify(requestBody),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('Tencent API error:', data);
            return res.status(response.status).json({ error: data.error?.message || 'AI service error' });
        }

        // 根据腾讯元器的返回结构提取回复内容（通常与 OpenAI 一致：choices[0].message.content）
        const reply = data.choices?.[0]?.message?.content;
        if (!reply) {
            console.error('Unexpected API response structure:', data);
            return res.status(500).json({ error: 'Invalid response from AI service' });
        }

        return res.status(200).json({ reply: reply });
    } catch (error) {
        console.error('Proxy error:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}