const normalize = (value?: string) => (value || "").trim().replace(/\/$/, "");

const runtimeBase = () => {
  const envOverride = normalize(import.meta.env.VITE_API_BASE);
  if (envOverride) return envOverride;

  // Use relative paths - Vite proxy will handle /api requests in dev
  // In production, API should be on same domain or set VITE_API_BASE
  return "";
};

export const API_BASE = runtimeBase();
