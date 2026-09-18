// src/lib/verification/bank-statement-parser.ts
import { getAI } from '../ai/gemini-config';

export interface BankStatementData {
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  statementPeriod: string;
  monthlyTurnovers: number[];
  avgMonthlyTurnover: number;
  transactionCount: number;
  accountType: 'cheque' | 'savings' | 'business' | 'unknown';
  confidence: number;
}

export interface BankStatementAnalysis {
  success: boolean;
  data?: BankStatementData;
  error?: string;
  matchScore?: number;
  nameMatch?: boolean;
}

export class BankStatementParser {
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly SUPPORTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

  // Main method: Parse bank statement from file
  static async parseStatement(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    businessOwnerName: string
  ): Promise<BankStatementAnalysis> {
    // Validate file
    if (!this.isValidFile(fileBuffer, mimeType)) {
      return {
        success: false,
        error: 'Invalid file format. Please upload PDF, JPG, or PNG (max 10MB)'
      };
    }

    try {
      // Convert file to base64 for Gemini vision
      const base64Data = fileBuffer.toString('base64');
      
      // Build Gemini prompt
      const prompt = this.buildPrompt();
      
      // Call Gemini with the file
      const response = await this.callGeminiVision(prompt, base64Data, mimeType);

      // Parse the response
      const parsedData = this.parseGeminiResponse(response);

      if (!parsedData) {
        return {
          success: false,
          error: 'Failed to parse bank statement. Please ensure the statement is clear and readable.'
        };
      }

      // Validate extracted data
      const validation = this.validateExtractedData(parsedData);

      if (!validation.valid) {
        return {
          success: false,
          error: validation.error || 'Could not extract complete data from statement'
        };
      }

      // Match account holder name against business owner
      const matchResult = this.matchName(
        parsedData.accountHolderName,
        businessOwnerName
      );

      return {
        success: true,
        data: parsedData,
        matchScore: matchResult.score,
        nameMatch: matchResult.match
      };

    } catch (error) {
      console.error('Bank statement parsing failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process bank statement'
      };
    }
  }

  // Build the Gemini prompt
  private static buildPrompt(): string {
    return `
You are an expert bank statement analyzer for South African banks. Analyze this document, which is a bank statement.

Extract the following information and return ONLY valid JSON:

{
  "bankName": "The name of the bank (e.g., 'Capitec', 'FNB', 'Standard Bank', 'ABSA', 'Nedbank', 'TymeBank', 'African Bank', 'Discovery Bank')",
  "accountNumber": "The full account number from the statement",
  "accountHolderName": "The full name of the account holder as shown on the statement",
  "statementPeriod": "The statement period (e.g., 'Jan 2025 - Mar 2025' or '01 Jan 2025 to 31 Mar 2025')",
  "monthlyTurnovers": [sum_of_credits_for_month1, sum_of_credits_for_month2, sum_of_credits_for_month3],
  "avgMonthlyTurnover": "average of the three monthly turnovers",
  "transactionCount": "total number of transactions in the statement period",
  "accountType": "one of: 'cheque', 'savings', 'business', 'unknown'",
  "confidence": "a number between 0.0 and 1.0 indicating how confident you are in the extraction"
}

Rules:
1. For accountNumber, remove any spaces, dashes, or special characters
2. If you cannot clearly read a field, set it to empty string
3. For monthlyTurnovers, use the credit/deposit amounts for each month
4. If you cannot determine the account type, use 'unknown'
5. Set confidence based on how clear and complete the data is:
   - 0.9-1.0: Perfectly clear, all fields visible
   - 0.7-0.9: Mostly clear, minor uncertainties
   - 0.5-0.7: Some fields unclear or partially obscured
   - Below 0.5: Significant issues, poor quality

Only return the JSON object, no other text. Do not wrap it in markdown code blocks like \`\`\`json.
`;
  }

  // Call Gemini Vision API using @google/genai SDK
  private static async callGeminiVision(
    prompt: string,
    base64Data: string,
    mimeType: string
  ): Promise<string> {
    const ai = getAI();
    
    // Using gemini-3.5-flash as the standard, robust model for multimodal/vision tasks
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        { text: prompt },
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Data
          }
        }
      ]
    });

    if (!response || !response.text) {
      throw new Error('No response text received from Gemini API');
    }

    return response.text;
  }

  // Parse Gemini response
  private static parseGeminiResponse(response: string): BankStatementData | null {
    try {
      // Try to find JSON in the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error('No JSON found in response:', response);
        return null;
      }

      const parsed = JSON.parse(jsonMatch[0]);

      // Ensure all required fields exist
      return {
        bankName: parsed.bankName || '',
        accountNumber: this.cleanAccountNumber(parsed.accountNumber || ''),
        accountHolderName: parsed.accountHolderName || '',
        statementPeriod: parsed.statementPeriod || '',
        monthlyTurnovers: Array.isArray(parsed.monthlyTurnovers) ? parsed.monthlyTurnovers.map(Number) : [],
        avgMonthlyTurnover: Number(parsed.avgMonthlyTurnover) || 0,
        transactionCount: Number(parsed.transactionCount) || 0,
        accountType: ['cheque', 'savings', 'business'].includes(parsed.accountType) 
          ? parsed.accountType 
          : 'unknown',
        confidence: Math.min(Math.max(Number(parsed.confidence) || 0, 0), 1)
      };
    } catch (error) {
      console.error('Failed to parse Gemini response:', error);
      return null;
    }
  }

  // Clean account number (remove spaces, dashes)
  private static cleanAccountNumber(accountNumber: string): string {
    return accountNumber.replace(/[^0-9]/g, '');
  }

  // Validate extracted data
  private static validateExtractedData(data: BankStatementData): { valid: boolean; error?: string } {
    if (!data.accountHolderName || data.accountHolderName.length < 2) {
      return { valid: false, error: 'Could not extract account holder name' };
    }

    if (!data.accountNumber || data.accountNumber.length < 4) {
      return { valid: false, error: 'Could not extract valid account number' };
    }

    if (!data.bankName) {
      return { valid: false, error: 'Could not identify bank name' };
    }

    if (data.confidence < 0.3) {
      return { valid: false, error: 'Document quality too low for reliable extraction' };
    }

    return { valid: true };
  }

  // Match account holder name against business owner name
  private static matchName(
    accountHolderName: string,
    businessOwnerName: string
  ): { match: boolean; score: number } {
    if (!accountHolderName || !businessOwnerName) {
      return { match: false, score: 0 };
    }

    const cleanAccountName = this.normalizeName(accountHolderName);
    const cleanOwnerName = this.normalizeName(businessOwnerName);

    // Exact match
    if (cleanAccountName === cleanOwnerName) {
      return { match: true, score: 1.0 };
    }

    // Check if one contains the other
    if (cleanAccountName.includes(cleanOwnerName) || cleanOwnerName.includes(cleanAccountName)) {
      return { match: true, score: 0.9 };
    }

    // Check word-by-word match
    const accountWords = cleanAccountName.split(' ');
    const ownerWords = cleanOwnerName.split(' ');
    
    const matchingWords = ownerWords.filter(word => 
      accountWords.some(aw => aw.includes(word) || word.includes(aw))
    );

    const score = matchingWords.length / Math.max(ownerWords.length, 1);

    return {
      match: score >= 0.5,
      score: Math.round(score * 100) / 100
    };
  }

  // Normalize name for comparison
  private static normalizeName(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^a-z\s]/g, '');
  }

  // Validate file size and type
  private static isValidFile(buffer: Buffer, mimeType: string): boolean {
    if (buffer.length > this.MAX_FILE_SIZE) {
      return false;
    }
    return this.SUPPORTED_TYPES.includes(mimeType);
  }
}

export function getBankStatementParser(): typeof BankStatementParser {
  return BankStatementParser;
}
