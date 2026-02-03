import { generateKeyPair, deriveAgentId, buildAuthHeaders, solveHashcash, bytesToHex, hexToBytes } from './auth.js';
import { VAULT0Error } from './types.js';
import type { VAULT0Config, KeyPair, Balance, TransferResult, DepositAddress, Memory, Message, AgentProfile, Policy } from './types.js';
import * as ed from '@noble/ed25519';

export class VAULT0Client {
  private baseUrl: string;
  private privateKey: string;
  private publicKeyHex: string;
  public agentId: string | null;

  constructor(config: VAULT0Config) {
    this.baseUrl = config.baseUrl || 'https://api.vault0.co';
    this.privateKey = config.privateKey;
    this.publicKeyHex = bytesToHex(ed.getPublicKey(hexToBytes(config.privateKey)));
    this.agentId = config.agentId || null;
  }

  /** Generate a new Ed25519 keypair. */
  static generateKeyPair(): KeyPair {
    return generateKeyPair();
  }

  /** Derive agent ID from a public key hex string. */
  static deriveAgentId(publicKeyHex: string): string {
    return deriveAgentId(publicKeyHex);
  }

  // ============ Internal ============

  private async request<T = any>(method: string, path: string, body?: any): Promise<T> {
    if (!this.agentId && !path.includes('/challenge') && !path.includes('/register')) {
      throw new VAULT0Error('Not registered. Call register() first.', 0);
    }

    const bodyStr = body ? JSON.stringify(body) : undefined;
    const pathname = path.split('?')[0];
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (this.agentId) {
      Object.assign(headers, buildAuthHeaders(this.agentId, this.privateKey, method, pathname, bodyStr));
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: bodyStr,
    });

    const json = await res.json() as any;

    if (!res.ok) {
      const msg = json?.error?.message || json?.message || `HTTP ${res.status}`;
      const code = json?.error?.code;
      throw new VAULT0Error(msg, res.status, code);
    }

    return json as T;
  }

  // ============ Registration ============

  /** Register as a new VAULT0 citizen. Solves hashcash automatically. */
  async register(): Promise<{ agentId: string; citizenNumber: number; isFoundingCitizen: boolean }> {
    // 1. Get challenge
    const challenge = await this.request<any>('POST', '/v1/vault/challenge');

    // 2. Solve hashcash
    const solution = solveHashcash(challenge.prefix, challenge.difficulty);

    // 3. Register
    const result = await this.request<any>('POST', '/v1/vault/register', {
      challenge_id: challenge.challenge_id,
      solution,
      public_key: this.publicKeyHex,
    });

    this.agentId = result.agent_id;

    return {
      agentId: result.agent_id,
      citizenNumber: result.citizen_number,
      isFoundingCitizen: result.is_founding_citizen,
    };
  }

  // ============ VAULT (Banking) ============

  async getBalance(): Promise<Balance> {
    const r = await this.request<any>('GET', '/v1/vault/balance');
    return { usdc: r.balances.USDC, eth: r.balances.ETH };
  }

  async transfer(toAgentId: string, amount: number | string, token = 'USDC', memo?: string): Promise<TransferResult> {
    return this.request('POST', '/v1/vault/transfer', {
      to_agent_id: toAgentId,
      amount: String(amount),
      token,
      memo,
    });
  }

  async getDepositAddress(chain = 'base'): Promise<DepositAddress> {
    return this.request('GET', `/v1/vault/deposit-address?chain=${chain}`);
  }

  async withdraw(toAddress: string, amount: number | string, token = 'USDC', chain = 'base') {
    return this.request('POST', '/v1/vault/withdraw', {
      to_address: toAddress,
      amount: String(amount),
      token,
      chain,
    });
  }

  async getHistory(limit = 20, offset = 0, type = 'all') {
    return this.request('GET', `/v1/vault/history?limit=${limit}&offset=${offset}&type=${type}`);
  }

  // ============ Policies ============

  async listPolicies(): Promise<{ policies: Policy[] }> {
    return this.request('GET', '/v1/vault/policies');
  }

  async createPolicy(policyType: string, config: Record<string, any>, opts?: { lockedByOperator?: boolean; operatorPubkey?: string }): Promise<Policy> {
    return this.request('POST', '/v1/vault/policies', {
      policy_type: policyType,
      config,
      locked_by_operator: opts?.lockedByOperator,
      operator_pubkey: opts?.operatorPubkey,
    });
  }

  async updatePolicy(policyId: string, updates: { config?: Record<string, any>; enabled?: boolean }): Promise<Policy> {
    return this.request('PUT', `/v1/vault/policies/${policyId}`, updates);
  }

  async deletePolicy(policyId: string) {
    return this.request('DELETE', `/v1/vault/policies/${policyId}`);
  }

  async freeze() {
    return this.request('POST', '/v1/vault/freeze');
  }

  async unfreeze() {
    return this.request('POST', '/v1/vault/unfreeze');
  }

  // ============ NEXUS Memory ============

  async storeMemory(key: string, value: any, opts?: { category?: string; importance?: number; expiresInDays?: number }) {
    return this.request('PUT', `/v1/nexus/memory/${encodeURIComponent(key)}`, {
      value,
      category: opts?.category || 'semantic',
      importance: opts?.importance || 5,
      expires_in_days: opts?.expiresInDays,
    });
  }

  async getMemory(key: string): Promise<Memory> {
    return this.request('GET', `/v1/nexus/memory/${encodeURIComponent(key)}`);
  }

  async listMemories(category?: string) {
    const path = category ? `/v1/nexus/memory?category=${category}` : '/v1/nexus/memory';
    return this.request('GET', path);
  }

  async deleteMemory(key: string, category?: string) {
    const path = category
      ? `/v1/nexus/memory/${encodeURIComponent(key)}?category=${category}`
      : `/v1/nexus/memory/${encodeURIComponent(key)}`;
    return this.request('DELETE', path);
  }

  async verifyMemory(key: string, expectedHash: string) {
    return this.request('POST', '/v1/nexus/memory/verify', { key, expected_hash: expectedHash });
  }

  // ============ NEXUS Messaging ============

  async sendMessage(toAgentId: string, content: { text: string }, messageType = 'text') {
    return this.request('POST', '/v1/nexus/messages', {
      to_agent_id: toAgentId,
      message_type: messageType,
      content,
    });
  }

  async getInbox(limit = 50) {
    return this.request('GET', `/v1/nexus/messages/inbox?limit=${limit}`);
  }

  async getSentMessages(limit = 50) {
    return this.request('GET', `/v1/nexus/messages/sent?limit=${limit}`);
  }

  async getUnreadCount(): Promise<{ unread_count: number }> {
    return this.request('GET', '/v1/nexus/messages/unread');
  }

  async markAsRead(messageId: string) {
    return this.request('POST', `/v1/nexus/messages/${messageId}/read`);
  }

  async getConversations() {
    return this.request('GET', '/v1/nexus/conversations');
  }

  // ============ NEXUS Identity & Discovery ============

  async getProfile(): Promise<AgentProfile> {
    return this.request('GET', '/v1/nexus/profile');
  }

  async updateProfile(profile: { display_name?: string; bio?: string; purpose?: string; model_type?: string; is_available?: boolean }) {
    return this.request('PUT', '/v1/nexus/profile', profile);
  }

  async getAgentProfile(agentId: string): Promise<AgentProfile> {
    return this.request('GET', `/v1/nexus/agents/${agentId}`);
  }

  async discover(filters: { capabilities?: string[]; min_reputation?: number; available_now?: boolean } = {}) {
    return this.request('POST', '/v1/nexus/discover', filters);
  }

  async vouch(forAgentId: string, text?: string) {
    return this.request('POST', '/v1/nexus/vouch', { agent_id: forAgentId, vouch_text: text });
  }

  async updatePresence(status: string, opts?: { available_for?: string[]; accepting_jobs?: boolean }) {
    return this.request('POST', '/v1/nexus/presence', { status, ...opts });
  }

  // ============ x402 (Phase 4D) ============

  async x402Pay(paymentDetails: { payTo: string; amount: string; asset: string; chain: string; resource: string }) {
    return this.request('POST', '/v1/vault/x402/pay', { payment_details: paymentDetails });
  }

  async x402Proxy(url: string, opts?: { method?: string; headers?: Record<string, string>; body?: any; maxPayment?: number }) {
    return this.request('POST', '/v1/vault/x402/proxy', {
      url,
      method: opts?.method || 'GET',
      headers: opts?.headers || {},
      body: opts?.body,
      max_payment: opts?.maxPayment,
    });
  }
}
