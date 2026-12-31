const APP_URL = location.origin;

export function javascriptEmbedCode(widgetUrl: string): string {
  const source = new URL(widgetUrl);
  if (source.origin !== APP_URL) throw new Error("Invalid widget origin");
  return `<div data-aad-widget="${source.pathname}${source.search.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></div>
<script async src="${APP_URL}/widget.js"></script>`;
}
