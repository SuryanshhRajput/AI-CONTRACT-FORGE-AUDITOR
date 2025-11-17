// Use relative path since Nginx serves frontend and proxies /api/* on same domain
// For production with CloudFront, change to: export const API_BASE = "https://<your-cloudfront-domain>";
export const API_BASE = "";
