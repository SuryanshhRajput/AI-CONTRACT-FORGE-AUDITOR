# Testing & Screenshot Checklist

Follow these exact steps and capture screenshots where indicated.

1. **Open CloudFront domain**
   - Navigate to `https://<your-distribution-id>.cloudfront.net`.
   - Screenshot: full-page view showing the SPA loaded over HTTPS.

2. **Load the application UI**
   - Ensure navigation tabs (Generator / Auditor / Trainer) render correctly.
   - Screenshot: home/landing section.

3. **Generate a contract**
   - In the Generator tab, enter a prompt and click **Generate Contract**.
   - Screenshot: Generated contract + briefing visible.

4. **Compile contract**
   - Click **Retry Compilation** (or automatic compile).
   - Screenshot: Browser DevTools Network tab showing a successful `POST /api/compile` request via CloudFront.

5. **Audit contract**
   - Switch to the Auditor tab, paste Solidity code, click **Scan Contract**.
   - Screenshot: Vulnerability findings list or a “no issues” alert.

6. **Upload contract**
   - Use the Auditor upload box to send a `.sol` file.
   - Screenshot: EC2 instance (via SSH) showing the file saved under `/home/ubuntu/ai-contract-forge-server/uploads/`.

7. **S3 bucket verification**
   - Open the S3 console for `ai-contract-forge-<your-id>-static`.
   - Screenshot: Object list showing the `dist/` contents.

8. **CloudFront behaviors**
   - In the CloudFront console, open the distribution → Behaviors tab.
   - Screenshot: Table showing both the default `/*` (S3) and `/api/*` (EC2) behaviors.

9. **Backend logs**
   - Show `pm2 logs ai-forge-api` or CloudWatch Logs (Log group `AIContractForge`).
   - Screenshot: recent log entries.

10. **Health endpoint**
    - Access `https://<distribution-id>.cloudfront.net/api/health` in the browser.
    - Screenshot: JSON payload `{ "ok": true, "time": "..." }`.

Ensure each screenshot is clear and labeled for grading.

