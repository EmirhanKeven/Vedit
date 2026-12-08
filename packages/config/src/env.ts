const getEnvValue = (key: string): string | undefined => {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : undefined;
};

export const getEnvString = (key: string, fallback: string): string => {
  return getEnvValue(key) ?? fallback;
};

export const getOptionalEnvString = (key: string): string | undefined => {
  return getEnvValue(key);
};

export const getEnvNumber = (key: string, fallback: number): number => {
  const rawValue = getEnvValue(key);
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Environment variable ${key} must be a finite number.`);
  }

  return parsed;
};

export const getEnvInteger = (key: string, fallback: number): number => {
  const parsed = getEnvNumber(key, fallback);
  if (!Number.isInteger(parsed)) {
    throw new Error(`Environment variable ${key} must be an integer.`);
  }

  return parsed;
};
