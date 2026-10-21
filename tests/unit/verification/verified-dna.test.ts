// tests/unit/verification/verified-dna.test.ts
//
// BusinessVerificationEngine's verifyCIPC/verifyBankAccount/verifySARS
// (src/lib/verification/VerifiedDNA.ts) used to treat ANY typed-in string
// over 3-6 characters as "verified" -- a business that just typed a
// CIPC/SARS/bank number into its own profile, with no real verification
// ever having happened, came back indistinguishable from a genuinely
// government/bank-verified business on the public certificate page. They
// now check the business's real cipc_active/sars_active flags and a real
// bank_accounts row, same as the rest of the verification pipeline.
function chainableResult(result: { data: any; error: any }) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    limit: jest.fn(() => chain),
    maybeSingle: jest.fn(async () => result),
    single: jest.fn(async () => result),
    then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

const mockFrom = jest.fn();

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: { from: (...args: any[]) => mockFrom(...args) },
}));

import { BusinessVerificationEngine } from '../../../src/lib/verification/VerifiedDNA';

describe('BusinessVerificationEngine CIPC/SARS/bank verification', () => {
  let engine: BusinessVerificationEngine;

  beforeEach(() => {
    engine = new BusinessVerificationEngine();
    mockFrom.mockReset();
  });

  it('does not verify CIPC for a business that only typed in a registration number, with no real cipc_active flag', async () => {
    const result = await engine.verifyCIPC({ registration_number: '2021/123456/07', cipc_active: false });
    expect(result.verified).toBe(false);
    expect(result.certificateUrl).toBeUndefined();
  });

  it('verifies CIPC when the real cipc_active flag is true and a registration number exists', async () => {
    const result = await engine.verifyCIPC({ registration_number: '2021/123456/07', cipc_active: true });
    expect(result.verified).toBe(true);
    expect(result.certificateUrl).toContain('2021/123456/07');
  });

  it('does not report SARS compliant for a business that only typed in a tax number, with no real sars_active flag', async () => {
    const result = await engine.verifySARS({ sars_number: '9012345678', sars_active: false });
    expect(result.compliant).toBe(false);
  });

  it('reports SARS compliant when the real sars_active flag is true and a tax number exists', async () => {
    const result = await engine.verifySARS({ sars_number: '9012345678', sars_active: true });
    expect(result.compliant).toBe(true);
  });

  it('does not verify a bank account when no verified row exists in bank_accounts', async () => {
    mockFrom.mockReturnValue(chainableResult({ data: null, error: null }));
    const result = await engine.verifyBankAccount('biz-1');
    expect(result.verified).toBe(false);
    expect(mockFrom).toHaveBeenCalledWith('bank_accounts');
  });

  it('verifies a bank account when a real verified row exists in bank_accounts', async () => {
    mockFrom.mockReturnValue(chainableResult({ data: { id: 'acc-1' }, error: null }));
    const result = await engine.verifyBankAccount('biz-1');
    expect(result.verified).toBe(true);
    expect(result.confirmationUrl).toContain('acc-1');
  });

  it('GPS verification is always honestly false -- no real geofence pipeline exists', async () => {
    const result = await engine.verifyGPS('Gugulethu, Cape Town');
    expect(result.verified).toBe(false);
  });
});
