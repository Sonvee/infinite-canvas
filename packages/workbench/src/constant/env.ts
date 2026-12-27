export const APP_VERSION = __APP_VERSION__ || "dev";

const appDocsUrl = typeof window === "undefined" ? undefined : window.__APP_CONFIG__?.app_docs_url;
export const DOCS_URL = (typeof appDocsUrl === "string" && appDocsUrl.trim()) || import.meta.env.VITE_DOC_URL || "https://docs.canvas.best";
