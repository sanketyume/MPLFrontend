import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, ChevronRight, LogOut } from 'lucide-react';
import { navigationConfig, getFilteredNavigation } from '../config/navigationConfig';
import CustomerLogo from './CustomerLogo';

const UnifiedNav = ({ user, logout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  // Initialize expanded sections based on defaultExpanded
  React.useEffect(() => {
    const initialExpanded = {};
    navigationConfig.forEach(section => {
      initialExpanded[section.id] = section.defaultExpanded || false;
    });
    setExpandedSections(initialExpanded);
  }, []);

  const toggleMenu = () => setIsOpen(!isOpen);

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const handleNavigation = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const handleLogout = () => {
    logout();
    setIsOpen(false);
  };

  const filteredNav = getFilteredNavigation(navigationConfig, user?.role);

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Unified Header - Works for both Mobile and Desktop */}
      <div className="unified-nav-header">
        <button onClick={toggleMenu} className="unified-menu-toggle" aria-label="Toggle menu">
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <div className="unified-nav-brand">
          <div className="unified-nav-brand-icon">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="4" width="24" height="24" rx="3" stroke="currentColor" strokeWidth="2.5"/>
              <path d="M16 10V22M10 16H22" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </div>
          <span className="unified-nav-brand-text">Manual Packing Line</span>
        </div>
        {/* Customer Logo on the right */}
        <div className="unified-nav-customer-logo">
          <CustomerLogo size="small" />
        </div>
      </div>

      {/* Unified Menu Drawer - Works for both Mobile and Desktop */}
      {isOpen && (
        <div className="unified-nav-overlay" onClick={toggleMenu}>
          <div className="unified-nav-menu" onClick={(e) => e.stopPropagation()}>
            {/* User Info */}
            <div className="unified-nav-user">
              <div className="unified-nav-avatar">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div>
                <div className="unified-nav-user-name">{user?.full_name}</div>
                <div className="unified-nav-user-role">{user?.role}</div>
              </div>
            </div>

            {/* Navigation Sections */}
            <nav className="unified-nav-links">
              {filteredNav.map(section => (
                <div key={section.id} className="unified-nav-section">
                  {/* Section Header */}
                  {section.collapsible ? (
                    <button 
                      onClick={() => toggleSection(section.id)} 
                      className="unified-nav-section-header"
                    >
                      <div className="unified-nav-section-title">
                        <section.icon size={20} />
                        <span>{section.title}</span>
                      </div>
                      {expandedSections[section.id] ? 
                        <ChevronDown size={20} /> : 
                        <ChevronRight size={20} />
                      }
                    </button>
                  ) : (
                    <div className="unified-nav-section-header-static">
                      <section.icon size={20} />
                      <span>{section.title}</span>
                    </div>
                  )}
                  
                  {/* Section Items */}
                  {(!section.collapsible || expandedSections[section.id]) && (
                    <div className="unified-nav-section-content">
                      {section.items.map(item => (
                        <button
                          key={item.id}
                          onClick={() => handleNavigation(item.path)}
                          className={`unified-nav-link ${isActive(item.path) ? 'active' : ''}`}
                        >
                          <item.icon size={20} />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </nav>

            {/* Logout Button */}
            <button onClick={handleLogout} className="unified-nav-logout">
              <LogOut size={20} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default UnifiedNav;
