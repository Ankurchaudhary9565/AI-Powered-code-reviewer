require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const INSTRUCTION = `You are a senior code reviewer with 7+ years of experience.
Review the code for bugs, security risks, performance, readability and best practices.
Be concise and constructive. Reply in Markdown with these parts: what is good,
issues found, improved code, and a short explanation of the changes.`;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/ai/get-review', async (req, res) => {
  const code = req.body?.code;
  if (typeof code !== 'string' || !code.trim()) return res.status(400).send('Paste some code first.');
  if (!process.env.GOOGLE_GEMINI_KEY) return res.status(500).send('GOOGLE_GEMINI_KEY is not set on the server.');

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GOOGLE_GEMINI_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: code }] }]
      }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await response.json();
    if (!response.ok) {
      console.error(data.error);
      return res.status(response.status).send(`Gemini error: ${data.error?.message || 'request failed'}`);
    }
    const review = (data.candidates?.[0]?.content?.parts || [])
      .filter(p => !p.thought).map(p => p.text || '').join('');
    if (!review) return res.status(502).send('Gemini returned an empty review. Try again.');
    res.send(review);
  } catch (error) {
    console.error(error);
    res.status(502).send('Could not reach Gemini. Try again in a moment.');
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
