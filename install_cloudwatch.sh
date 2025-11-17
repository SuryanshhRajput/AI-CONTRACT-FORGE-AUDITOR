#!/usr/bin/env bash
set -euo pipefail

CONFIG_SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/amazon-cloudwatch-agent.json"
CONFIG_DST="/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json"

sudo apt-get update
sudo apt-get install -y amazon-cloudwatch-agent awscli

sudo mkdir -p "$(dirname "${CONFIG_DST}")"
sudo cp "${CONFIG_SRC}" "${CONFIG_DST}"

sudo systemctl enable amazon-cloudwatch-agent
sudo systemctl restart amazon-cloudwatch-agent

echo "CloudWatch Agent restarted. Verify status with: sudo systemctl status amazon-cloudwatch-agent"
echo "If the instance has no IAM role with CloudWatch permissions:"
echo "  1. Run: aws configure (use an access key with CloudWatch permissions)."
echo "  2. Re-run this script."
echo "Fallback (no IAM access): upload logs manually to S3"
echo "  aws s3 cp /home/ubuntu/ai-contract-forge-server/pm2.log s3://<your-log-bucket>/pm2-\$(date +%F).log"

