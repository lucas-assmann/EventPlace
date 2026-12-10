const REQUIRED_VARIABLES = [
  'DATABASE_URL',
  'JWT_SECRET',
  'API_FRONTEND_URL',
] as const;

// A API não sobe sem as variáveis obrigatórias. Sem o JWT_SECRET, por
// exemplo, os tokens seriam assinados sem segredo.
export function validateEnv(config: Record<string, unknown>) {
  const missing = REQUIRED_VARIABLES.filter((name) => {
    const value = config[name];
    return typeof value !== 'string' || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`,
    );
  }

  return config;
}
