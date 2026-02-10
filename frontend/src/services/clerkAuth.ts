type TokenGetter = (options?: { template?: string }) => Promise<string | null>;

let tokenGetter: TokenGetter | null = null;
let currentUserProfile: any = null;

export function setClerkTokenGetter(getter: TokenGetter | null) {
  tokenGetter = getter;
}

export async function getClerkToken(): Promise<string | null> {
  if (!tokenGetter) return null;
  return tokenGetter();
}

export function setCurrentUserProfile(profile: any) {
  currentUserProfile = profile;
}

export function getCurrentUserProfile<T = any>(): T | null {
  return currentUserProfile as T | null;
}
