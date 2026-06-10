"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  Pill,
  Receipt,
  Settings,
  Store,
  Warehouse,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { authService, clearAuth } from "@/services";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/stock", label: "Stock", icon: Warehouse },
  { href: "/stock-history", label: "Stock History", icon: History },
  { href: "/billing", label: "Billing History", icon: Receipt },
  { href: "/requests", label: "Customer Requests", icon: ClipboardList },
  { href: "/analytics", label: "Demand Analytics", icon: BarChart3 },
  { href: "/medicines", label: "Medicines", icon: Pill },
  { href: "/profile", label: "Pharmacy Profile", icon: Store },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebar, clearAuth: clearStore, user } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // proceed with client-side logout even if API fails
    }
    clearAuth();
    clearStore();
    router.push("/login");
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r bg-white transition-all duration-300",
        sidebarCollapsed ? "w-[72px]" : "w-64"
      )}
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        {!sidebarCollapsed && (
          <Link href="/dashboard" className="text-lg font-bold text-primary">
            MedFind
          </Link>
        )}
        <button
          onClick={toggleSidebar}
          className="rounded-md p-1.5 hover:bg-muted"
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={sidebarCollapsed ? label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-3">
        {!sidebarCollapsed && user && (
          <div className="mb-3 truncate px-3 text-xs text-muted-foreground">
            {user.name}
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive hover:bg-red-50"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!sidebarCollapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
