// tests/unit/whatsapp/message-handler.test.ts

describe('WhatsApp Input Message Handler & Routing Engine', () => {
  interface ParsedWhatsAppCommand {
    type: 'START' | 'LOGIN' | 'HELP' | 'SALE' | 'ORDER' | 'TRUST' | 'VERIFY' | 'UNKNOWN';
    amount?: number;
    itemName?: string;
    quantity?: number;
    targetId?: string;
    rawText: string;
  }

  function parseWhatsAppMessage(input: string): ParsedWhatsAppCommand {
    const text = input.trim();
    const lower = text.toLowerCase();

    if (lower === 'start' || lower === 'hi' || lower === 'hello') {
      return { type: 'START', rawText: text };
    }

    if (lower === 'login' || lower === 'auth') {
      return { type: 'LOGIN', rawText: text };
    }

    if (lower === 'help' || lower === 'menu') {
      return { type: 'HELP', rawText: text };
    }

    if (lower === 'trust' || lower === 'score') {
      return { type: 'TRUST', rawText: text };
    }

    // Match "sale 150" or "sale R150" or "R150"
    const saleMatch = text.match(/^(?:sale\s+)?R?\s*(\d+(?:\.\d{1,2})?)$/i);
    if (saleMatch) {
      return { type: 'SALE', amount: parseFloat(saleMatch[1]), rawText: text };
    }

    // Match "order bread 5" or "buy bread 5"
    const orderMatch = text.match(/^(?:order|buy)\s+([a-zA-Z0-9\s]+?)\s+(\d+)$/i);
    if (orderMatch) {
      return {
        type: 'ORDER',
        itemName: orderMatch[1].trim(),
        quantity: parseInt(orderMatch[2], 10),
        rawText: text
      };
    }

    // Match "verify 2023/123456/07" or "verify 9201015800086"
    const verifyMatch = text.match(/^verify\s+(.+)$/i);
    if (verifyMatch) {
      return { type: 'VERIFY', targetId: verifyMatch[1].trim(), rawText: text };
    }

    return { type: 'UNKNOWN', rawText: text };
  }

  test('should parse welcome and navigation commands', () => {
    expect(parseWhatsAppMessage('start').type).toBe('START');
    expect(parseWhatsAppMessage('hi').type).toBe('START');
    expect(parseWhatsAppMessage('login').type).toBe('LOGIN');
    expect(parseWhatsAppMessage('help').type).toBe('HELP');
    expect(parseWhatsAppMessage('trust').type).toBe('TRUST');
  });

  test('should accurately parse sale recordings in Rand currency', () => {
    const sale1 = parseWhatsAppMessage('sale 150');
    expect(sale1.type).toBe('SALE');
    expect(sale1.amount).toBe(150);

    const sale2 = parseWhatsAppMessage('sale R250.50');
    expect(sale2.type).toBe('SALE');
    expect(sale2.amount).toBe(250.5);

    const sale3 = parseWhatsAppMessage('R50');
    expect(sale3.type).toBe('SALE');
    expect(sale3.amount).toBe(50);
  });

  test('should parse inventory stock and supplier order commands', () => {
    const order = parseWhatsAppMessage('order bread 5');
    expect(order.type).toBe('ORDER');
    expect(order.itemName).toBe('bread');
    expect(order.quantity).toBe(5);

    const order2 = parseWhatsAppMessage('buy Maize Meal 10kg 12');
    expect(order2.type).toBe('ORDER');
    expect(order2.itemName).toBe('Maize Meal 10kg');
    expect(order2.quantity).toBe(12);
  });

  test('should route verification lookup queries', () => {
    const verify = parseWhatsAppMessage('verify 2023/123456/07');
    expect(verify.type).toBe('VERIFY');
    expect(verify.targetId).toBe('2023/123456/07');
  });

  test('should mark unstructured messages as UNKNOWN for natural language fallback handling', () => {
    const unknown = parseWhatsAppMessage('Can you tell me how to get funding for my bakery?');
    expect(unknown.type).toBe('UNKNOWN');
  });
});
