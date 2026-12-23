// Leitores tipados de variáveis de ambiente — toda config passa por aqui.
export type EnvironmentReader = Pick<NodeJS.ProcessEnv, string>;

export function envString(env: EnvironmentReader, key: string, defaultValue: string): string {
  const value = env[key]?.trim();
  return value && value.length > 0 ? value : defaultValue;
}

export function envNumber(env: EnvironmentReader, key: string, defaultValue: number): number {
  const value = env[key]?.trim();
  if (!value) return defaultValue;
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Variável de ambiente ${key} não é numérica: ${value}`);
  }
  return parsed;
}

export function envList(
  env: EnvironmentReader,
  key: string,
  defaultValue: readonly string[],
): string[] {
  const value = env[key];
  if (!value) return [...defaultValue];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function envInteger(key: string, fallback: number, minimum = 1): number {
  const value = envNumber(process.env, key, fallback);
  if (!Number.isSafeInteger(value) || value < minimum || value > 2_147_483_647) {
    throw new Error(`Valor inválido para ${key}.`);
  }
  return value;
}
