// backend/routes/agency.js
import { Router } from 'express';
import { getAI, geminiApiKey } from '../shared.js';
import { logError } from '../../src/lib/logger.js';

const router = Router();

router.post('/generate-blog', async (req, res) => {
  const { topic, tone = 'professional' } = req.body;
  if (!topic) {
    return res.status(400).json({ success: false, error: 'Missing topic' });
  }

  if (!geminiApiKey) {
    return res.json({
      success: true,
      aiGenerated: false,
      content: `
# ${topic}: A Guide for South African Entrepreneurs

WARNING: Template content below. Live AI generation is unavailable (no Gemini API key configured), so this is static boilerplate, not a real AI-written article.

## Introduction
As a South African business owner, understanding ${topic} is crucial for your success.

## Key Points
1. ${topic} affects businesses across all 9 provinces
2. Proper management of ${topic} can improve your trust score
3. SMME411 provides tools to help you navigate ${topic}

## Practical Steps
- Assess your current ${topic} status
- Implement best practices
- Monitor and adjust regularly

## Conclusion
${topic} is an essential part of running a successful business in South Africa.
`
    });
  }

  try {
    const ai = getAI();
    const systemPrompt = `You are a professional business blog writer for SMME411, a South African business platform. Write engaging, practical content for entrepreneurs.`;
    const prompt = `Write a blog post about "${topic}" for South African small business owners.
Tone: ${tone}
Length: 800-1000 words
Format: Use clear headings, bullet points, and actionable advice
Include: Introduction, key points, practical tips, and a conclusion
Make it relevant to South African entrepreneurs and SMMES.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${systemPrompt}\n\n${prompt}`,
      config: { temperature: 0.8 }
    });

    res.json({ success: true, aiGenerated: true, content: response.text });
  } catch (err) {
    logError('Gemini blog generation failed, using standard template:', err);
    res.json({
      success: true,
      aiGenerated: false,
      content: `
# ${topic}: A Guide for South African Entrepreneurs

WARNING: Template content below. The live AI generation call failed, so this is static boilerplate, not a real AI-written article.

## Introduction
As a South African business owner, understanding ${topic} is crucial for your success.

## Key Points
1. ${topic} affects businesses across all 9 provinces
2. Proper management of ${topic} can improve your trust score
3. SMME411 provides tools to help you navigate ${topic}

## Practical Steps
- Assess your current ${topic} status
- Implement best practices
- Monitor and adjust regularly

## Conclusion
${topic} is an essential part of running a successful business in South Africa.
`
    });
  }
});

export { router as agencyRoutes };
