import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import {
    Calendar,
    Home,
    Users,
    Package,
    BarChart3,
    MessageSquare,
    LogOut,
    Menu,
    X,
} from 'lucide-react';

interface DashboardLayoutProps {
    children: React.ReactNode;
}

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/bookings', label: 'Bookings', icon: Calendar },
    { path: '/housekeeping', label: 'Housekeeping', icon: Users },
    { path: '/inventory', label: 'Inventory', icon: Package },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/ai-chat', label: 'AI Chat', icon: MessageSquare },
];

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = React.useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-background">
            {/* Mobile sidebar toggle */}
            <div className="fixed top-0 left-0 right-0 z-40 flex h-16 items-center justify-between border-b bg-card px-4 lg:hidden">
                <span className="text-lg font-semibold">HotelOps</span>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                >
                    {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                </Button>
            </div>

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-30 w-64 transform border-r bg-card transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                <div className="flex h-16 items-center border-b px-6">
                    <span className="text-xl font-bold text-primary">HotelOps</span>
                </div>

                <nav className="flex flex-col gap-1 p-4">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive
                                        ? 'bg-primary text-primary-foreground'
                                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                    }`}
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Icon className="h-5 w-5" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="absolute bottom-0 left-0 right-0 border-t p-4">
                    <div className="mb-4 rounded-md bg-muted p-3">
                        <p className="text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-muted-foreground">{user?.role}</p>
                        <p className="text-xs text-muted-foreground">{user?.hotelName}</p>
                    </div>
                    <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={handleLogout}
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                    </Button>
                </div>
            </aside>

            {/* Main content */}
            <main className="lg:pl-64">
                <div className="min-h-screen pt-16 lg:pt-0">
                    <div className="p-6">{children}</div>
                </div>
            </main>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-20 bg-black/50 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
}
