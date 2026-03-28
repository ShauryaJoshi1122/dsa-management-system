import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Package,
  UserCircle,
  FileText,
  IndianRupee,
  BarChart3,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Leads', href: '/leads', icon: UserCircle },
  { name: 'Applications', href: '/applications', icon: FileText },
  { name: 'Institutions', href: '/institutions', icon: Building2 },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Commissions', href: '/commissions', icon: IndianRupee },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { user } = useAuthStore();

  // Filter navigation based on permissions
  const filteredNavigation = navigation.filter((item) => {
    if (!user) return false;
    
    // Super admin can see everything
    if (user.role === 'super_admin') return true;
    
    // Check specific permissions
    switch (item.name) {
      case 'Users':
        return user.permissions.includes('users:view');
      case 'Institutions':
        return user.permissions.includes('institutions:view');
      case 'Products':
        return user.permissions.includes('products:view');
      case 'Leads':
        return user.permissions.includes('leads:view');
      case 'Applications':
        return user.permissions.includes('applications:view');
      case 'Commissions':
        return user.permissions.includes('commissions:view');
      case 'Reports':
        return user.permissions.includes('reports:view');
      default:
        return true;
    }
  });

  return (
    <div className="w-64 bg-card border-r flex flex-col">
      <div className="p-6 border-b">
        <h1 className="text-xl font-bold text-primary">DSA Management</h1>
        <p className="text-xs text-muted-foreground mt-1">Corporate Sourcing Channel</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-1">
        {filteredNavigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-muted-foreground truncate capitalize">
              {user?.role?.replace('_', ' ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
