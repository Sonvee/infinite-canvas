// Runtime configuration regenerated from environment variables by docker-entrypoint.sh at container startup.
// Local development and deployments without the entrypoint use these empty defaults, leaving analytics disabled.
window.__RUNTIME_CONFIG__ = window.__RUNTIME_CONFIG__ || {};
window.__APP_CONFIG__ = {
    app_title: "无限画布",
    app_show_github: false,
    app_show_docs: false,
    app_docs_url: "https://ai.aisove.top",
    app_show_version: false,
    app_app_url: "https://ai.aisove.top",
    app_show_sponsor: false,
};
document.title = window.__APP_CONFIG__.app_title || document.title;
