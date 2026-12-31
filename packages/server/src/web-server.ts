import express, { type NextFunction, type Request, type Response } from "express";
import { objectStorageConfigSchema, type ObjectStorageConfig } from "@infinite-canvas/shared/object-storage";
import { uploadPublicMedia } from "@infinite-canvas/model-runtime/object-storage";
import path from "node:path";
import { createStaticWeb } from "./server/web.js";
import { requestSignal } from "./server/request-signal.js";

function readObjectStorageConfig(): ObjectStorageConfig | null {
    const config = {
        endpoint: process.env.OBJECT_STORAGE_ENDPOINT?.trim() ?? "",
        region: process.env.OBJECT_STORAGE_REGION?.trim() ?? "",
        bucket: process.env.OBJECT_STORAGE_BUCKET?.trim() ?? "",
        accessKeyId: process.env.OBJECT_STORAGE_ACCESS_KEY_ID?.trim() ?? "",
        secretAccessKey: process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY?.trim() ?? "",
        publicBaseUrl: process.env.OBJECT_STORAGE_PUBLIC_BASE_URL?.trim() ?? "",
        forcePathStyle: process.env.OBJECT_STORAGE_FORCE_PATH_STYLE?.toLowerCase() !== "false",
    };
    if (!config.endpoint || !config.region || !config.bucket || !config.accessKeyId || !config.secretAccessKey || !config.publicBaseUrl) return null;
    const parsed = objectStorageConfigSchema.safeParse(config);
    return parsed.success ? parsed.data : null;
}

function isSameOrigin(request: Request) {
    const origin = request.get("origin");
    const host = request.get("host");
    if (!origin || !host) return false;
    try {
        const parsed = new URL(origin);
        return ["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password && parsed.host.toLowerCase() === host.toLowerCase();
    } catch {
        return false;
    }
}

const app = express();
const objectStorage = readObjectStorageConfig();
const webDirectory = path.resolve(process.env.WEB_ROOT ?? "/app/web");

app.disable("x-powered-by");
app.get("/healthz", (_request, response) => response.json({ ok: true }));
app.post("/api/object-storage/upload", (request, response, next) => {
    if (!isSameOrigin(request)) return void response.sendStatus(403);
    next();
}, express.raw({ type: "*/*", limit: "30mb" }), async (request, response) => {
    if (!objectStorage) return void response.status(503).json({ error: { code: "SCRIPT_STORAGE_REQUIRED" } });
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) return void response.status(400).json({ error: { code: "SCRIPT_STORAGE_UPLOAD_FAILED" } });
    const contentType = request.get("content-type")?.split(";", 1)[0] ?? "application/octet-stream";
    const blob = new Blob([new Uint8Array(request.body)], { type: contentType });
    try {
        const url = await uploadPublicMedia(blob, objectStorage, async (source) => source instanceof Blob ? source : new Blob([source]), (value) => value, requestSignal(response));
        response.json({ url });
    } catch {
        response.status(502).json({ error: { code: "SCRIPT_STORAGE_UPLOAD_FAILED" } });
    }
});
app.use("/api", (_request, response) => response.sendStatus(404));
app.use((request, response, next) => {
    if (request.path === "/config.js") response.setHeader("Cache-Control", "no-store");
    next();
});
app.use(createStaticWeb(webDirectory));
app.use((error: { type?: string }, _request: Request, response: Response, _next: NextFunction) => {
    if (error.type === "entity.too.large") return void response.status(413).json({ error: { code: "SCRIPT_STORAGE_UPLOAD_FAILED" } });
    response.status(400).json({ error: { code: "SCRIPT_STORAGE_UPLOAD_FAILED" } });
});

const port = Number(process.env.WEB_PORT) || 3000;
app.listen(port, "0.0.0.0");
