import './globals.css';

export const metadata = {
  title: 'PFST Blocks',
  description: 'Interactive signal-flag blocks built with React Three Fiber and WebGPU',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light">
      <body>{children}</body>
    </html>
  );
}
