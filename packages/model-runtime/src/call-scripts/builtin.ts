import { openaiScripts } from "./openai.js";
import { anthropicScripts } from "./anthropic.js";
import { geminiScripts } from "./gemini.js";
import { agnesScripts } from "./agnes.js";
import { seedanceScripts } from "./seedance.js";
import { wanScripts } from "./wan.js";
import { klingScripts } from "./kling.js";
import { viduScripts } from "./vidu.js";
import { hailuoScripts } from "./hailuo.js";
import { xaiScripts } from "./xai.js";
import { grok2apiScripts } from "./grok2api.js";
import { svVideoScript } from "./sv-video.js";
import type { CallScript } from "@infinite-canvas/shared/models";

// 内置脚本排在插件和用户脚本前，sv-video 是默认视频脚本。
export const builtinCallScripts: CallScript[] = [
    svVideoScript,
    ...openaiScripts,
    ...anthropicScripts,
    ...geminiScripts,
    ...agnesScripts,
    ...seedanceScripts,
    ...wanScripts,
    ...klingScripts,
    ...viduScripts,
    ...hailuoScripts,
    ...xaiScripts,
    ...grok2apiScripts,
];
