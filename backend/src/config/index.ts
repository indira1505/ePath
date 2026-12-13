import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:4200',
  get databaseUrl() {
    return required('DATABASE_URL');
  },
  get ocmApiKey() {
    return required('OCM_API_KEY');
  },
  get jwtSecret() {
    return required('JWT_SECRET');
  },
  jwtExpiresIn: '7d',
};
