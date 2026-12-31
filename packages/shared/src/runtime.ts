export type StorageMode = "browser" | "server";

export type RuntimeConfig = {
    /**
     * Google Analytics 4 的衡量 ID。
     */
    ANALYTICS_GA4_ID?: string;
    /**
     * 百度统计站点 ID。
     */
    ANALYTICS_BAIDU_ID?: string;
    /**
     * Web 部署是否由服务端统一管理对象存储。
     */
    OBJECT_STORAGE_SERVER_MANAGED?: boolean;
};
