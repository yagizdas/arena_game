export const base64ToBuffer = (text) => Uint8Array.from(atob(text), (e) => e.charCodeAt(0)).buffer;
export const bytesToBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
export const base64ToBytes = (text) => Uint8Array.from(atob(text), (e) => e.charCodeAt(0));
