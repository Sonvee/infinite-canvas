import { network } from "@workbench/services/network/runtime";
import { isPublicMediaUrl, uploadPublicMedia } from "@infinite-canvas/model-runtime/object-storage";
import { useWorkspaceConfigStore, workspaceConfigWrites } from "@workbench/stores/use-workspace-config-store";
import { isServerManagedObjectStorage } from "./object-storage-config";

export async function toPublicMediaUrl(source: string | Blob, signal?: AbortSignal) {
    if (typeof source === "string" && isPublicMediaUrl(source)) return source;
    if (isServerManagedObjectStorage()) {
        const blob = source instanceof Blob ? source : await readMediaBlob(source, signal);
        try {
            const response = await fetch("/api/object-storage/upload", {
                method: "POST",
                headers: { "content-type": blob.type || "application/octet-stream" },
                body: blob,
                signal,
            });
            if (!response.ok) throw new Error("SCRIPT_STORAGE_UPLOAD_FAILED");
            const result = await response.json() as { url?: unknown };
            if (typeof result.url !== "string") throw new Error("SCRIPT_STORAGE_UPLOAD_FAILED");
            return result.url;
        } catch (error) {
            signal?.throwIfAborted();
            throw new Error("SCRIPT_STORAGE_UPLOAD_FAILED", { cause: error });
        }
    }
    await workspaceConfigWrites.flush();
    return uploadPublicMedia(source, useWorkspaceConfigStore.getState().objectStorage, async (source) => {
        return source instanceof Blob ? source : readMediaBlob(source, signal);
    }, network.url, signal);
}

async function readMediaBlob(source: string, signal?: AbortSignal) {
    const response = await fetch(network.url(source), { signal });
    if (!response.ok) throw new Error("SCRIPT_REFERENCE_READ_FAILED");
    return response.blob();
}
