// tests/unit/compliance/beneficial-ownership.test.tsx
//
// src/components/compliance/BeneficialOwnership.tsx talks straight to
// Supabase client-side (no backend route exists for it). This covers the
// fixes made alongside migration 443_fix_beneficial_declarations_rls_and_status.sql:
// real SA ID validation for South African nationals (but not for foreign
// beneficial owners, who use a passport number), declared_by now
// populated from the signed-in user, submitDeclaration doing one insert
// with status 'declared' instead of an insert-then-update that always
// failed a check-constraint violation, and fetchData surfacing real query
// errors instead of silently showing "no declaration yet".
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BeneficialOwnership } from '../../../src/components/compliance/BeneficialOwnership';

const TEST_USER = { id: 'user-1', email: 'owner@example.co.za', name: 'Owner', role: 'trader' as const };

jest.mock('../../../src/lib/AuthContext', () => ({
  useAuth: () => ({ user: TEST_USER })
}));

function chainableResult(result: { data: any; error: any }) {
  const chain: any = {
    select: jest.fn(() => chain),
    eq: jest.fn(() => chain),
    order: jest.fn(() => chain),
    insert: jest.fn((payload: any) => {
      chain.lastInsertPayload = payload;
      return chainableResult(result);
    }),
    delete: jest.fn(() => chain),
    then: (resolve: any, reject: any) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

const mockFrom = jest.fn();
const insertCalls: Array<{ table: string; payload: any }> = [];
const updateCalls: Array<{ table: string; payload: any }> = [];

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: { from: (table: string) => mockFrom(table) }
}));

function setupSupabaseMock(options: {
  ownersError?: any;
  owners?: any[];
} = {}) {
  insertCalls.length = 0;
  updateCalls.length = 0;
  mockFrom.mockImplementation((table: string) => {
    if (table === 'beneficial_owners') {
      const chain: any = chainableResult({ data: options.owners || [], error: options.ownersError || null });
      chain.insert = jest.fn((payload: any) => {
        insertCalls.push({ table, payload });
        return chainableResult({ data: [{ id: 'owner-new' }], error: null });
      });
      return chain;
    }
    if (table === 'securities_register') {
      return chainableResult({ data: [], error: null });
    }
    if (table === 'beneficial_declarations') {
      const chain: any = chainableResult({ data: [], error: null });
      chain.insert = jest.fn((payload: any) => {
        insertCalls.push({ table, payload });
        return chainableResult({ data: [{ id: 'dec-new' }], error: null });
      });
      chain.update = jest.fn((payload: any) => {
        updateCalls.push({ table, payload });
        return chainableResult({ data: [{ id: 'dec-new' }], error: null });
      });
      return chain;
    }
    // notifications and anything else
    return chainableResult({ data: null, error: null });
  });
}

describe('BeneficialOwnership', () => {
  let alertSpy: jest.SpyInstance;
  let confirmSpy: jest.SpyInstance;

  beforeEach(() => {
    setupSupabaseMock();
    alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    alertSpy.mockRestore();
    confirmSpy.mockRestore();
  });

  test('rejects an invalid South African ID number (bad Luhn checksum) without inserting', async () => {
    render(<BeneficialOwnership businessId="biz-1" />);
    await waitFor(() => expect(screen.getByText('Add Owner')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Add Owner'));
    fireEvent.change(screen.getByPlaceholderText('Insert owner name as in ID ledger'), { target: { value: 'Thoko Nkwanyana' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 8804125092083'), { target: { value: '8804125092088' } });

    const addButtons = screen.getAllByText('Add Owner');
    fireEvent.click(addButtons[addButtons.length - 1]);

    expect(alertSpy).toHaveBeenCalledWith(expect.stringMatching(/checksum/i));
    expect(insertCalls.find((c) => c.table === 'beneficial_owners')).toBeUndefined();
  });

  test('accepts a valid South African ID number and populates declared_by from the signed-in user', async () => {
    render(<BeneficialOwnership businessId="biz-1" />);
    await waitFor(() => expect(screen.getByText('Add Owner')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Add Owner'));
    fireEvent.change(screen.getByPlaceholderText('Insert owner name as in ID ledger'), { target: { value: 'Thoko Nkwanyana' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 8804125092083'), { target: { value: '8804125092087' } });

    const addButtons = screen.getAllByText('Add Owner');
    fireEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => expect(insertCalls.some((c) => c.table === 'beneficial_owners')).toBe(true));
    const ownerInsert = insertCalls.find((c) => c.table === 'beneficial_owners')!;
    expect(ownerInsert.payload.declared_by).toBe('user-1');
    expect(ownerInsert.payload.id_number).toBe('8804125092087');
  });

  test('does not apply the South African ID checksum to a foreign national\'s passport number', async () => {
    render(<BeneficialOwnership businessId="biz-1" />);
    await waitFor(() => expect(screen.getByText('Add Owner')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Add Owner'));
    fireEvent.change(screen.getByPlaceholderText('Insert owner name as in ID ledger'), { target: { value: 'John Moyo' } });
    fireEvent.change(screen.getByPlaceholderText('e.g. 8804125092083'), { target: { value: 'ZN1234567' } });
    fireEvent.change(screen.getByDisplayValue('South African'), { target: { value: 'Zimbabwean' } });

    const addButtons = screen.getAllByText('Add Owner');
    fireEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => expect(insertCalls.some((c) => c.table === 'beneficial_owners')).toBe(true));
    expect(alertSpy).not.toHaveBeenCalledWith(expect.stringMatching(/checksum|13 digits/i));
  });

  test('submitDeclaration performs a single insert with status "declared" and declared_by, not an insert-then-update', async () => {
    setupSupabaseMock({ owners: [{ id: 'o1', ownership_percentage: 100, full_name: 'Thoko' }] });
    render(<BeneficialOwnership businessId="biz-1" />);

    await waitFor(() => expect(screen.getByText('Submit to CIPC')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Submit to CIPC'));

    await waitFor(() => expect(insertCalls.some((c) => c.table === 'beneficial_declarations')).toBe(true));
    const decInsert = insertCalls.find((c) => c.table === 'beneficial_declarations')!;
    expect(decInsert.payload.status).toBe('declared');
    expect(decInsert.payload.declared_by).toBe('user-1');
    expect(updateCalls.find((c) => c.table === 'beneficial_declarations')).toBeUndefined();
  });

  test('surfaces a real fetch error instead of silently showing "no declaration yet"', async () => {
    setupSupabaseMock({ ownersError: { message: 'permission denied for table beneficial_owners' } });
    render(<BeneficialOwnership businessId="biz-1" />);

    await waitFor(() => expect(screen.getByText('Could not load beneficial ownership data')).toBeInTheDocument());
    expect(screen.getByText(/permission denied/i)).toBeInTheDocument();
  });
});
