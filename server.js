import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const HF_API_KEY = process.env.HF_API_KEY  ;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY ;

app.post('/api/chat', async (req, res) => {
  const { messages, model } = req.body;

  try {
    let url = '';
    let headers = { 'Content-Type': 'application/json' };

    // System prompt to force direct examples
    const fullMessages = [
      {
        role: 'system',
        content: 'You are a helpful assistant. When the user asks for an example, provide a clear, direct example (code, sentence, or concept). Do not ask clarifying questions.'
      },
      ...messages
    ];

    const body = { model, messages: fullMessages };

    if(model.includes('gpt-4')){
      url = 'https://api.openai.com/v1/chat/completions';
      headers.Authorization = `Bearer ${OPENAI_API_KEY}`;
    } else {
      url = 'https://router.huggingface.co/v1/chat/completions';
      headers.Authorization = `Bearer ${HF_API_KEY}`;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if(!response.ok){
      const text = await response.text();
      console.error('Upstream error', response.status, text);
      return res.status(response.status).json({ error: text });
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content || 'No response';
    res.json({ reply });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Proxy running on http://localhost:3000'));
