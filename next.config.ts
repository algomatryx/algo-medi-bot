import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Native/ONNX + PDF packages must be loaded by Node at runtime, not bundled.
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node", "pdf-parse"],
  poweredByHeader: false,
  // Transformers.js loads onnxruntime-node via a dynamic require the tracer can't see: include it explicitly.
  outputFileTracingIncludes: {
    "/api/chat": [
      "node_modules/onnxruntime-node/package.json",
      "node_modules/onnxruntime-node/dist/**",
      "node_modules/onnxruntime-node/bin/napi-v*/linux/x64/**", // Vercel runs linux x64
      "node_modules/onnxruntime-common/**",
    ],
  },
  // Keep the Vercel function under 250 MB: ship only the linux-x64 ONNX runtime binary.
  outputFileTracingExcludes: {
    "/**": [
      "node_modules/onnxruntime-node/bin/napi-v*/darwin/**",
      "node_modules/onnxruntime-node/bin/napi-v*/win32/**",
      "node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**",
      "node_modules/onnxruntime-web/**",
      "node_modules/@huggingface/transformers/.cache/**",
      "data/**",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
