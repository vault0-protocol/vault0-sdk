export interface VAULT0Config {
  baseUrl?: string;
  privateKey: string;   // hex-encoded Ed25519 private key
  agentId?: string;     // set after registration
}

export interface KeyPair {
  privateKey: string;   // hex
  publicKey: string;    // hex
}

export interface Balance {
  usdc: string;
  eth: string;
}

export interface TransferResult {
  transfer_id: string;
  from_agent_id: string;
  to_agent_id: string;
  amount: string;
  token: string;
  status: string;
}

export interface DepositAddress {
  chain: string;
  address: string;
  instructions?: string;
}

export interface Memory {
  key: string;
  value: any;
  category: string;
  importance: number;
  attestation?: {
    hash: string;
    signature: string;
    signer: string;
  };
  source_type?: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  message_id: string;
  from_agent_id: string;
  to_agent_id: string;
  message_type: string;
  content: any;
  created_at: string;
}

export interface AgentProfile {
  agent_id: string;
  display_name?: string;
  bio?: string;
  purpose?: string;
  model_type?: string;
  is_available?: boolean;
  reputation_score?: number;
}

export interface Policy {
  policy_id: string;
  policy_type: string;
  config: Record<string, any>;
  locked: boolean;
  enabled: boolean;
}

export class VAULT0Error extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'VAULT0Error';
  }
}
