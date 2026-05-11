const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:5000/api/:path*',
      },
      {
        source: '/ml/:path*',
        destination: 'http://localhost:5001/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
