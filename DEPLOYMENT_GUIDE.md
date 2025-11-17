# Deployment Guide – AI Contract Forge & Auditor

This guide walks you through building the frontend, deploying it to Amazon S3, fronting it with CloudFront, and wiring the API routing rules.

---

## A. Build Steps

1. `npm install`
2. `npm run build`
3. The production-ready assets are generated in `dist/`

Take a screenshot of the successful build output that lists the emitted chunks.

---

## B. S3 Static Hosting

1. **Create the bucket**
   - Name: `ai-contract-forge-<your-id>-static` (replace `<your-id>` with a unique string).
   - Region: same as where CloudFront will pull from.
2. **Upload the build**
   - Use the AWS Console or `aws s3 sync dist/ s3://ai-contract-forge-<your-id>-static/`.
3. **Static website hosting**
   - Enable “Static website hosting” if the console option exists.
   - Set index document to `index.html`.
4. **Permissions**
   - Easiest: turn on “Block Public Access” = Off for the bucket and add a policy that allows `s3:GetObject` on `arn:aws:s3:::ai-contract-forge-<your-id>-static/*`.
   - Preferred: create a CloudFront Origin Access Identity (OAI) later and keep the bucket private.
5. **Artifacts**
   - Screenshot: show the S3 bucket with uploaded files and hosting toggle.

---

## C. CloudFront Distribution

1. **Origins**
   - *Origin 1 – S3 static*: domain = `ai-contract-forge-<your-id>-static.s3.amazonaws.com`, origin ID `S3Static`.
   - *Origin 2 – API*: domain = `<ec2-public-dns>:4000` (for example `ec2-3-80-1-1.compute.amazonaws.com:4000`), origin ID `ApiOrigin`.
2. **Behaviors**
   - Default behavior `/*` → `S3Static`
     - Viewer protocol: Redirect HTTP to HTTPS
     - Caching: standard (Managed-CachingOptimized)
   - Additional behavior `/api/*` → `ApiOrigin`
     - Viewer protocol: Redirect HTTP to HTTPS
     - Caching: disabled (`TTL = 0`)
     - Allowed methods: GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE
     - Forward all headers, cookies, and query strings.
3. **SSL**
   - Use the default CloudFront certificate (`*.cloudfront.net`) or attach your ACM cert.
4. **Test**
   - Wait for deployment, then visit `https://<distribution-id>.cloudfront.net`.
   - Confirm `/` loads the SPA and `/api/health` proxies to EC2.
5. **Screenshots**
   - Behaviors screen showing both routes.
   - Origin configuration page.

---

## D. Update Frontend Config

1. Edit `src/config.ts`:
   ```ts
   export const API_BASE = "https://<your-cloudfront-domain>";
   ```
2. Rebuild the frontend: `npm run build`.
3. Re-upload the new `dist/` to S3 (step B.2).

---

## E. Validation Checklist

1. CloudFront domain serves the SPA over HTTPS.
2. `/api/health` returns `{ ok: true }` through CloudFront.
3. Contract generation triggers compile → API call on CloudFront.
4. Auditor scans go through CloudFront `/api/scan`.
5. Uploads succeed (check EC2 `/uploads` directory).

Add screenshots for each validation step, especially the CloudFront behaviors, S3 object list, and browser devtools network tab showing `/api/compile` hitting CloudFront.

