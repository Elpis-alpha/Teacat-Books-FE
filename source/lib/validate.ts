/**
 * Small client-side validators. The server always does the authoritative check.
 */

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Number of bytes a base58 string decodes to, or -1 if it has a non-base58 character. */
function base58ByteLength(input: string): number {
  const bytes: number[] = [];
  for (const char of input) {
    let carry = BASE58_ALPHABET.indexOf(char);
    if (carry < 0) return -1;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  // Each leading "1" encodes a leading zero byte.
  let zeros = 0;
  while (zeros < input.length && input[zeros] === "1") zeros++;
  return bytes.length + zeros;
}

/**
 * A Solana wallet address: base58, 32 to 44 characters, decoding to exactly
 * 32 bytes. Same rule `new PublicKey(address)` from @solana/web3.js enforced.
 */
export function isSolanaAddress(address: string): boolean {
  return BASE58_RE.test(address) && base58ByteLength(address) === 32;
}
