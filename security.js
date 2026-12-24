export async function hashPin(pin) {
  const data = new TextEncoder().encode("pps::" + pin);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyPin(pin, hash) {
  if (!hash) return false;
  return (await hashPin(pin)) === hash;
}

export function biometricSupported() {
  if (typeof window === "undefined") return false;
  return !!window.PublicKeyCredential && !!navigator.credentials;
}

function b64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}

export async function enrollBiometric() {
  if (!biometricSupported()) throw new Error("Is device par biometric support nahi hai");
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "Paragon Public High School" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "principal", displayName: "Principal" },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
      timeout: 60000,
      attestation: "none",
    },
  });
  return b64(cred.rawId);
}

export async function verifyBiometric(idB64) {
  if (!idB64) return false;
  const raw = Uint8Array.from(atob(idB64), (c) => c.charCodeAt(0));
  const res = await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: "public-key", id: raw }],
      userVerification: "required",
      timeout: 60000,
    },
  });
  return !!res;
}