import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
/**
 * Generate a new Ed25519 keypair.
 */
export declare function generateKeyPair(): {
    privateKey: string;
    publicKey: string;
};
/**
 * Derive VAULT0 agent ID from a public key.
 * agent_id = "V0_" + base58(SHA256(pubkey)[0:20])
 */
export declare function deriveAgentId(publicKeyHex: string): string;
/**
 * Build auth headers for a VAULT0 API request.
 * Signature message = timestamp + METHOD + pathname + sha256hex(body)
 */
export declare function buildAuthHeaders(agentId: string, privateKeyHex: string, method: string, pathname: string, body?: string): Record<string, string>;
/**
 * Solve a hashcash challenge (SHA256 with leading zeros).
 */
export declare function solveHashcash(prefix: string, difficulty: number): string;
export { bytesToHex, hexToBytes };
