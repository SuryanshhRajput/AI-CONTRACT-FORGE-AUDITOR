#!/bin/bash
# Quick deployment script to EC2
# Usage: ./deploy-to-ec2.sh

EC2_IP="54.160.176.164"
EC2_USER="ubuntu"
SSH_KEY="${HOME}/.ssh/id_rsa"  # Change if you use a different key

echo "🔨 Building frontend..."
npm run build

if [ ! -d "dist" ]; then
    echo "❌ Build failed - dist/ folder not found"
    exit 1
fi

echo "📦 Creating archive..."
tar -czf dist.tar.gz dist/

echo "📤 Uploading to EC2..."
scp -i "$SSH_KEY" dist.tar.gz "$EC2_USER@$EC2_IP:/tmp/"

echo "🚀 Deploying on EC2..."
ssh -i "$SSH_KEY" "$EC2_USER@$EC2_IP" << 'ENDSSH'
    echo "Backing up old dist..."
    sudo mv /var/www/html /var/www/html.backup.$(date +%Y%m%d_%H%M%S) 2>/dev/null || true
    
    echo "Extracting new dist..."
    cd /tmp
    tar -xzf dist.tar.gz
    
    echo "Moving to nginx directory..."
    sudo mv dist /var/www/html
    
    echo "Setting permissions..."
    sudo chown -R www-data:www-data /var/www/html
    sudo chmod -R 755 /var/www/html
    
    echo "Restarting nginx..."
    sudo systemctl restart nginx
    
    echo "✅ Deployment complete!"
    echo "Testing nginx status..."
    sudo systemctl status nginx --no-pager | head -5
ENDSSH

echo ""
echo "🧹 Cleaning up..."
rm -f dist.tar.gz

echo ""
echo "✅ Done! Visit http://$EC2_IP"
echo ""
echo "🔍 To verify backend, run:"
echo "   curl http://$EC2_IP/api/health"


