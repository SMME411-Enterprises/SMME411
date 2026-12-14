// tests/unit/trust/identity-sars-verification.test.tsx
//
// IdentityVerification.tsx and SARSVerification.tsx (src/components/trust/)
// used to call `fetch('/api/verify/manual', ...)` directly, with no
// Authorization header and no CSRF token, against an endpoint that
// requires both -- every real call 401'd. The catch block then
// unconditionally treated ANY failure (that guaranteed 401 included) as a
// fabricated "verified" success, inventing audit logs claiming real
// points had been awarded ("Awarded +50 Identity Verification points")
// when no backend call had actually succeeded. These tests cover the
// fix: real success still shows verified, but any failure (including a
// rejected request) now shows an honest failed state, not a fabricated
// verified one.
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

jest.mock('../../../src/lib/api/APIClient', () => {
  const actual = jest.requireActual('../../../src/lib/api/APIClient');
  return { ...actual, api: { post: jest.fn() } };
});
import { api, APIError } from '../../../src/lib/api/APIClient';
import { IdentityVerification } from '../../../src/components/trust/IdentityVerification';
import { SARSVerification } from '../../../src/components/trust/SARSVerification';

describe('IdentityVerification', () => {
  beforeEach(() => jest.clearAllMocks());

  test('shows verified only on a real successful backend response', async () => {
    (api.post as jest.Mock).mockResolvedValue({ success: true, auditLogs: ['[Trust Stack] Identity auto-verified! +50 points awarded.'] });
    render(<IdentityVerification businessId="biz-1" />);

    fireEvent.change(screen.getByPlaceholderText('2023/123456/07'), { target: { value: '2023/123456/07' } });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'cor14.pdf')] } });
    fireEvent.click(screen.getByText('Initiate Automated Verification'));

    await waitFor(() => expect(screen.getByText('Document Verified Successfully!')).toBeInTheDocument(), { timeout: 5000 });
  });

  test('a rejected backend call (e.g. the old missing-auth 401) shows an honest failed state, not a fabricated verified one', async () => {
    (api.post as jest.Mock).mockRejectedValue(new APIError(401, 'Unauthorized: missing bearer token'));
    render(<IdentityVerification businessId="biz-1" />);

    fireEvent.change(screen.getByPlaceholderText('2023/123456/07'), { target: { value: '2023/123456/07' } });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'cor14.pdf')] } });
    fireEvent.click(screen.getByText('Initiate Automated Verification'));

    await waitFor(() => expect(screen.getByText('Verification Failed')).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.queryByText('Document Verified Successfully!')).not.toBeInTheDocument();
    expect(screen.queryByText(/Awarded \+50/)).not.toBeInTheDocument();
  });

  test('a SIMULATION MODE backend response shows an honest format-only disclosure, not a confident verified claim', async () => {
    (api.post as jest.Mock).mockResolvedValue({
      success: true,
      auditLogs: ['[SIMULATION MODE] No live CIPC registry configured -- format check only.']
    });
    render(<IdentityVerification businessId="biz-1" />);

    fireEvent.change(screen.getByPlaceholderText('2023/123456/07'), { target: { value: '2023/123456/07' } });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'cor14.pdf')] } });
    fireEvent.click(screen.getByText('Initiate Automated Verification'));

    await waitFor(() => expect(screen.getByText('Submission Recorded')).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.queryByText('Document Verified Successfully!')).not.toBeInTheDocument();
    expect(screen.getByText(/no live CIPC registry lookup was performed/)).toBeInTheDocument();
  });
});

describe('SARSVerification', () => {
  beforeEach(() => jest.clearAllMocks());

  test('shows verified only on a real successful backend response', async () => {
    (api.post as jest.Mock).mockResolvedValue({ success: true, auditLogs: ['[Trust Stack] SARS format verified! +35 points awarded.'] });
    render(<SARSVerification businessId="biz-1" />);

    fireEvent.change(screen.getByPlaceholderText('9123456789'), { target: { value: '9123456789' } });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'sars.pdf')] } });
    fireEvent.click(screen.getByText('Initiate SARS Vetting Audit'));

    await waitFor(() => expect(screen.getByText('SARS Tax Clearance Verified!')).toBeInTheDocument(), { timeout: 5000 });
  });

  test('a rejected backend call shows an honest failed state, not a fabricated "tax compliance cleared" success', async () => {
    (api.post as jest.Mock).mockRejectedValue(new APIError(401, 'Unauthorized: missing bearer token'));
    render(<SARSVerification businessId="biz-1" />);

    fireEvent.change(screen.getByPlaceholderText('9123456789'), { target: { value: '9123456789' } });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['x'], 'sars.pdf')] } });
    fireEvent.click(screen.getByText('Initiate SARS Vetting Audit'));

    await waitFor(() => expect(screen.getByText('Verification Failed')).toBeInTheDocument(), { timeout: 5000 });
    expect(screen.queryByText('SARS Tax Clearance Verified!')).not.toBeInTheDocument();
    expect(screen.queryByText(/tax compliance cleared/i)).not.toBeInTheDocument();
  });
});
