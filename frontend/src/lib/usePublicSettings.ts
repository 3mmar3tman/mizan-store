"use client";

import { useEffect, useState } from "react";

import {
  getPublicSettings,
  type PublicSettings,
} from "@/services/settings.service";

const CACHE_TTL_MS = 60 * 1000;

type CacheEntry = {
  settings: PublicSettings;
  cachedAt: number;
};

let cache: CacheEntry | null = null;
let activeRequest: Promise<PublicSettings | null> | null = null;

function readCache(): PublicSettings | null {
  if (!cache) return null;

  if (Date.now() - cache.cachedAt > CACHE_TTL_MS) {
    cache = null;
    return null;
  }

  return cache.settings;
}

function loadSettings(): Promise<PublicSettings | null> {
  const cached = readCache();

  if (cached) {
    return Promise.resolve(cached);
  }

  if (!activeRequest) {
    activeRequest = getPublicSettings()
      .then((settings) => {
        cache = {
          settings,
          cachedAt: Date.now(),
        };

        return settings;
      })
      .catch(() => null)
      .finally(() => {
        activeRequest = null;
      });
  }

  return activeRequest;
}

export function clearPublicSettingsCache() {
  cache = null;
  activeRequest = null;
}

export function usePublicSettings(): PublicSettings | null {
  const [settings, setSettings] = useState<PublicSettings | null>(
    readCache()
  );

  useEffect(() => {
    let active = true;

    loadSettings().then((value) => {
      if (active && value) {
        setSettings(value);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return settings;
}
