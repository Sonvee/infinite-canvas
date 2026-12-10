/// <reference types="vite/client" />

interface Window {
    __APP_CONFIG__?: { app_title?: string };
}

interface ImportMetaEnv {
    readonly VITE_ANALYTICS_GA4_ID?: string;
    readonly VITE_ANALYTICS_BAIDU_ID?: string;
}
