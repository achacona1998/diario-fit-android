import * as Crypto from "expo-crypto";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";

const FORMAT = "diario-fit-encrypted-backup";
const VERSION = 1;
const ITERATIONS = 600_000;

type EncryptedBackup = {
  app: "Diario Fit";
  format: typeof FORMAT;
  version: typeof VERSION;
  kdf: "PBKDF2-SHA256";
  iterations: typeof ITERATIONS;
  salt: string;
  ciphertext: string;
};

async function deriveKey(password: string, salt: Uint8Array) {
  const keyBytes = await pbkdf2Async(
    sha256,
    utf8ToBytes(password),
    salt,
    { c: ITERATIONS, dkLen: 32, asyncTick: 1000 },
  );
  return Crypto.AESEncryptionKey.import(keyBytes);
}

export function isEncryptedBackup(content: string): boolean {
  try {
    const parsed: unknown = JSON.parse(content);
    return (
      typeof parsed === "object" &&
      parsed !== null &&
      "format" in parsed &&
      parsed.format === FORMAT
    );
  } catch {
    return false;
  }
}

export async function encryptBackup(
  content: string,
  password: string,
): Promise<string> {
  if (password.length < 12)
    throw new Error("Usa una frase de al menos 12 caracteres para cifrar la copia.");

  const salt = await Crypto.getRandomBytesAsync(16);
  const key = await deriveKey(password, salt);
  const sealed = await Crypto.aesEncryptAsync(utf8ToBytes(content), key);
  const backup: EncryptedBackup = {
    app: "Diario Fit",
    format: FORMAT,
    version: VERSION,
    kdf: "PBKDF2-SHA256",
    iterations: ITERATIONS,
    salt: bytesToHex(salt),
    ciphertext: await sealed.combined("base64"),
  };
  return JSON.stringify(backup, null, 2);
}

export async function decryptBackup(
  content: string,
  password: string,
): Promise<string> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("El archivo cifrado no contiene un JSON válido.");
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("app" in parsed) ||
    parsed.app !== "Diario Fit" ||
    !("format" in parsed) ||
    parsed.format !== FORMAT ||
    !("version" in parsed) ||
    parsed.version !== VERSION ||
    !("kdf" in parsed) ||
    parsed.kdf !== "PBKDF2-SHA256" ||
    !("iterations" in parsed) ||
    parsed.iterations !== ITERATIONS ||
    !("salt" in parsed) ||
    typeof parsed.salt !== "string" ||
    !/^[0-9a-f]{32}$/i.test(parsed.salt) ||
    !("ciphertext" in parsed) ||
    typeof parsed.ciphertext !== "string" ||
    !parsed.ciphertext
  ) {
    throw new Error("El archivo no es una copia cifrada compatible de Diario Fit.");
  }
  if (!password)
    throw new Error("Escribe la frase de cifrado para restaurar esta copia.");

  try {
    const key = await deriveKey(password, hexToBytes(parsed.salt));
    const sealed = Crypto.AESSealedData.fromCombined(parsed.ciphertext);
    const plaintext = await Crypto.aesDecryptAsync(sealed, key, {
      output: "bytes",
    });
    return new TextDecoder().decode(plaintext);
  } catch {
    throw new Error(
      "No se pudo descifrar la copia. Comprueba la frase o el archivo.",
    );
  }
}
