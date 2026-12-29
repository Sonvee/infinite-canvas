import type { CallScript } from "@infinite-canvas/shared/models";
import { createCallScriptSource } from "./template.js";

export const svVideoScript: CallScript = {
    id: "sv-video",
    name: "SVAPI 协议视频",
    description: "POST /v1/videos\n查询：GET /v1/videos/{id}\n下载：GET /v1/videos/{id}/content\n支持文生视频、首尾帧及图片、视频和音频参考。",
    logo: "/icons/svapi.svg",
    capability: "video",
    source: createCallScriptSource("video", `const {
    model,
    prompt,
    images,
    videos,
    audios,
    taskId,
    options,
    utils,
} = params;

async function assetSource(value) {
    if (
        typeof value === "string" &&
        (/^https?:\\/\\//i.test(value) || /^data:/i.test(value))
    ) {
        return value;
    }

    return await utils.toDataUrl(value);
}

function unwrap(payload) {
    if (taskId && (payload.status === "failed" || payload.status === "cancelled")) {
        return payload;
    }

    if (
        payload.error ||
        (payload.code !== undefined && payload.code !== 0 && payload.code !== "0")
    ) {
        throw new Error("video request failed");
    }

    return payload.code !== undefined ? payload.data : payload;
}

// taskId 为空时创建任务；有值时查询一次，应用负责持续查询与恢复。
if (taskId) {
    const taskPath = "/videos/" + encodeURIComponent(taskId);
    const state = unwrap(await utils.http.get(taskPath));

    if (state.status === "failed" || state.status === "cancelled") {
        return { status: "failed" };
    }

    if (state.status === "completed") {
        const content = await utils.http.get(taskPath + "/content", {
            responseType: "blob",
        });

        return {
            status: "completed",
            result: {
                blob: content?.data ?? content,
            },
        };
    }

    return { status: "pending" };
}

const body = { model, prompt };
const seconds = options.seconds ?? options.duration;

if (seconds !== undefined && seconds !== null) {
    body.seconds = seconds;
}

if (options.resolution !== undefined && options.resolution !== null) {
    body.resolution = options.resolution;
}

const ratio = options.ratio ?? options.aspect_ratio;

if (ratio !== undefined && ratio !== null) {
    body.aspect_ratio = ratio;
}

const taskMode = options.task_mode ?? options.omni_reference_task_type;

if (taskMode !== undefined && taskMode !== null) {
    body.task_mode = taskMode;
}

const referenceImages = [];

if (options.mode === "frames" && images.length) {
    body.first_frame = await assetSource(images[0]);

    if (images.length > 1) {
        body.last_frame = await assetSource(images[images.length - 1]);
        referenceImages.push(...images.slice(1, -1));
    }
} else if (options.mode === "reference") {
    referenceImages.push(...images);
} else if (images.length === 1 && !videos.length && !audios.length) {
    body.input_reference = await assetSource(images[0]);
} else {
    referenceImages.push(...images);
}

const references = [];

for (const image of referenceImages) {
    references.push({ type: "image", source: await assetSource(image) });
}

for (const video of videos) {
    references.push({ type: "video", source: await assetSource(video) });
}

for (const audio of audios) {
    references.push({ type: "audio", source: await assetSource(audio) });
}

if (references.length) {
    body.references = references;
}

const created = unwrap(await utils.http.post("/videos", body));

return { id: created.id };`),
};
