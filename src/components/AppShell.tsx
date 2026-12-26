"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  Camera,
  CreditCard,
  FolderHeart,
  HardDrive,
  Heart,
  Home,
  Images,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Palette,
  ScanFace,
  Settings,
  Sparkles,
  Sun,
  Upload,
  User,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { BrandLogo } from "./BrandLogo";

export type NavMode = "customer" | "photographer" | "admin";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CUSTOMER_NAV: NavItem[] = [
  { label: "Face Scan", href: "/selfie-search", icon: ScanFace },
  { label: "Home", href: "/home", icon: Home },
  { label: "My Photos", href: "/my-photos", icon: Images },
  { label: "Groups", href: "/groups", icon: Users },
  { label: "Favorites", href: "/favorites", icon: Heart },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Profile", href: "/profile", icon: User },
];

const CUSTOMER_MOBILE_TABS: NavItem[] = [
  { label: "Face Scan", href: "/selfie-search", icon: ScanFace },
  { label: "Home", href: "/home", icon: Home },
  { label: "Photos", href: "/my-photos", icon: Images },
  { label: "Groups", href: "/groups", icon: Users },
  { label: "Profile", href: "/profile", icon: User },
];

const PHOTOGRAPHER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/studio/dashboard", icon: LayoutDashboard },
  { label: "Events", href: "/studio/events", icon: Calendar },
  { label: "Albums", href: "/studio/albums", icon: BookOpen },
  { label: "Upload", href: "/studio/upload", icon: Upload },
  { label: "Clients", href: "/studio/clients", icon: UserCheck },
  { label: "Galleries", href: "/studio/galleries", icon: FolderHeart },
  { label: "Branding", href: "/studio/branding", icon: Palette },
  { label: "Analytics", href: "/studio/analytics", icon: BarChart3 },
  { label: "Settings", href: "/studio/settings", icon: Settings },
];

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Users", href: "/admin/users", icon: Users },
  { label: "Photographers", href: "/admin/photographers", icon: Camera },
  { label: "Events", href: "/admin/events", icon: Calendar },
  { label: "Albums", href: "/admin/albums", icon: BookOpen },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: Sparkles },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Storage", href: "/admin/storage", icon: HardDrive },
  { label: "Reports", href: "/admin/reports", icon: Activity },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AppShell({
  mode,
  title,
  subtitle,
  actions,
  children,
}: {
  mode: NavMode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { themePreference, setThemePreference, toggleTheme } = useTheme();
  const [navOpen, setNavOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userName, setUserName] = useState<string>("");
  const [userRole, setUserRole] = useState<string>("");
  const [unauthenticated, setUnauthenticated] = useState(false);

  const navItems = mode === "admin" ? ADMIN_NAV : mode === "photographer" ? PHOTOGRAPHER_NAV : CUSTOMER_NAV;

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => {
        if (r.status === 401) {
          setUnauthenticated(true);
          return null;
        }
        setUnauthenticated(false);
        return r.ok ? r.json() : null;
      })
      .then((d) => {
        if (d?.user) {
          setUserName(d.user.full_name || d.user.email || "User");
          setUserRole(d.user.role || "");
        }
      })
      .catch(() => {});

    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.unreadCount === "number") setUnreadCount(d.unreadCount);
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push(mode === "admin" ? "/ops-admin" : "/login");
  };

  const badgeLabel =
    mode === "admin" ? "Super Admin" : mode === "photographer" ? "Studio Pro" : "Guest Space";

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Compact Top Bar (aligned with max-w-6xl content container) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setNavOpen(!navOpen)}
              aria-label="Toggle Menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href={mode === "customer" ? "/home" : "/"} className="flex items-center">
              <BrandLogo variant="horizontal" size="sm" subtitle={badgeLabel} />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label={`Theme mode: ${themePreference} (click to switch)`}
              title={`Theme: ${themePreference} (click to switch System / Light / Dark)`}
            >
              {themePreference === "system" ? (
                <Monitor className="h-4 w-4" />
              ) : themePreference === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
              <span className="hidden capitalize sm:inline">{themePreference}</span>
            </button>
            {mode === "customer" && (
              <Link
                href="/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600" />
                )}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Drawer Backdrop */}
      {navOpen && (
        <div
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        />
      )}

      <div className="flex">
        {/* Slide-over Side Navigation Drawer (hidden by default on all screen sizes) */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-200 dark:border-zinc-800 dark:bg-zinc-900 ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-zinc-800">
            <Link href={mode === "customer" ? "/home" : "/"} onClick={() => setNavOpen(false)} className="flex items-center">
              <BrandLogo variant="horizontal" size="md" subtitle={badgeLabel} />
            </Link>
            <button
              onClick={() => setNavOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              aria-label="Close Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setNavOpen(false)}
                  className={`flex h-10 items-center justify-between rounded-xl px-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-slate-900 text-white shadow-sm dark:bg-blue-600 dark:text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="ml-2 shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Theme Selector + Role Switcher & User Card */}
          <div className="border-t border-slate-100 p-3 dark:border-zinc-800">
            <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-800">
              {(["system", "light", "dark"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setThemePreference(opt)}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                    themePreference === opt
                      ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {userRole === "photographer" && mode !== "photographer" && (
              <Link
                href="/studio/dashboard"
                className="mb-2 flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Switch to Photographer Studio
              </Link>
            )}
            {userRole === "admin" && mode !== "admin" && (
              <Link
                href="/admin/dashboard"
                className="mb-2 flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Open Super Admin
              </Link>
            )}
            {mode !== "customer" && (
              <Link
                href="/home"
                className="mb-2 flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Customer App
              </Link>
            )}

            {unauthenticated ? (
              <Link
                href={mode === "admin" ? "/ops-admin" : "/login"}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In
              </Link>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-zinc-800/70">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{userName || "Signed In"}</p>
                  <p className="truncate text-[11px] capitalize text-slate-500 dark:text-zinc-400">
                    {userRole || mode}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-zinc-700"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 pb-24 sm:px-8 lg:py-8 lg:pb-12">
          {unauthenticated && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <span>
                {mode === "admin"
                  ? "Administrator session required. Please sign in through the private portal."
                  : "You are not signed in. Sign in to load your personal photos, face scans, and groups."}
              </span>
              <Link
                href={mode === "admin" ? "/ops-admin" : "/login"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white dark:bg-blue-600"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In Now
              </Link>
            </div>
          )}

          {(title || actions) && (
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                {title && <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>}
                {subtitle && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar for Customer App */}
      {mode === "customer" && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 py-1.5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 lg:hidden">
          {CUSTOMER_MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
                  active ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-zinc-400"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
