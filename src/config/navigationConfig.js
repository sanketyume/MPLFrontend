import { LayoutDashboard, Package, BarChart3, FileText, Shield, User, Clock, Layers, ClipboardList, Gauge } from 'lucide-react';

export const navigationConfig = [
  {
    id: 'main',
    title: 'Main Menu',
    icon: LayoutDashboard,
    collapsible: true,
    defaultExpanded: true,
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        path: '/',
        icon: LayoutDashboard,
        roles: null // Available to all roles
      },
      {
        id: 'work-orders',
        label: 'Work Orders',
        path: '/work-orders',
        icon: Package,
        roles: ['PLANNER', 'ADMIN', 'SUPERVISOR']
      },
      {
        id: 'start-packing',
        label: 'Start Packing',
        path: '/direct-start-packing',
        icon: ClipboardList,
        roles: ['OPERATOR', 'PLANNER', 'ADMIN', 'SUPERVISOR']
      },
      {
        id: 'manager-dashboard',
        label: 'Manager Dashboard',
        path: '/manager-dashboard',
        icon: Gauge,
        roles: ['ADMIN', 'SUPERVISOR']
      }
    ]
  },
  {
    id: 'reports',
    title: 'Reports',
    icon: FileText,
    collapsible: true,
    defaultExpanded: false,
    items: [
      {
        id: 'all-reports',
        label: 'All Reports',
        path: '/reports',
        icon: FileText,
        roles: null
      },
      {
        id: 'coil-packing',
        label: 'Coil Packing Report',
        path: '/reports/coil-packing',
        icon: BarChart3,
        roles: null
      },
      {
        id: 'customer-packing',
        label: 'Customer Report',
        path: '/reports/customer-packing',
        icon: FileText,
        roles: null
      }
    ]
  },
  {
    id: 'admin',
    title: 'Administration',
    icon: Shield,
    collapsible: true,
    defaultExpanded: false,
    roles: ['ADMIN'],
    items: [
      {
        id: 'user-admin',
        label: 'User Administration',
        path: '/user-administration',
        icon: Shield,
        roles: ['ADMIN']
      },
      {
        id: 'shift-settings',
        label: 'Shift Settings',
        path: '/shift-settings',
        icon: Clock,
        roles: ['ADMIN']
      },
      {
        id: 'packing-styles',
        label: 'Packing Styles',
        path: '/packing-styles',
        icon: Layers,
        roles: ['ADMIN']
      }
    ]
  },
  {
    id: 'user',
    title: 'User',
    icon: User,
    collapsible: true,
    defaultExpanded: false,
    items: [
      {
        id: 'profile',
        label: 'Profile',
        path: '/profile',
        icon: User,
        roles: null
      }
    ]
  }
];

// Helper function to check if user has access to a menu item
export const hasAccess = (item, userRole) => {
  if (!item.roles) return true; // Available to all
  return item.roles.includes(userRole);
};

// Helper function to filter navigation based on user role
export const getFilteredNavigation = (config, userRole) => {
  return config
    .filter(section => hasAccess(section, userRole))
    .map(section => ({
      ...section,
      items: section.items.filter(item => hasAccess(item, userRole))
    }))
    .filter(section => section.items.length > 0); // Remove empty sections
};
