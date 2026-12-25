import { base64ToBytes, bytesToBase64 } from "../core/bytes.js";

export const createKeyPair = async () => {
  const A = await crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256",
    },
    false,
    ["deriveKey"],
  );
  return {
    k: A,
    pub: bytesToBase64(await crypto.subtle.exportKey("raw", A.publicKey)),
  };
};

export const deriveSharedKey = async (privateKey, publicKey) => {
  if (typeof publicKey != "string" || publicKey.length > 120) {
    throw 0;
  }
  return crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: await crypto.subtle.importKey(
        "raw",
        base64ToBytes(publicKey),
        {
          name: "ECDH",
          namedCurve: "P-256",
        },
        false,
        [],
      ),
    },
    privateKey.k.privateKey,
    {
      name: "AES-GCM",
      length: 256,
    },
    false,
    ["encrypt", "decrypt"],
  );
};

export const isPublicId = (value) => typeof value == "string" && /^[a-z0-9]{16,40}$/.test(value);
