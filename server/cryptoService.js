// AES-256-GCM encryption at rest for sensitive local credentials (Gmail App Password)
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KEY_FILE = path.join(__dirname, "../data/.secret.key");
const PREFIX = "enc:v1:";

function getOrCreateKey() {
  const dir = path.dirname(KEY_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(KEY_FILE)) {
    const raw = fs.readFileSync(KEY_FILE, "utf-8").trim();
    const buf = Buffer.from(raw, "hex");
    if (buf.length === 32) return buf;
  }

  const key = crypto.randomBytes(32);
  fs.writeFileSync(KEY_FILE, key.toString("hex"), { encoding: "utf-8", mode: 0o600 });
  return key;
}

export function isEncryptedSecret(value) {
  return typeof value === "string" && value.startsWith(PREFIX);
}

export function encryptSecret(plaintext) {
  if (!plaintext || typeof plaintext !== "string") return "";
  if (isEncryptedSecret(plaintext)) return plaintext;

  const key = getOrCreateKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${PREFIX}${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(value) {
  if (!value || typeof value !== "string") return "";
  if (!isEncryptedSecret(value)) return value;

  try {
    const payload = value.slice(PREFIX.length);
    const [ivHex, authTagHex, cipherHex] = payload.split(":");
    if (!ivHex || !authTagHex || !cipherHex) return "";

    const key = getOrCreateKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(cipherHex, "hex")),
      decipher.final()
    ]);
    return decrypted.toString("utf8");
  } catch (err) {
    console.error("[CryptoService] Failed to decrypt stored secret:", err.message);
    return "";
  }
}
