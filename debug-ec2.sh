#!/bin/bash
# Debug script to check EC2 setup
# Usage: ./debug-ec2.sh

EC2_IP="54.160.176.164"
EC2_USER="ubuntu"
SSH_KEY="${HOME}/.ssh/id_rsa"

echo "🔍 Debugging EC2 Setup..."
echo "================================"
echo ""

ssh -i "$SSH_KEY" "$EC2_USER@$EC2_IP" << 'ENDSSH'
    echo "1️⃣ Checking PM2 status (backend API)..."
    pm2 list
    echo ""
    
    echo "2️⃣ Checking if backend is listening on port 4000..."
    sudo netstat -tlnp | grep :4000 || echo "❌ Nothing listening on port 4000"
    echo ""
    
    echo "3️⃣ Testing backend directly..."
    curl -s http://localhost:4000/api/health || echo "❌ Backend not responding on localhost:4000"
    echo ""
    
    echo "4️⃣ Checking Nginx status..."
    sudo systemctl status nginx --no-pager | head -10
    echo ""
    
    echo "5️⃣ Checking Nginx config for /api/* proxy..."
    echo "--- /etc/nginx/sites-available/default ---"
    sudo grep -A 10 "location /api" /etc/nginx/sites-available/default || echo "❌ No /api location block found"
    echo ""
    
    echo "6️⃣ Testing Nginx proxy from server..."
    curl -s http://localhost/api/health || echo "❌ Nginx proxy not working"
    echo ""
    
    echo "7️⃣ Checking frontend files..."
    ls -la /var/www/html/ | head -10
    echo ""
    
    echo "8️⃣ Checking if API_BASE is in built files..."
    grep -r "EC2_PUBLIC_IP" /var/www/html/ 2>/dev/null && echo "❌ OLD BUILD DETECTED - Still has placeholder!" || echo "✅ No placeholder found in build"
    echo ""
    
    echo "9️⃣ PM2 logs (last 20 lines)..."
    pm2 logs ai-forge-api --lines 20 --nostream || echo "❌ PM2 process not found"
ENDSSH

echo ""
echo "================================"
echo "🌐 Testing from your local machine..."
echo ""
echo "Testing backend health endpoint:"
curl -s "http://$EC2_IP/api/health" || echo "❌ Cannot reach backend"
echo ""
echo ""
echo "If backend test fails, check:"
echo "  1. Security group allows port 4000 (or Nginx on 80)"
echo "  2. PM2 is running: ssh into EC2 and run 'pm2 list'"
echo "  3. Nginx is configured: check /etc/nginx/sites-available/default"




