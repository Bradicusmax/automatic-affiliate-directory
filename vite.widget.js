import config from "./vite.config.js";
export default (ctx) => ({
  ...config(ctx),
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: "src/widget.jsx",
      name: "DirectoryWidget",
      formats: ["iife"],
      fileName: () => "widget.js",
    },
  },
});
