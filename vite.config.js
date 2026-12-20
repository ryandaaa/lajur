import vue from '@vitejs/plugin-vue';
const server = {
  host: '127.0.0.1',
  port: 5173,
  strictPort: true,
  fs: {
    deny: [
      '.env',
      '.env.*',
      '*.{crt,pem}',
      '**/.git/**',
      '**/*.sqlite*',
      '**/*.db*',
    ],
  },
  proxy: { '/api': 'http://127.0.0.1:3000' },
};
export default { plugins: [vue()], base: './', server, preview: server };
