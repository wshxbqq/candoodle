import { createHash } from "node:crypto";

export function hashIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const ip = fwd.split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${ip}:${process.env.IP_SALT ?? "vc"}`).digest("hex").slice(0, 32);
}