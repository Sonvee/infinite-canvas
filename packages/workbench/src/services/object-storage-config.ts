import type { RuntimeConfig } from "@infinite-canvas/shared/runtime";

declare global {
    interface Window {
        __RUNTIME_CONFIG__?: RuntimeConfig;
    }
}

export function isServerManagedObjectStorage() {
    return typeof window !== "undefined" && window.__RUNTIME_CONFIG__?.OBJECT_STORAGE_SERVER_MANAGED === true;
}
