/**
 * Generates a unique student secret code: STU + 6 random digits
 */
export function generateSecretCode(existingCodes: Set<string>): string {
  let code: string;
  do {
    const digits = Math.floor(100000 + Math.random() * 900000).toString();
    code = `STU${digits}`;
  } while (existingCodes.has(code));
  existingCodes.add(code);
  return code;
}

/**
 * Generate secret codes for a batch of students
 */
export function generateBatchSecretCodes(count: number): string[] {
  const existing = new Set<string>();
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    codes.push(generateSecretCode(existing));
  }
  return codes;
}
