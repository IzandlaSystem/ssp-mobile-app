type LogoutDependencies = {
  signOut: () => Promise<unknown>;
  clearDeviceSession: () => Promise<void>;
  clearUserRole: () => Promise<void>;
  clearOnboardingComplete: () => Promise<void>;
  navigateToAuth: () => void;
};

export async function logoutLocalSession(deps: LogoutDependencies) {
  await Promise.allSettled([
    deps.signOut(),
    deps.clearDeviceSession(),
    deps.clearUserRole(),
    deps.clearOnboardingComplete(),
  ]);
  deps.navigateToAuth();
}