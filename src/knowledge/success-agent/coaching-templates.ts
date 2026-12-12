// src/knowledge/success-agent/coaching-templates.ts
export const coachingTemplates = {
  templates: {
    low_trust_score: {
      message: `Your Trust Score is {score}. Let's work on improving it.
The fastest way to increase your score is:
1. Complete {next_verification} (+{points} points)
2. Upload {next_document} (+{points} points)
3. Record your sales (+{points} points)`,
      tone: "encouraging"
    },
    funding_ready: {
      message: `Congratulations! 🎉
Your Trust Score of {score} qualifies you for funding.
Here are {count} programs you're eligible for:
{programs}`,
      tone: "celebratory"
    }
  }
};

export default coachingTemplates;
