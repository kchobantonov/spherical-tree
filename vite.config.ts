import { defineConfig } from 'vite-plus';
export default defineConfig({
  fmt: { singleQuote: true, ignorePatterns: ['**/dist/**', 'pnpm-lock.yaml'] },
  lint: { ignorePatterns: ['**/dist/**'] },
});
