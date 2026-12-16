"use client";

import { useState } from "react";
import { categories } from "../lib/categories";

function categoryHref(id) {
  return `/category.html?c=${encodeURIComponent(id)}`;
}

export default function SiteMenu() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Line 1 and 2: site name and tagline, scroll away with the page */}
      <div className="border-b border-gray-100 bg-white px-4 py-4 text-center">
        <a href="/" className="text-3xl font-bold text-blue-700">
          निशांत कोचिंग सेंटर
        </a>
        <p className="mt-1 text-sm text-gray-600">
          हम सॉफ्टवेयर और वेबसाइट भी बनाते हैं
        </p>
      </div>

      {/* Line 3: menu, stays at the top while scrolling */}
      <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white">
        {/* Desktop menu */}
        <div className="mx-auto hidden max-w-6xl items-center justify-center gap-1 px-4 py-1 md:flex">
          <a
            href="/"
            className="rounded px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
          >
            होम
          </a>
          {categories.map((c) => (
            <div key={c.id} className="group relative">
              <a
                href={categoryHref(c.id)}
                className="block rounded px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
              >
                {c.label}
                {c.children ? " ▾" : ""}
              </a>
              {c.children && (
                <div className="absolute left-0 top-full hidden min-w-44 rounded border border-gray-200 bg-white py-1 shadow-lg group-hover:block">
                  {c.children.map((child) => (
                    <a
                      key={child.id}
                      href={categoryHref(child.id)}
                      className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100"
                    >
                      {child.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Mobile menu button */}
        <div className="flex justify-center px-4 py-2 md:hidden">
          <button
            className="rounded border border-gray-300 px-4 py-1 text-sm font-semibold"
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>

        {/* Mobile menu list */}
        {open && (
          <div className="border-t border-gray-200 bg-white px-4 py-2 text-center md:hidden">
            <a
              href="/"
              className="block py-2 text-sm font-semibold text-gray-800"
            >
              होम
            </a>
            {categories.map((c) => (
              <div key={c.id}>
                <a
                  href={categoryHref(c.id)}
                  className="block py-2 text-sm font-semibold text-gray-800"
                >
                  {c.label}
                </a>
                {c.children &&
                  c.children.map((child) => (
                    <a
                      key={child.id}
                      href={categoryHref(child.id)}
                      className="block py-1 text-sm text-gray-600"
                    >
                      {child.label}
                    </a>
                  ))}
              </div>
            ))}
          </div>
        )}
      </nav>
    </>
  );
}
