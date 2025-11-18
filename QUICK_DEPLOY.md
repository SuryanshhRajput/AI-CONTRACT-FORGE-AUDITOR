# Quick Deployment Guide

## ✅ Status Check
- ✅ Backend is working: `http://54.160.176.164/api/health` returns `{"ok":true}`
- ✅ Frontend build is ready: `dist-deploy.tar.gz` created
- ⚠️ Need to upload new frontend to EC2

## 🚀 Deployment Steps

### Option 1: Using SCP (if you have SSH key)

```bash
# Upload the deployment package
scp -i ~/.ssh/your-key.pem dist-deploy.tar.gz ubuntu@54.160.176.164:/tmp/

# SSH into EC2
ssh -i ~/.ssh/your-key.pem ubuntu@54.160.176.164

# Then run these commands on EC2:
sudo mv /var/www/html /var/www/html.backup.$(date +%Y%m%d_%H%M%S)
cd /tmp
tar -xzf dist-deploy.tar.gz
sudo mv dist /var/www/html
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
sudo systemctl restart nginx

# Test
curl http://localhost/api/health
exit
```

### Option 2: Using AWS Console (EC2 Instance Connect)

1. Go to AWS Console → EC2 → Instances
2. Select your instance (54.160.176.164)
3. Click "Connect" → "EC2 Instance Connect"
4. Upload `dist-deploy.tar.gz` using the file transfer feature
5. Run these commands in the terminal:

```bash
cd /tmp
# If file was uploaded to home directory, move it:
# mv ~/dist-deploy.tar.gz /tmp/

sudo mv /var/www/html /var/www/html.backup.$(date +%Y%m%d_%H%M%S)
tar -xzf dist-deploy.tar.gz
sudo mv dist /var/www/html
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
sudo systemctl restart nginx

# Verify
curl http://localhost/api/health
ls -la /var/www/html/ | head -5
```

### Option 3: Manual File Transfer

1. Extract `dist-deploy.tar.gz` locally
2. Use FileZilla, WinSCP, or similar to upload `dist/` folder contents to `/var/www/html/` on EC2
3. SSH into EC2 and run:

```bash
sudo chown -R www-data:www-data /var/www/html
sudo chmod -R 755 /var/www/html
sudo systemctl restart nginx
```

## ✅ Verification

After deployment:

1. **Hard refresh browser**: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
2. **Open DevTools → Network tab**
3. **Try compiling a contract**
4. **Check network requests** - should see `/api/compile` (NOT `http://<EC2_PUBLIC_IP>:4000/api/compile`)

## 🔍 If Still Not Working

Check these on EC2:

```bash
# 1. Verify backend is running
pm2 list
pm2 logs ai-forge-api --lines 10

# 2. Verify Nginx config
sudo cat /etc/nginx/sites-available/default | grep -A 5 "location /api"

# 3. Test Nginx proxy
curl http://localhost/api/health

# 4. Check frontend files
ls -la /var/www/html/
grep -r "EC2_PUBLIC_IP" /var/www/html/  # Should return nothing
```

## 📝 Current Config

The `src/config.ts` is set to:
```typescript
export const API_BASE = "";  // Empty = same-origin, works with Nginx proxy
```

This means API calls will go to `/api/*` which Nginx proxies to `localhost:4000`.




