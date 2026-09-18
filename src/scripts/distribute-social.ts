// @ts-nocheck
import { logInfo } from '../lib/logger';
// src/scripts/distribute-social.ts

async function distributeSocial() {
  logInfo('📱 Distributing to social media...');
  
  // 1. Get queued content
  const { data: posts } = await supabase
    .from('social_queue')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', new Date())
    .limit(10);
  
  for (const post of posts) {
    // 2. Post to each platform
    const platforms = ['twitter', 'linkedin', 'facebook', 'instagram'];
    
    for (const platform of platforms) {
      if (post.platforms.includes(platform)) {
        await postToPlatform(platform, {
          text: post.content,
          media: post.mediaUrl,
          hashtags: post.hashtags
        });
      }
    }
    
    // 3. Update status
    await supabase
      .from('social_queue')
      .update({ status: 'posted', posted_at: new Date() })
      .eq('id', post.id);
    
    // 4. Wait between posts
    await sleep(3000);
  }
  
  logInfo(`✅ Posted to ${posts.length} social items`);
}
