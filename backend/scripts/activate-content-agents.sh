#!/bin/bash
# scripts/activate-content-agents.sh

echo "🤖 Activating Agency-in-a-BOX agents..."

# 1. Clone/update Agency-in-a-BOX
cd /home/claude
if [ -d "Agency-in-a-BOX" ]; then
  cd Agency-in-a-BOX
  git pull
else
  git clone https://github.com/thokozaninkwanyana113-droid/Agency-in-a-BOX.git
  cd Agency-in-a-BOX
fi

# 2. Install dependencies (if any)
npm install

# 3. Onboard SMME411 as client (if not already)
claude . --command "onboard" --auto --client-data='{
  "name": "SMME411",
  "industry": "Fintech/SMME Platform",
  "targetMarket": "South African SMMEs, spaza shops, small businesses",
  "brandVoice": "Empowering, professional, accessible",
  "goals": "Drive user acquisition, engagement, and funding conversions"
}'

# 4. Deploy content agents
claude . --command "run marketing --deploy-agents"
claude . --command "run content --deploy-agents"
claude . --command "run research --deploy-agents"

echo "✅ Agency-in-a-BOX agents activated"
