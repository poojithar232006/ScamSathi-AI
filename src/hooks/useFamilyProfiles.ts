import { useCallback, useEffect, useState } from 'react';
import type { FamilyMember } from '../types/family';

const PROFILES_STORAGE_KEY = 'scamsathi_family_profiles_v1';
const PROFILES_SYNC_EVENT = 'scamsathi-family-profiles-updated';

function readProfiles(): { members: FamilyMember[]; storageMode: 'local' | 'session' } {
  try {
    const saved = window.localStorage.getItem(PROFILES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as FamilyMember[];
      if (Array.isArray(parsed)) {
        return { members: parsed, storageMode: 'local' };
      }
    }
    return { members: [], storageMode: 'local' };
  } catch {
    return { members: [], storageMode: 'session' };
  }
}

export function useFamilyProfiles() {
  const [members, setMembers] = useState<FamilyMember[]>(() => readProfiles().members);
  const [storageMode, setStorageMode] = useState<'local' | 'session'>(
    () => readProfiles().storageMode
  );

  useEffect(() => {
    const handleSync = () => {
      const next = readProfiles();
      setMembers(next.members);
      setStorageMode(next.storageMode);
    };
    window.addEventListener(PROFILES_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(PROFILES_SYNC_EVENT, handleSync);
  }, []);

  const updateMembers = useCallback(
    (updater: (prev: FamilyMember[]) => FamilyMember[]) => {
      setMembers((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(next));
          setStorageMode('local');
          window.dispatchEvent(new Event(PROFILES_SYNC_EVENT));
        } catch {
          setStorageMode('session');
        }
        return next;
      });
    },
    []
  );

  return { members, storageMode, updateMembers };
}
