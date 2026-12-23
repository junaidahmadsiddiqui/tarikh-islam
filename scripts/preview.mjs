import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    host: { type: "string", default: "127.0.0.1" },
    port: { type: "string", default: "4173" },
    strictPort: { type: "boolean" },
  },
});
const assets = fileURLToPath(new URL("../.output/public/", import.meta.url));
const worker = await import("../.output/server/index.mjs").then(
  (module) => module.default,
  (error) => {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    throw new Error("Run npm run build before starting the preview.", { cause: error });
  },
);

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

async function findAsset(pathname) {
  const file = resolve(assets, `.${decodeURIComponent(pathname)}`);
  const fromAssets = relative(assets, file);
  if (isAbsolute(fromAssets) || fromAssets === ".." || fromAssets.startsWith(`..${sep}`)) return;
  if (!mimeTypes[extname(file)]) return;
  const details = await stat(file).catch((error) => {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
  });
  if (details?.isFile()) return { file, size: details.size };
}

createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url ?? "/", `http://${incoming.headers.host}`);
    const method = incoming.method ?? "GET";
    const hasBody = method !== "GET" && method !== "HEAD";
    const asset = hasBody ? undefined : await findAsset(url.pathname);
    if (asset) {
      outgoing.writeHead(200, {
        "Content-Type": mimeTypes[extname(asset.file)],
        "Content-Length": asset.size,
      });
      if (method === "HEAD") outgoing.end();
      else await pipeline(createReadStream(asset.file), outgoing);
      return;
    }

    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    const request = new Request(url, {
      method,
      headers,
      ...(hasBody ? { body: Readable.toWeb(incoming), duplex: "half" } : {}),
    });
    const local =
      ["localhost", "127.0.0.1", "[::1]"].includes(values.host) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const env = local ? (await import("./local-editor.mts")).getLocalEditor() : {};
    const response = await worker.fetch(request, env, { waitUntil() {} });
    for (const [name, value] of response.headers) {
      if (name !== "set-cookie") outgoing.setHeader(name, value);
    }
    const cookies = response.headers.getSetCookie();
    if (cookies.length) outgoing.setHeader("set-cookie", cookies);
    outgoing.writeHead(response.status);
    if (response.body && method !== "HEAD")
      await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch (error) {
    if (outgoing.destroyed) return;
    if (error instanceof URIError) {
      outgoing.writeHead(400).end("Invalid URL encoding");
      return;
    }
    console.error(error);
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(500).end("Local preview failed");
  }
}).listen(Number(values.port), values.host, () => {
  console.log(`Preview available at http://${values.host}:${values.port}`);
});
