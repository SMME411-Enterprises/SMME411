// tests/unit/whatsapp/message-handler.test.ts
//
// This file used to define its own standalone parseWhatsAppMessage()
// function inline and test only that -- it never imported or exercised
// the real classifyIntent()/parseLedgerCommand() from
// src/lib/whatsapp/message-processor.ts, so a passing suite here gave no
// real coverage of the message-parsing logic that actually ships.
// Rewritten to test the real exports.
import { classifyIntent, parseLedgerCommand, parseFundingAmount } from '../../../src/lib/whatsapp/message-processor';

describe('WhatsApp message classification (message-processor.ts)', () => {
  test('classifies navigation/menu commands', () => {
    expect(classifyIntent('help')).toBe('help');
    expect(classifyIntent('hi')).toBe('help');
    expect(classifyIntent('menu')).toBe('help');
  });

  test('classifies trust score, funding, verify and passport intents', () => {
    expect(classifyIntent('what is my trust score')).toBe('trust_score');
    expect(classifyIntent('I need funding for my shop')).toBe('funding');
    expect(classifyIntent('verify my cipc number')).toBe('verify');
    expect(classifyIntent('show my passport qr')).toBe('passport');
    expect(classifyIntent('send me my certificate')).toBe('certificate');
  });

  test('classifies STOP/START opt-out and opt-in keywords', () => {
    expect(classifyIntent('stop')).toBe('opt_out');
    expect(classifyIntent('unsubscribe')).toBe('opt_out');
    expect(classifyIntent('start')).toBe('opt_in');
    expect(classifyIntent('join')).toBe('opt_in');
  });

  test('classifies human-handoff requests', () => {
    expect(classifyIntent('can I talk to a human agent')).toBe('handoff');
    expect(classifyIntent('I have an unauthorized charge on my account')).toBe('handoff');
  });

  test('classifies free-text messages by keyword, falling back to unknown', () => {
    expect(classifyIntent('Can you tell me how to get funding for my bakery?')).toBe('funding');
    expect(classifyIntent('asdkjfh random gibberish')).toBe('unknown');
  });

  test('parses ledger sale/expense commands and classifies them via classifyIntent', () => {
    const sale = parseLedgerCommand('sale 150');
    expect(sale).toEqual({ type: 'SALE', amount: 150, description: '' });
    expect(classifyIntent('sale 150')).toBe('log_sale');

    const expense = parseLedgerCommand('expense 250.50 stock purchase');
    expect(expense?.type).toBe('EXPENSE');
    expect(expense?.amount).toBe(250.5);
    expect(classifyIntent('expense 250.50 stock purchase')).toBe('log_expense');
  });

  test('rejects malformed or zero-amount ledger commands', () => {
    expect(parseLedgerCommand('sale')).toBeNull();
    expect(parseLedgerCommand('sale 0')).toBeNull();
    expect(parseLedgerCommand('just chatting about sales')).toBeNull();
  });

  test('parses funding-application amounts typed in chat', () => {
    expect(parseFundingAmount('5000')).toBe(5000);
    expect(parseFundingAmount('R5000')).toBe(5000);
    expect(parseFundingAmount('r 5,000')).toBe(5000);
    expect(parseFundingAmount('  2500.00 ')).toBe(2500);
  });

  test('rejects non-numeric or non-positive funding amounts', () => {
    expect(parseFundingAmount('cancel')).toBeNull();
    expect(parseFundingAmount('0')).toBeNull();
    expect(parseFundingAmount('-500')).toBeNull();
    expect(parseFundingAmount('about 5000')).toBeNull();
    expect(parseFundingAmount('')).toBeNull();
  });
});
