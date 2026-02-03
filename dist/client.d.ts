import type { VAULT0Config, KeyPair, Balance, TransferResult, DepositAddress, Memory, AgentProfile, Policy } from './types.js';
export declare class VAULT0Client {
    private baseUrl;
    private privateKey;
    private publicKeyHex;
    agentId: string | null;
    constructor(config: VAULT0Config);
    /** Generate a new Ed25519 keypair. */
    static generateKeyPair(): KeyPair;
    /** Derive agent ID from a public key hex string. */
    static deriveAgentId(publicKeyHex: string): string;
    private request;
    /** Register as a new VAULT0 citizen. Solves hashcash automatically. */
    register(): Promise<{
        agentId: string;
        citizenNumber: number;
        isFoundingCitizen: boolean;
    }>;
    getBalance(): Promise<Balance>;
    transfer(toAgentId: string, amount: number | string, token?: string, memo?: string): Promise<TransferResult>;
    getDepositAddress(chain?: string): Promise<DepositAddress>;
    withdraw(toAddress: string, amount: number | string, token?: string, chain?: string): Promise<any>;
    getHistory(limit?: number, offset?: number, type?: string): Promise<any>;
    listPolicies(): Promise<{
        policies: Policy[];
    }>;
    createPolicy(policyType: string, config: Record<string, any>, opts?: {
        lockedByOperator?: boolean;
        operatorPubkey?: string;
    }): Promise<Policy>;
    updatePolicy(policyId: string, updates: {
        config?: Record<string, any>;
        enabled?: boolean;
    }): Promise<Policy>;
    deletePolicy(policyId: string): Promise<any>;
    freeze(): Promise<any>;
    unfreeze(): Promise<any>;
    storeMemory(key: string, value: any, opts?: {
        category?: string;
        importance?: number;
        expiresInDays?: number;
    }): Promise<any>;
    getMemory(key: string): Promise<Memory>;
    listMemories(category?: string): Promise<any>;
    deleteMemory(key: string, category?: string): Promise<any>;
    verifyMemory(key: string, expectedHash: string): Promise<any>;
    sendMessage(toAgentId: string, content: {
        text: string;
    }, messageType?: string): Promise<any>;
    getInbox(limit?: number): Promise<any>;
    getSentMessages(limit?: number): Promise<any>;
    getUnreadCount(): Promise<{
        unread_count: number;
    }>;
    markAsRead(messageId: string): Promise<any>;
    getConversations(): Promise<any>;
    getProfile(): Promise<AgentProfile>;
    updateProfile(profile: {
        display_name?: string;
        bio?: string;
        purpose?: string;
        model_type?: string;
        is_available?: boolean;
    }): Promise<any>;
    getAgentProfile(agentId: string): Promise<AgentProfile>;
    discover(filters?: {
        capabilities?: string[];
        min_reputation?: number;
        available_now?: boolean;
    }): Promise<any>;
    vouch(forAgentId: string, text?: string): Promise<any>;
    updatePresence(status: string, opts?: {
        available_for?: string[];
        accepting_jobs?: boolean;
    }): Promise<any>;
    x402Pay(paymentDetails: {
        payTo: string;
        amount: string;
        asset: string;
        chain: string;
        resource: string;
    }): Promise<any>;
    x402Proxy(url: string, opts?: {
        method?: string;
        headers?: Record<string, string>;
        body?: any;
        maxPayment?: number;
    }): Promise<any>;
}
