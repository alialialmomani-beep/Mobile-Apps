interface Navigator {
  xr?: {
    isSessionSupported: (mode: string) => Promise<boolean>
    requestSession: (
      mode: string,
      options?: { requiredFeatures?: string[] },
    ) => Promise<unknown>
  }
}
