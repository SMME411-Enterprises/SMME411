export const MOBILE_TEST_MATRIX = {
  // Test on these devices
  devices: [
    { name: 'iPhone SE', width: 375, height: 667 },
    { name: 'iPhone 12', width: 390, height: 844 },
    { name: 'Samsung Galaxy S21', width: 360, height: 800 },
    { name: 'Samsung A series', width: 360, height: 780 },
    { name: 'Huawei P30', width: 360, height: 780 },
  ],
  
  // Test these flows
  flows: [
    'Registration',
    'Verification',
    'Trust Score Viewing',
    'Funding Application',
    'Certificate Issuance',
    'Business Passport',
    'Marketplace Browsing',
    'Academy Course',
    'Community Interaction',
    'Award Nomination',
  ],
  
  // Test these interactions
  interactions: [
    'Tapping (44px minimum)',
    'Swiping',
    'Scrolling',
    'Form filling',
    'File upload',
    'Camera access',
    'QR scanning',
  ],
};
