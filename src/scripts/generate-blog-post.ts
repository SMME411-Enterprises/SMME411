// @ts-nocheck
// src/scripts/generate-blog-post.ts

import { AgencyInABox } from '../lib/agency';
import { supabase } from '../lib/supabase';

async function generateBlogPost() {
  console.log('📝 Generating blog post...');
  
  // 1. Get topic from content calendar
  const { data: topic } = await supabase
    .from('content_calendar')
    .select('*')
    .eq('status', 'scheduled')
    .eq('type', 'blog')
    .order('scheduled_date', { ascending: true })
    .limit(1)
    .single();
  
  if (!topic) {
    console.log('No scheduled blog posts found');
    return;
  }
  
  // 2. Generate content using Agency-in-a-BOX
  const agency = new AgencyInABox();
  const blogContent = await agency.generateBlogPost({
    topic: topic.title,
    keywords: topic.keywords,
    targetAudience: topic.audience,
    wordCount: 2000
  });
  
  // 3. Optimize for SEO/GEO
  const optimized = await agency.optimizeSEO(blogContent);
  
  // 4. Generate images
  const images = await agency.generateImages({
    prompt: optimized.imagePrompt,
    count: 3
  });
  
  // 5. Publish to CMS
  const published = await publishToCMS({
    title: optimized.title,
    content: optimized.html,
    excerpt: optimized.excerpt,
    featuredImage: images[0],
    category: topic.category,
    tags: topic.tags,
    author: 'SMME411 AI'
  });
  
  // 6. Generate social snippets
  const socialSnippets = await agency.generateSocialSnippets({
    title: optimized.title,
    url: published.url,
    keyPoints: optimized.keyPoints
  });
  
  // 7. Queue for social distribution
  await queueSocialPosts(socialSnippets);
  
  // 8. Update content calendar
  await supabase
    .from('content_calendar')
    .update({ status: 'published', published_at: new Date(), url: published.url })
    .eq('id', topic.id);
  
  console.log(`✅ Blog post published: ${published.url}`);
}

// Run on schedule (Mon/Wed/Fri at 8 AM)
if (require.main === module) {
  generateBlogPost();
}
