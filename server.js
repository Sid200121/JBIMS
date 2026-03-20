const express = require('express');
const cors = require('cors');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(cors());
app.use(express.json());

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Generate 10 questions ─────────────────────────────────────────────────────
app.post('/api/questions', async (req, res) => {
  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      messages: [{
        role: 'user',
        content: `You are an expert MBA entrance exam question setter for MH-CET, CAT, and SNAP exams in India. The student is targeting JBIMS (Jamnalal Bajaj Institute of Management Studies), one of India's most competitive MBA programs.

Generate exactly 10 MCQ questions at high difficulty (similar to actual CET/CAT/SNAP papers). Mix the sections as follows:
- 3 Quantitative Aptitude questions
- 2 Verbal Ability / Reading Comprehension questions  
- 3 Logical Reasoning questions
- 2 Data Interpretation questions

Each question must have exactly 4 options (A, B, C, D) with one correct answer.

Return ONLY a valid JSON array with no preamble, no markdown, no backticks. Format:
[
  {
    "section": "Quant",
    "question": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "correct": 0,
    "difficulty": "Hard"
  }
]

"correct" is the 0-based index of the correct option.
Sections must be exactly one of: "Quant", "Verbal", "LR", "DI"
Make questions genuinely challenging — problems that appear in actual CET/CAT papers. No easy questions.`
      }]
    });

    const text = msg.content.map(b => b.text || '').join('');
    const clean = text.replace(/```json|```/g, '').trim();
    const questions = JSON.parse(clean);
    res.json({ questions });
  } catch (e) {
    console.error('Questions error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// ── Explanation for a wrong answer ────────────────────────────────────────────
app.post('/api/explain', async (req, res) => {
  const { question, options, correct, wrongIdx } = req.body;
  try {
    const msg = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: `You are an expert MBA entrance exam tutor (CET/CAT/SNAP level).

Question: ${question}

Options:
${options.map((o, i) => `${['A','B','C','D'][i]}) ${o.replace(/^[A-D]\.\s*/, '')}`).join('\n')}

The student chose: ${['A','B','C','D'][wrongIdx]}) ${options[wrongIdx].replace(/^[A-D]\.\s*/, '')}
Correct answer: ${['A','B','C','D'][correct]}) ${options[correct].replace(/^[A-D]\.\s*/, '')}

Provide a clear step-by-step explanation:
1. Why the student's answer is WRONG — identify the exact misconception or error in thinking
2. Step-by-step working to arrive at the correct answer
3. The key concept or formula being tested
4. One golden tip on how to NEVER make this mistake again in the exam

Keep it concise but thorough. Write in plain text, no markdown.`
      }]
    });

    const text = msg.content.map(b => b.text || '').join('');
    res.json({ explanation: text });
  } catch (e) {
    console.error('Explain error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`JBIMS server running on port ${PORT}`));
