import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import { FileText, Package, BarChart3, LayoutDashboard } from 'lucide-react';
import { Button } from '../components/ui/button';

function Reports() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const reports = [
    {
      id: 'coil-packing-detailed',
      title: 'Coil Packing Report (Detailed)',
      description: 'Comprehensive step-wise report with all images, scans, weights, and validation results',
      icon: Package,
      path: '/reports/coil-packing',
      color: '#10B981',
      badge: 'Internal Use'
    },
    {
      id: 'coil-packing-customer',
      title: 'Coil Packing Report (Customer)',
      description: 'Professional report for customers with key packing information and quality validations',
      icon: FileText,
      path: '/reports/customer-packing',
      color: '#3B82F6',
      badge: 'For Customers'
    },
    {
      id: 'work-order-summary',
      title: 'Work Order Summary',
      description: 'Overview of work orders with status and completion metrics',
      icon: BarChart3,
      path: '/reports/work-order-summary',
      color: '#F59E0B',
      comingSoon: true
    }
  ];

  return (
    <div className="page-container">
      <div className="main-content">
        <div className="content-header">
          <h1>Reports</h1>
          <p style={{ color: '#64748B', marginTop: '0.5rem' }}>Generate and view packing reports</p>
        </div>
        <div className="content-body" style={{ padding: '2rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {reports.map((report) => {
              const Icon = report.icon;
              return (
                <div
                  key={report.id}
                  style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    cursor: report.comingSoon ? 'not-allowed' : 'pointer',
                    opacity: report.comingSoon ? 0.6 : 1,
                    transition: 'all 0.2s',
                    position: 'relative',
                    border: '2px solid transparent'
                  }}
                  onClick={() => !report.comingSoon && navigate(report.path)}
                  onMouseEnter={(e) => !report.comingSoon && (e.currentTarget.style.borderColor = report.color)}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
                >
                  {report.badge && (
                    <div style={{
                      position: 'absolute',
                      top: '1rem',
                      right: '1rem',
                      background: report.badge === 'For Customers' ? '#DBEAFE' : '#FEF3C7',
                      color: report.badge === 'For Customers' ? '#1E40AF' : '#92400E',
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      fontWeight: 600
                    }}>
                      {report.badge}
                    </div>
                  )}
                  {report.comingSoon && (
                    <div style={{
                      position: 'absolute',
                      top: '1rem',
                      right: '1rem',
                      background: '#FEF3C7',
                      color: '#92400E',
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      fontWeight: 600
                    }}>
                      Coming Soon
                    </div>
                  )}
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '8px',
                    background: `${report.color}20`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1rem'
                  }}>
                    <Icon size={24} color={report.color} />
                  </div>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                    {report.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#64748B', marginBottom: '1rem', minHeight: '60px' }}>
                    {report.description}
                  </p>
                  {!report.comingSoon && (
                    <Button variant="outline" style={{ width: '100%' }}>
                      Generate Report
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;
