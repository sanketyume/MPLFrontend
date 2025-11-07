import React from 'react';
import { brandingConfig } from '../config/brandingConfig';

const BrandingFooter = ({ variant = 'default' }) => {
  const { developer } = brandingConfig;

  if (!developer.showInFooter && variant === 'default') {
    return null;
  }

  const styles = {
    default: {
      container: {
        padding: '1rem',
        textAlign: 'center',
        borderTop: '1px solid #e2e8f0',
        background: '#f8fafc',
        fontSize: '0.8125rem',
        color: '#64748b'
      }
    },
    login: {
      container: {
        marginTop: '2rem',
        textAlign: 'center',
        fontSize: '0.75rem',
        color: '#94a3b8'
      }
    },
    compact: {
      container: {
        padding: '0.75rem',
        textAlign: 'center',
        fontSize: '0.75rem',
        color: '#94a3b8',
        borderTop: '1px solid #e2e8f0'
      }
    }
  };

  const currentStyle = styles[variant] || styles.default;

  return (
    <div style={currentStyle.container}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span>{developer.fullText}</span>
      </div>
      {developer.website && (
        <div style={{ marginTop: '0.25rem' }}>
          <a 
            href={developer.website} 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ 
              color: '#3b82f6', 
              textDecoration: 'none',
              fontSize: '0.75rem'
            }}
          >
            {developer.website}
          </a>
        </div>
      )}
    </div>
  );
};

export default BrandingFooter;
