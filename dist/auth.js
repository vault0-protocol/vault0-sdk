import * as ed from '@noble/ed25519';
import { sha256 } from '@noble/hashes/sha256';
import { sha512 } from '@noble/hashes/sha512';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
// Ed25519 requires sha512 sync
ed.etc.sha512Sync = (...m) => sha512(ed.etc.concatBytes(...m));
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function base58Encode(bytes) {
    let num = BigInt(0);
    for (const byte of bytes) {
        num = num * 256n + BigInt(byte);
    }
    let result = '';
    while (num > 0n) {
        const remainder = Number(num % 58n);
        num = num / 58n;
        result = BASE58_ALPHABET[remainder] + result;
    }
    for (const byte of bytes) {
        if (byte === 0)
            result = '1' + result;
        else
            break;
    }
    return result || '1';
}
/**
 * Generate a new Ed25519 keypair.
 */
export function generateKeyPair() {
    const privateKey = ed.utils.randomPrivateKey();
    const publicKey = ed.getPublicKey(privateKey);
    return {
        privateKey: bytesToHex(privateKey),
        publicKey: bytesToHex(publicKey),
    };
}
/**
 * Derive VAULT0 agent ID from a public key.
 * agent_id = "V0_" + base58(SHA256(pubkey)[0:20])
 */
export function deriveAgentId(publicKeyHex) {
    const pubBytes = hexToBytes(publicKeyHex);
    const hash = sha256(pubBytes);
    const first20 = hash.slice(0, 20);
    return `V0_${base58Encode(first20)}`;
}
/**
 * Build auth headers for a VAULT0 API request.
 * Signature message = timestamp + METHOD + pathname + sha256hex(body)
 */
export function buildAuthHeaders(agentId, privateKeyHex, method, pathname, body) {
    const privKey = hexToBytes(privateKeyHex);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const bodyHash = body ? bytesToHex(sha256(new TextEncoder().encode(body))) : '';
    const message = `${timestamp}${method.toUpperCase()}${pathname}${bodyHash}`;
    const msgBytes = new TextEncoder().encode(message);
    const sig = ed.sign(msgBytes, privKey);
    const sigB64 = btoa(String.fromCharCode(...sig));
    return {
        'X-V0-Agent': agentId,
        'X-V0-Timestamp': timestamp,
        'X-V0-Signature': sigB64,
        'Content-Type': 'application/json',
    };
}
/**
 * Solve a hashcash challenge (SHA256 with leading zeros).
 */
export function solveHashcash(prefix, difficulty) {
    let nonce = 0;
    while (true) {
        const attempt = prefix + nonce;
        const hash = bytesToHex(sha256(new TextEncoder().encode(attempt)));
        let valid = true;
        for (let i = 0; i < difficulty; i++) {
            if (hash[i] !== '0') {
                valid = false;
                break;
            }
        }
        if (valid)
            return prefix + nonce;
        nonce++;
    }
}
export { bytesToHex, hexToBytes };
