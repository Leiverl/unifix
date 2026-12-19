/** @type {import('next').NextConfig} */
const nextConfig = {
  // Export estático: Amplify Gen 3 (adapter-nodejs) sirve web/out junto al API NestJS
  output: 'export',
  images: { unoptimized: true },
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-label',
      '@radix-ui/react-select',
      '@radix-ui/react-separator',
      '@radix-ui/react-slot',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      'recharts',
    ],
  },
}
module.exports = nextConfig
