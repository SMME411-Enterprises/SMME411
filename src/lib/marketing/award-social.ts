export const SOCIAL_MEDIA_TEMPLATES = {
  winner_announcement: (business: { name: string; trustScore: number; growth?: number; impact?: string; handle?: string; employees?: number }, award: { name: string; category?: string }) => ({
    linkedin: `🏆 Congratulations to ${business.name} for winning the ${award.name}! 

${business.name} has been recognized as a standout leader in the South African SMME community, demonstrating excellence in ${award.category || 'Township Economic Innovation'}.

Key achievements:
✅ Verified Trust Score: ${business.trustScore} / 1000
📈 Verified Growth: ${business.growth || 45}%
👥 Community Impact: ${business.impact || 'High Township Job Creation'}

Join us in celebrating this incredible achievement! #SMME411 #BusinessAwards #SouthAfrica #TownshipEconomy`,

    facebook: `🎉 Huge congratulations to ${business.name} for being named ${award.name}! 

We're proud to recognize this outstanding township enterprise for their contribution to South Africa's local economy and community development. Keep building the future! 💪

#SMME411 #BusinessExcellence #SouthAfricanBusiness #KasiEconomy`,

    twitter: `🏆 Congratulations to ${business.name} - Winner of the ${award.name}! 

${business.trustScore} Trust Score | ${business.growth || 45}% Verified Growth | ${business.employees || 5} Local Jobs Created

#SMME411 #BusinessAwards #SAEntrepreneur #TownshipEconomy`,

    instagram: `🏆 WINNER: ${award.name}

@${business.handle || business.name.toLowerCase().replace(/\s+/g, '')} has been recognized for outstanding business performance and ledger transparency!

⭐ Trust Score: ${business.trustScore}
📈 Revenue Growth: ${business.growth || 45}%
👥 Community Impact: ${business.impact || 'Significant'}

#SMME411 #BusinessAwards #SouthAfrica #Entrepreneur #TownshipBusiness`,
  }),

  nomination_reminder: (deadline: string) => ({
    linkedin: `⏰ Don't forget! Nominations for the National SMME411 Business Awards close on ${deadline}.

If you know an outstanding township entrepreneur or high-growth small business, nominate them today!

Categories include:
🏆 Business of the Year (R25,000 Cash + ESD)
🌟 Young Entrepreneur of the Year (R15,000)
👩‍💼 Women-Owned Enterprise (R15,000)
💡 Township Innovation Award (R10,000)

Nominate now: https://smme411.biz/community?tab=awards`,

    facebook: `⏰ Last chance! SMME411 National Business Awards nominations close on ${deadline}.

Know an incredible township business owner? Show them the recognition they deserve! 🏆

Nominate now: https://smme411.biz/community?tab=awards`,
  }),
};
