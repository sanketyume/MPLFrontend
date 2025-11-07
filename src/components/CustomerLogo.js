import React from 'react';
import { brandingConfig, isCustomerBrandingEnabled } from '../config/brandingConfig';

const CustomerLogo = ({ size = 'medium', className = '' }) => {
  if (!isCustomerBrandingEnabled()) {
    return null;
  }

  const sizes = {
    small: { height: '32px', maxWidth: '120px' },
    medium: { height: '48px', maxWidth: '180px' },
    large: { height: '64px', maxWidth: '240px' }
  };

  const logoStyle = {
    ...sizes[size],
    objectFit: 'contain'
  };

  return (
    <div className={`customer-logo ${className}`} style={{ display: 'flex', alignItems: 'center' }}>
      <img
        src={brandingConfig.customer.logo}
        alt={brandingConfig.customer.logoAlt}
        style={logoStyle}
        onError={(e) => {
          // Fallback to text if image fails to load
          e.target.style.display = 'none';
          e.target.parentElement.innerHTML = `<span style="font-weight: 600; color: #1e293b;">${brandingConfig.customer.name}</span>`;
        }}
      />
    </div>
  );
};

export default CustomerLogo;
