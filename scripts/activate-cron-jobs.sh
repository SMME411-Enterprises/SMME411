#!/bin/bash
# scripts/activate-cron-jobs.sh

echo "⏰ Activating scheduled jobs..."

# Using cron (Linux/Mac)
crontab -l > /tmp/current_cron 2>/dev/null || echo "" > /tmp/current_cron

# Add content generation jobs
echo "# SMME411 Content Automations" >> /tmp/current_cron
echo "0 8 * * 1,3,5 /usr/bin/node /home/claude/smme411/scripts/generate-blog-post.js" >> /tmp/current_cron
echo "0 9 * * 2 /usr/bin/node /home/claude/smme411/scripts/send-newsletter.js" >> /tmp/current_cron
echo "0 8 * * * /usr/bin/node /home/claude/smme411/scripts/send-whatsapp-daily.js" >> /tmp/current_cron
echo "0 18 * * 0 /usr/bin/node /home/claude/smme411/scripts/generate-content-calendar.js" >> /tmp/current_cron

# Install new cron
crontab /tmp/current_cron
rm /tmp/current_cron

echo "✅ Scheduled jobs activated"
