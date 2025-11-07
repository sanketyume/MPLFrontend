// Branding Configuration
// Update this file to customize the application branding

export const brandingConfig = {
  // Customer Branding
  customer: {
    name: 'JSW Steel Limited', // Change to actual customer name
    logo: '/customer-logo.png', // Path to customer logo in /public folder
    logoAlt: 'Customer Logo',
    primaryColor: '#2563eb', // Customer brand color
    enabled: true // Set to false to hide customer branding
  },

  // Application Branding
  application: {
    name: 'Manual Packing Line',
    shortName: 'MPL',
    tagline: 'Material Tracking System',
    icon: '/icon-192x192.svg'
  },

  // Developer/Platform Branding
  developer: {
    companyName: 'Yume Technologies',
    platform: 'IndustriFusion™ Platform',
    website: 'https://yumetech.in', // Update with actual website
    fullText: 'Developed by Yume Technologies based on IndustriFusion™ Platform',
    showInFooter: true,
    showInLogin: true,
    showInHeader: false
  },

  // Theme Colors
  theme: {
    primary: '#2563eb',
    secondary: '#64748b',
    accent: '#8b5cf6',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444'
  }
};

// Helper function to get customer logo
export const getCustomerLogo = () => {
  return brandingConfig.customer.enabled ? brandingConfig.customer.logo : null;
};

// Helper function to get developer branding text
export const getDeveloperBranding = () => {
  return brandingConfig.developer.fullText;
};

// Helper function to check if customer branding is enabled
export const isCustomerBrandingEnabled = () => {
  return brandingConfig.customer.enabled;
};
