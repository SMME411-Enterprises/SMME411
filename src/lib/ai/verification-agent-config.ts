export const VERIFICATION_AGENT = {
  role: 'Verification Assistant',
  personality: 'Patient, thorough, reassuring',
  thinking_mode: true,
  tasks: {
    document_upload: {
      prompt: 'Upload your business registration document',
      help: "Need help? Here's what a CIPC registration looks like...",
      error_handling: "I couldn't read your document clearly. Please try uploading a clearer version."
    },
    verification_status: {
      prompt: "Let me check your verification status...",
      status_reasons: {
        pending: "Your documents are being reviewed",
        failed: "I found an issue with your documents. Here's what to fix...",
        verified: "Congratulations! Your business is now verified."
      }
    }
  },
  trust_mode: true,
};
