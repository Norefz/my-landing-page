import {
  SiFlask,
  SiGit,
  SiGithub,
  SiJavascript,
  SiLaravel,
  SiMongodb,
  SiMysql,
  SiPhp,
  SiPython,
  SiRailway,
  SiReact,
  SiVercel,
  SiVite,
} from 'react-icons/si';

export const profile = {
  name: 'Erlangga Bintang Pratama',
  title: 'Software Engineer',
  location: 'Salatiga',
  introduction:
    'Saya Erlan, mahasiswa Teknik Informatika UKSW yang suka membangun bagian di balik layar aplikasi. Saya pernah mengintegrasikan pembayaran untuk aplikasi kasir dan membuat status langganan di aplikasi kebugaran diperbarui otomatis setelah pembayaran berhasil.',
  cvPath: '/CV-Erlangga-Bintang-Pratama.pdf',
  cvImagePath: '/CV-Erlangga-Bintang-Pratama.png',
  links: [
    { label: 'GitHub', href: 'https://github.com/Norefz', kind: 'github' },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/erlangga-pratama-62394a445/',
      kind: 'linkedin',
    },
    { label: 'Email', href: 'mailto:erlanggapratama.dev@gmail.com', kind: 'email' },
  ],
};

export const experience = {
  company: 'Educa Studio Salatiga',
  role: 'Magang Pengembangan Web Frontend',
  period: 'Februari–April 2022',
  description: 'Membuat landing page dan mengembangkan tampilan website penjualan.',
};

export const technologies = [
  { name: 'Python', Icon: SiPython },
  { name: 'Flask', Icon: SiFlask },
  { name: 'PHP', Icon: SiPhp },
  { name: 'Laravel', Icon: SiLaravel },
  { name: 'MySQL', Icon: SiMysql },
  { name: 'MongoDB', Icon: SiMongodb },
  { name: 'JavaScript', Icon: SiJavascript },
  { name: 'React', Icon: SiReact },
  { name: 'Vite', Icon: SiVite },
  { name: 'Git', Icon: SiGit },
  { name: 'GitHub', Icon: SiGithub },
  { name: 'Vercel', Icon: SiVercel },
  { name: 'Railway', Icon: SiRailway },
];

export const projects = [
  {
    name: 'Ritely POS',
    windowLabel: 'ritely-pos',
    description:
      'Aplikasi kasir retail untuk mencatat transaksi penjualan, mengelola shift kasir, dan mencocokkan catatan stok dengan jumlah barang fisik.',
    contribution:
      'Mengintegrasikan Midtrans Snap untuk pembayaran kasir dan melakukan deployment frontend serta API Flask ke Vercel.',
    stack: ['Python', 'Flask', 'MongoDB', 'JavaScript', 'Webix'],
    repository: 'https://github.com/Norefz/ritely-pos',
    liveUrl: 'https://ritely-pos.vercel.app',
    image: '',
    imageAlt: 'Screenshot layar kasir Ritely POS dengan produk di keranjang',
  },
  {
    name: 'Planet Fitness',
    windowLabel: 'planet-fitness',
    description:
      'Aplikasi kebugaran untuk mengelola langganan member dan pemesanan sesi bersama mentor.',
    contribution:
      'Projek kelompok. Saya mengintegrasikan layanan pada backend dan frontend; desain antarmuka dikerjakan anggota tim lain.',
    contributions: [
      ['Midtrans Snap', 'Pembayaran langganan bulanan dan pembaruan status transaksi melalui webhook.'],
      ['Google OAuth', 'Login dengan akun Google untuk member dan mentor.'],
      ['Zoom API', 'Pembuatan tautan pertemuan untuk sesi yang dipesan.'],
      ['Cloudinary', 'Unggahan foto profil dan video ke penyimpanan cloud.'],
    ],
    stack: ['PHP', 'Laravel', 'Blade'],
    repository: 'https://github.com/Norefz/planet-fitness',
    liveUrl: '',
    image: '',
    imageAlt: 'Screenshot halaman pembayaran atau pemesanan sesi Planet Fitness',
  },
];

export const education = [
  {
    institution: 'Universitas Kristen Satya Wacana',
    period: '2024–sekarang',
    program: 'S1 Teknik Informatika · Fakultas Teknologi Informasi',
  },
  {
    institution: 'SMK Negeri 1 Tengaran',
    period: '2020–2023',
    program: 'Rekayasa Perangkat Lunak',
  },
];
