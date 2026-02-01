import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    pool: 'forks',
    singleFork: true,
    env: {
      NODE_ENV: 'test'
    }
  }
})
