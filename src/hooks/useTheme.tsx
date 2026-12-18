import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ColorMode = 'light' | 'dark';
export type RoleThemeKey = 'customer' | 'owner' | 'staff' | 'admin';
export type BrandPaletteKey =
  | 'liquid-mocha'
  | 'platinum-espresso'
  | 'lavender-velvet'
  | 'champagne-mocha';

export interface BrandPaletteOption {
  id: BrandPaletteKey;
  label: string;
  accent: string;
  hover: string;
  soft: string;
  secondary: string;
  swatch: [string, string];
}

export const BRAND_PALETTES: BrandPaletteOption[] = [
  {
    id: 'liquid-mocha',
    label: 'Liquid Crystal Mocha (Default)',
    accent: '#6F4E37',
    hover: '#583D2A',
    soft: '#E6E0F0',
    secondary: '#E5E4E2',
    swatch: ['#6F4E37', '#E6E0F0'],
  },
  {
    id: 'platinum-espresso',
    label: 'Deep Espresso & Platinum',
    accent: '#523826',
    hover: '#3E2A1C',
    soft: '#E5E4E2',
    secondary: '#D6CEE6',
    swatch: ['#523826', '#E5E4E2'],
  },
  {
    id: 'lavender-velvet',
    label: 'Warm Mocha & Dusk Lavender',
    accent: '#7D5A42',
    hover: '#644733',
    soft: '#DDD5EC',
    secondary: '#E5E4E2',
    swatch: ['#7D5A42', '#DDD5EC'],
  },
  {
    id: 'champagne-mocha',
    label: 'Roasted Cocoa & Silver',
    accent: '#61422D',
    hover: '#4A3121',
    soft: '#ECE8F3',
    secondary: '#DCDAD6',
    swatch: ['#61422D', '#DCDAD6'],
  },
];

interface ThemeContextValue {
  mode: ColorMode;
  roleTheme: RoleThemeKey;
  brandPalette: BrandPaletteKey;
  brandName: string;
  brandTagline: string;
  publicLandingEnabled: boolean;
  setMode: (mode: ColorMode) => void;
  toggleMode: () => void;
  setRoleTheme: (theme: RoleThemeKey) => void;
  setBrandPalette: (palette: BrandPaletteKey) => void;
  setBrandName: (name: string) => void;
  setBrandTagline: (tagline: string) => void;
  setPublicLandingEnabled: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_MODE = 'restora_crystal_mode';
const STORAGE_PALETTE = 'restora_crystal_palette';
const STORAGE_BRAND = 'restora_brand_settings';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function resolveInitialColorMode(): ColorMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_MODE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed === 'dark' || parsed === 'light') {
        return parsed;
      }
    }
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // ignore storage/media errors in restricted contexts
  }
  return 'light';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ColorMode>(resolveInitialColorMode);
  const [roleTheme, setRoleTheme] = useState<RoleThemeKey>('customer');
  const [brandPalette, setBrandPaletteState] = useState<BrandPaletteKey>(() =>
    readStored<BrandPaletteKey>(STORAGE_PALETTE, 'liquid-mocha')
  );
  const [brandSettings, setBrandSettings] = useState<{
    brandName: string;
    brandTagline: string;
    publicLandingEnabled: boolean;
  }>(() =>
    readStored(STORAGE_BRAND, {
      brandName: 'RESTORA',
      brandTagline: 'Where Dining Meets Digital.',
      publicLandingEnabled: true,
    })
  );

  // Follow OS dark-mode changes automatically when the user has not saved an explicit override
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = (e: MediaQueryListEvent) => {
      try {
        if (!window.localStorage.getItem(STORAGE_MODE)) {
          setModeState(e.matches ? 'dark' : 'light');
        }
      } catch {
        // ignore storage errors
      }
    };
    mq.addEventListener('change', handleOsChange);
    return () => mq.removeEventListener('change', handleOsChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.style.colorScheme = mode;
    root.setAttribute('data-role-theme', roleTheme);

    const paletteObj =
      BRAND_PALETTES.find((p) => p.id === brandPalette) ?? BRAND_PALETTES[0];
    root.style.setProperty('--brand-accent', paletteObj.accent);
    root.style.setProperty('--brand-accent-hover', paletteObj.hover);
    root.style.setProperty('--brand-accent-soft', paletteObj.soft);
    root.style.setProperty('--brand-secondary', paletteObj.secondary);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', mode === 'dark' ? '#16110F' : paletteObj.accent);
    }
  }, [brandPalette, mode, roleTheme]);

  const setMode = useCallback((next: ColorMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_MODE, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: ColorMode = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(STORAGE_MODE, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setBrandPalette = useCallback((palette: BrandPaletteKey) => {
    setBrandPaletteState(palette);
    try {
      window.localStorage.setItem(STORAGE_PALETTE, JSON.stringify(palette));
    } catch {
      // ignore
    }
  }, []);

  const updateBrandSettings = useCallback(
    (patch: Partial<typeof brandSettings>) => {
      setBrandSettings((prev) => {
        const next = { ...prev, ...patch };
        try {
          window.localStorage.setItem(STORAGE_BRAND, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  return (
    <ThemeContext.Provider
      value={{
        mode,
        roleTheme,
        brandPalette,
        brandName: brandSettings.brandName,
        brandTagline: brandSettings.brandTagline,
        publicLandingEnabled: brandSettings.publicLandingEnabled,
        setMode,
        toggleMode,
        setRoleTheme,
        setBrandPalette,
        setBrandName: (brandName) => updateBrandSettings({ brandName }),
        setBrandTagline: (brandTagline) => updateBrandSettings({ brandTagline }),
        setPublicLandingEnabled: (publicLandingEnabled) =>
          updateBrandSettings({ publicLandingEnabled }),
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
