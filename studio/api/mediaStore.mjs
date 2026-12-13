import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const MEDIA_DIR = path.join(os.tmpdir(), "rinoshek_media");

export function hasR2Config() {
  return Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_BUCKET &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY
  );
}

function hmacSha256(key, data, encoding) {
  return crypto.createHmac("sha256", key).update(data).digest(encoding);
}

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function sanitizeKey(rawKey) {
  return String(rawKey || "media.bin")
    .replace(/[^a-zA-Z0-9._/-]/g, "_")
    .replace(/\.\.+/g, ".")
    .replace(/^\/+/, "");
}

function signS3V4({ method, endpoint, bucket, key, headers = {}, bodyHash = "UNSIGNED-PAYLOAD", query = "" }) {
  const url = new URL(`${endpoint.replace(/\/+$/, "")}/${bucket}/${key}${query ? `?${query}` : ""}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const canonicalHeadersObj = {
    host: url.host,
    "x-amz-content-sha256": bodyHash,
    "x-amz-date": amzDate,
    ...headers,
  };
  const sortedKeys = Object.keys(canonicalHeadersObj)
    .map((k) => k.toLowerCase())
    .sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${String(canonicalHeadersObj[k]).trim()}\n`).join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalReq = [
    method,
    url.pathname,
    url.searchParams.toString(),
    canonicalHeaders,
    signedHeaders,
    bodyHash,
  ].join("\n");

  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalReq)].join("\n");
  const kDate = hmacSha256(`AWS4${process.env.R2_SECRET_ACCESS_KEY}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = hmacSha256(kSigning, stringToSign, "hex");

  return {
    url: url.toString(),
    headers: {
      ...canonicalHeadersObj,
      Authorization: `AWS4-HMAC-SHA256 Credential=${process.env.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  };
}

export async function uploadMediaObject(objectKey, buffer, contentType = "application/octet-stream") {
  const safeKey = sanitizeKey(objectKey);
  if (hasR2Config()) {
    const bodyHash = sha256Hex(buffer);
    const signed = signS3V4({
      method: "PUT",
      endpoint: process.env.R2_ENDPOINT,
      bucket: process.env.R2_BUCKET,
      key: safeKey,
      headers: { "content-type": contentType },
      bodyHash,
    });
    const resp = await fetch(signed.url, {
      method: "PUT",
      headers: signed.headers,
      body: buffer,
      signal: AbortSignal.timeout(25000),
    });
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "");
      throw new Error(`R2 upload failed (HTTP ${resp.status}): ${txt.slice(0, 120)}`);
    }
    const pubBase = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");
    if (pubBase) return `${pubBase}/${safeKey}`;
    return `/api/media/${safeKey}`;
  }

  const destPath = path.join(MEDIA_DIR, safeKey);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buffer);
  return `/api/media/${safeKey}`;
}

export async function serveMediaObject(objectKey, res) {
  const safeKey = sanitizeKey(objectKey);
  const ext = path.extname(safeKey).toLowerCase();
  const mime =
    ext === ".wav"
      ? "audio/wav"
      : ext === ".mp3"
        ? "audio/mpeg"
        : ext === ".png"
          ? "image/png"
          : ext === ".jpg" || ext === ".jpeg"
            ? "image/jpeg"
            : ext === ".mp4"
              ? "video/mp4"
              : "application/octet-stream";

  if (hasR2Config()) {
    const pubBase = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");
    if (pubBase) {
      res.statusCode = 302;
      res.setHeader("Location", `${pubBase}/${safeKey}`);
      res.end();
      return true;
    }
    const signed = signS3V4({
      method: "GET",
      endpoint: process.env.R2_ENDPOINT,
      bucket: process.env.R2_BUCKET,
      key: safeKey,
    });
    const r = await fetch(signed.url, { headers: signed.headers, signal: AbortSignal.timeout(20000) });
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.end(buf);
    return true;
  }

  const localPath = path.join(MEDIA_DIR, safeKey);
  if (!fs.existsSync(localPath)) return false;
  const buf = fs.readFileSync(localPath);
  res.statusCode = 200;
  res.setHeader("Content-Type", mime);
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.end(buf);
  return true;
}
