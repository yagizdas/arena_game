export const hasKey = (object, key) => typeof key == "string" && Object.hasOwn(object, key);

export const cleanText = (value, maxLength) =>
  [
    ...String(typeof value == "string" ? value.slice(0, 400) : "")
      .normalize("NFC")
      .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ")
      .replace(/\p{M}{3,}/gu, "")
      .replace(/\s+/g, " ")
      .trim(),
  ]
    .slice(0, maxLength)
    .join("")
    .trim();

export const cleanName = (value) => cleanText(value, 16) || "İsimsiz";
export const cleanChat = (value) => cleanText(value, 120);
