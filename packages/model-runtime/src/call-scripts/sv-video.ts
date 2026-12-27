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

const http = utils?.http;
const scriptError = (code, message, cause) => {
    const errorCause = cause ?? {
        data: {
            error: {
                message,
            },
        },
    };
    const error = new Error(message, { cause: errorCause });
    error.code = code;
    return error;
};
const writeLog = (level, ...details) => {
    if (typeof console === "undefined") {
        return;
    }

    const logger = console[level];

    if (typeof logger === "function") {
        logger.call(console, "[video-script]", ...details);
    }
};
const unwrap = (response) => response?.data ?? response;

writeLog("log", taskId ? "查询视频任务" : "创建视频任务");

if (taskId) {
    if (typeof http?.get !== "function") {
        throw scriptError("VIDEO_HTTP_GET_MISSING", "缺少查询工具 utils.http.get");
    }

    const encodedTaskId = encodeURIComponent(String(taskId));
    writeLog("log", "请求 GET /videos/{id}");
    const taskResponse = await http.get(
        \`/videos/\${encodedTaskId}\`,
    );
    const task = unwrap(taskResponse);
    const status = String(task?.status ?? "").toLowerCase();
    writeLog("log", "收到视频任务状态", status || "empty");

    if (status === "completed") {
        writeLog("log", "请求 GET /videos/{id}/content");
        const contentResponse = await http.get(
            \`/videos/\${encodedTaskId}/content\`,
            {
                responseType: "blob",
            },
        );
        const content = unwrap(contentResponse);

        return {
            status: "completed",
            result: {
                blob: content,
            },
        };
    }

    if (
        status === "failed" ||
        status === "unknown" ||
        status === "canceled" ||
        status === "cancelled" ||
        status === "expired"
    ) {
        return {
            status: "failed",
        };
    }

    return {
        status: "pending",
    };
}

if (typeof http?.post !== "function") {
    throw scriptError("VIDEO_HTTP_POST_MISSING", "缺少创建工具 utils.http.post");
}

const modelName = String(model ?? "").trim();

if (!modelName) {
    throw scriptError("VIDEO_MODEL_REQUIRED", "视频模型不能为空");
}

const promptText = String(prompt ?? "").trim();

if (!promptText) {
    throw scriptError("VIDEO_PROMPT_REQUIRED", "视频提示词不能为空");
}

const currentOptions = options ?? {};

const secondsText = String(currentOptions.seconds ?? "").trim();

if (!secondsText) {
    throw scriptError("VIDEO_DURATION_REQUIRED", "视频时长不能为空");
}

const durationSeconds = Number(
    secondsText.replace(/\\s*(?:秒|s)$/i, ""),
);

if (!Number.isInteger(durationSeconds) || durationSeconds <= 0) {
    throw scriptError("VIDEO_DURATION_INVALID", "视频时长必须为正整数秒");
}

const mediaInputs = [];

const appendMedia = async (
    sources,
    kind,
    roleForIndex,
    label,
) => {
    const items = Array.isArray(sources)
        ? sources.filter(Boolean)
        : [];

    for (let index = 0; index < items.length; index += 1) {
        const source = items[index];
        let url;
        writeLog("log", \`\${label} \${index + 1} 开始处理\`);

        try {
            const isStringUrl =
                typeof source === "string" &&
                source.trim().length > 0;
            const isBlobUrl =
                isStringUrl &&
                /^blob:/i.test(source);

            if (isStringUrl && !isBlobUrl) {
                url = source;
            } else {
                url = await utils.toDataUrl(source);
                writeLog("log", \`\${label} \${index + 1} 已转为 Base64 Data URL\`);
            }
        } catch (cause) {
            const causeMessage =
                typeof cause?.message === "string"
                    ? cause.message.trim()
                    : typeof cause === "string"
                        ? cause.trim()
                        : "";
            const conversionMessage = \`\${label}未能转成 Base64 Data URL。\`;
            writeLog(
                "error",
                \`\${label} \${index + 1} 转换失败\`,
                causeMessage || "没有可读取的底层错误信息",
            );

            throw scriptError(
                "VIDEO_MEDIA_CONVERSION_FAILED",
                causeMessage
                    ? \`\${conversionMessage} 具体错误：\${causeMessage.slice(0, 300)}\`
                    : conversionMessage,
                cause,
            );
        }

        if (typeof url !== "string" || !url.trim()) {
            writeLog("error", \`\${label} \${index + 1} 未得到可用的素材地址\`);
            throw scriptError(
                "VIDEO_MEDIA_URL_INVALID",
                \`\${label}必须是非空字符串地址\`,
            );
        }

        mediaInputs.push({
            kind,
            role: roleForIndex(index),
            url,
        });
        writeLog("log", \`\${label} \${index + 1} 处理完成\`);
    }
};

const imageRole = (index) => {
    if (currentOptions.mode !== "frames") {
        return "reference";
    }

    if (index === 0) {
        return "first_frame";
    }

    if (index === 1) {
        return "last_frame";
    }

    return "reference";
};

await appendMedia(images, "image", imageRole, "参考图片");
await appendMedia(videos, "video", () => "reference", "参考视频");
await appendMedia(audios, "audio", () => "audio_reference", "参考音频");

const body = {
    version: "video.v1",
    model: modelName,
    prompt: promptText,
    duration_seconds: durationSeconds,
};

const resolution = String(currentOptions.resolution ?? "").trim();

if (resolution) {
    body.resolution = resolution;
}

const aspectRatio = String(currentOptions.ratio ?? "").trim();

if (aspectRatio) {
    body.aspect_ratio = aspectRatio;
}

if (mediaInputs.length > 0) {
    body.media_inputs = mediaInputs;
}

if (typeof currentOptions.generateAudio === "boolean") {
    body.options = {
        generate_audio: currentOptions.generateAudio,
    };
}

writeLog("log", "即将请求 POST /videos", {
    mediaCount: mediaInputs.length,
});

let createdResponse;

try {
    createdResponse = await http.post(
        "/videos",
        body,
    );
} catch (error) {
    writeLog(
        "error",
        "POST /videos 请求失败",
        error?.message ?? String(error),
    );
    throw error;
}

const created = unwrap(createdResponse);
const id = created?.id;
writeLog("log", "POST /videos 已返回", {
    hasTaskId: Boolean(id),
});

if (!id) {
    throw scriptError(
        "VIDEO_TASK_ID_MISSING",
        created?.error?.message ?? created?.message ?? "创建视频任务失败，接口未返回任务 id。",
    );
}

return {
    id: String(id),
};`),
};
