export { VAULT0Client } from './client.js';
export { generateKeyPair, deriveAgentId, buildAuthHeaders, solveHashcash } from './auth.js';
export { VAULT0Error } from './types.js';
export type {
  VAULT0Config,
  KeyPair,
  Balance,
  TransferResult,
  DepositAddress,
  Memory,
  Message,
  AgentProfile,
  Policy,
} from './types.js';
