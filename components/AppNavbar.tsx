"use client";

import {
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenuToggle,
  NavbarMenu,
  NavbarMenuItem,
} from "@nextui-org/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/expenses", label: "Expenses", icon: "💳" },
  { href: "/budgets", label: "Budgets", icon: "🎯" },
];

export function AppNavbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Navbar
      isBordered
      isMenuOpen={menuOpen}
      onMenuOpenChange={setMenuOpen}
      className="bg-content1/80 backdrop-blur-md"
      maxWidth="xl"
    >
      <NavbarContent>
        <NavbarMenuToggle className="sm:hidden" />
        <NavbarBrand>
          <span className="text-2xl mr-2">💰</span>
          <span className="font-bold text-lg bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            ExpenseTracker
          </span>
        </NavbarBrand>
      </NavbarContent>

      <NavbarContent className="hidden sm:flex gap-1" justify="center">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <NavbarItem key={link.href}>
              <Link
                href={link.href}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  isActive
                    ? "bg-violet-600/20 text-violet-400 border border-violet-500/30"
                    : "text-default-500 hover:text-default-300 hover:bg-white/5"
                }`}
              >
                <span>{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            </NavbarItem>
          );
        })}
      </NavbarContent>

      <NavbarContent justify="end">
        <NavbarItem>
          <span className="text-default-400 text-xs font-medium hidden sm:block">
            {new Date().toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </span>
        </NavbarItem>
      </NavbarContent>

      <NavbarMenu className="bg-content1/95 backdrop-blur-md pt-4 gap-2">
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <NavbarMenuItem key={link.href}>
              <Link
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all ${
                  isActive
                    ? "bg-violet-600/20 text-violet-400"
                    : "text-default-400 hover:text-default-200 hover:bg-white/5"
                }`}
              >
                <span className="text-xl">{link.icon}</span>
                <span>{link.label}</span>
              </Link>
            </NavbarMenuItem>
          );
        })}
      </NavbarMenu>
    </Navbar>
  );
}
