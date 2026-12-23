import test from "node:test";
import assert from "node:assert/strict";
import { getCloudinaryConfig, isCloudinaryConfigured } from "../services/cloudinary.js";

test("parses CLOUDINARY_URL when configured", (t) => {
  const prevUrl = process.env.CLOUDINARY_URL;
  process.env.CLOUDINARY_URL = "cloudinary://123456:mysecret@my-cloud";
  t.after(() => {
    if (prevUrl === undefined) delete process.env.CLOUDINARY_URL;
    else process.env.CLOUDINARY_URL = prevUrl;
  });

  assert.equal(isCloudinaryConfigured(), true);
  assert.deepEqual(getCloudinaryConfig(), {
    cloudName: "my-cloud",
    apiKey: "123456",
    apiSecret: "mysecret",
  });
});

test("uses individual Cloudinary env vars when CLOUDINARY_URL is absent", (t) => {
  const prev = {
    url: process.env.CLOUDINARY_URL,
    name: process.env.CLOUDINARY_CLOUD_NAME,
    key: process.env.CLOUDINARY_API_KEY,
    secret: process.env.CLOUDINARY_API_SECRET,
  };
  delete process.env.CLOUDINARY_URL;
  process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
  process.env.CLOUDINARY_API_KEY = "999888";
  process.env.CLOUDINARY_API_SECRET = "secret-val";
  t.after(() => {
    for (const [envKey, val] of [
      ["CLOUDINARY_URL", prev.url],
      ["CLOUDINARY_CLOUD_NAME", prev.name],
      ["CLOUDINARY_API_KEY", prev.key],
      ["CLOUDINARY_API_SECRET", prev.secret],
    ]) {
      if (val === undefined) delete process.env[envKey];
      else process.env[envKey] = val;
    }
  });

  assert.equal(isCloudinaryConfigured(), true);
  assert.deepEqual(getCloudinaryConfig(), {
    cloudName: "demo-cloud",
    apiKey: "999888",
    apiSecret: "secret-val",
  });
});
