process.env.NODE_ENV = "test";
process.env.PORT = "3000";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgresql://test:test@localhost:5432/samaritan_test";
process.env.JWT_ACCESS_SECRET =
  "test-access-secret-at-least-32-characters";
process.env.JWT_REFRESH_SECRET =
  "test-refresh-secret-at-least-32-characters";
