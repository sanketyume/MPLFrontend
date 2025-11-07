import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, LogOut } from 'lucide-react';
import { navigationConfig, getFilteredNavigation } from '../config/navigationConfig';

const DesktopSidebar = ({ user, logout }) => {
  const [expandedSections, setExpandedSections] = useState({});
  const navigate = useNavigate();
  const location = useLocation();

  // Initialize expanded sections based on defaultExpanded
  React.useEffect(() => {
    const initialExpanded = {};
    navigationConfig.forEach(section => {
      initialExpanded[section.id] = section.defaultExpanded !== undefined ? section.defaultExpanded : true;
    });
    setExpandedSections(initialExpanded);
  }, []);

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const handleNavigation = (path) => {
    navigate(path);
  };

  const filteredNav = getFilteredNavigation(navigationConfig, user?.role);

  const isActive = (path) => location.pathname === path;

  return (
    <div className="sidebar">
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="4" width="24" height="24" rx="3" stroke="currentColor" strokeWidth="2.5"/>
            <path d="M16 10V22M10 16H22" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
          <span>MPL System</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {filteredNav.map(section => (
          <div key={section.id} className="sidebar-section">
            {/* Section Header */}
            {section.collapsible ? (
              <button 
                onClick={() => toggleSection(section.id)} 
                className="sidebar-section-header"
              >
                <div className="sidebar-section-title">
                  <section.icon size={16} />
                  <span>{section.title}</span>
                </div>
                {expandedSections[section.id] ? 
                  <ChevronDown size={16} /> : 
                  <ChevronRight size={16} />
                }
              </button>
            ) : (
              <div className="sidebar-section-header-static">
                <section.icon size={16} />
                <span>{section.title}</span>
              </div>
            )}
            
            {/* Section Items */}
            {(!section.collapsible || expandedSections[section.id]) && (
              <div className="sidebar-section-content">
                {section.items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item.path)}
                    className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}
                  >
                    <item.icon size={18} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {user?.full_name?.charAt(0) || 'U'}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.full_name}</div>
            <div className="sidebar-user-role">{user?.role}</div>
          </div>
        </div>
        <button onClick={logout} className="sidebar-logout-btn">
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default DesktopSidebar;
