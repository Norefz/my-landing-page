import {
  SiFlask,
  SiGit,
  SiGithub,
  SiInertia,
  SiJavascript,
  SiLaravel,
  SiLinux,
  SiMongodb,
  SiMysql,
  SiPhp,
  SiPython,
  SiRailway,
  SiReact,
  SiRust,
  SiTailwindcss,
  SiVercel,
} from 'react-icons/si';

export const profile = {
  name: 'Erlangga Bintang Pratama',
  title: 'Software Engineer',
  location: 'Salatiga',
  introduction:
    'I’m Erlan, an Informatics Engineering student at UKSW who enjoys building the systems behind applications. I’ve integrated payments for a point-of-sale app and automated subscription updates in a fitness app after successful payments.',
  cvPath: '/CV-Erlangga-Bintang-Pratama.pdf',
  cvImagePath: '/CV-Erlangga-Bintang-Pratama.webp',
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
  role: 'Frontend Web Development Intern',
  period: 'February–April 2022',
  description: 'Built landing pages and developed the storefront website interface.',
};

export const technologies = [
  { name: 'Python', Icon: SiPython, color: '#3776AB' },
  { name: 'Flask', Icon: SiFlask, color: '#e8edf2' },
  { name: 'PHP', Icon: SiPhp, color: '#777BB4' },
  { name: 'Laravel', Icon: SiLaravel, color: '#FF2D20' },
  { name: 'MySQL', Icon: SiMysql, color: '#4479A1' },
  { name: 'MongoDB', Icon: SiMongodb, color: '#47A248' },
  { name: 'JavaScript', Icon: SiJavascript, color: '#F7DF1E' },
  { name: 'React', Icon: SiReact, color: '#61DAFB' },
  { name: 'Inertia', Icon: SiInertia, color: '#9553E9' },
  { name: 'Tailwind CSS', Icon: SiTailwindcss, color: '#06B6D4' },
  { name: 'Rust', Icon: SiRust, color: '#F74C00' },
  { name: 'Git', Icon: SiGit, color: '#F05032' },
  { name: 'GitHub', Icon: SiGithub, color: '#F0F6FC' },
  { name: 'Linux', Icon: SiLinux, color: '#FCC624' },
  { name: 'Vercel', Icon: SiVercel, color: '#F0F6FC' },
  { name: 'Railway', Icon: SiRailway, color: '#A78BFA' },
];

export const projects = [
  {
    name: 'Ritely POS',
    windowLabel: 'ritely-pos',
    description:
      'A retail point-of-sale app for recording sales, managing cashier shifts, and reconciling inventory records with physical stock. Cashier payments run through Midtrans Snap.',
    stack: ['Python', 'Flask', 'MongoDB', 'JavaScript', 'Webix'],
    repository: 'https://github.com/Norefz/ritely-pos',
    liveUrl: 'https://ritely-pos.vercel.app',
    image: '/images/ritely-pos-login.webp',
    imageAlt: 'Ritely POS login page with store management features',
  },
  {
    name: 'Planet Fitness',
    windowLabel: 'planet-fitness',
    description:
      'A fitness app for managing member subscriptions and booking sessions with mentors. Successful Midtrans payments automatically update subscription status through a webhook.',
    stack: ['PHP', 'Laravel', 'Blade'],
    repository: 'https://github.com/Norefz/planet-fitness',
    liveUrl: 'https://planetfitness.my.id',
    image: '/images/planet-fitness.webp',
    imageAlt: 'Planet Fitness fitness coaching platform homepage with mentor booking information',
  },
  {
    name: 'GramCourse',
    windowLabel: 'gramm-course',
    description:
      'A digital learning platform built with Laravel Rust, featuring a searchable course catalog, video lessons, student enrollment, and dashboards for students, teachers, and admins.',
    stack: ['Rust', 'React', 'Inertia', 'Tailwind CSS', 'MySQL'],
    repository: 'https://github.com/Norefz/gramm_course',
    liveUrl: 'https://grammcourse.my.id/',
    image: '/images/gram-course.webp',
    imageAlt: 'GramCourse homepage showing its course catalog and featured HTML, React, and SQL lessons',
  },
];

export const archiveProjects = [
  {
    name: 'Hyprdots',
    windowLabel: 'Hyprdots',
    description:
      'A personal Linux desktop setup built around Hyprland, with Waybar, SwayNC, Rofi, Kitty, and supporting utilities.',
    stack: ['Hyprland', 'Waybar', 'SwayNC', 'Rofi', 'Kitty', 'Zsh'],
    repository: 'https://github.com/Norefz/Hyprdots',
  },
  {
    name: 'Flood Object Detection YOLO11',
    windowLabel: 'flood-object-detection-yolo11',
    description:
      'A Flask web app for detecting objects in flood photos and videos with YOLO11, including image enhancement, region counting, and detection reports.',
    stack: ['Python', 'Flask', 'YOLO11', 'OpenCV'],
    repository: 'https://github.com/Norefz/flood-object-detection-yolo11',
  },
  {
    name: 'Snake Game',
    windowLabel: 'Snakes',
    description:
      'A desktop Snake game built with Java Swing, featuring a start menu, background music, and sound effects.',
    stack: ['Java', 'Swing'],
    repository: 'https://github.com/Norefz/Snakes',
  },
];

export const allProjects = [...projects, ...archiveProjects];

export const education = [
  {
    institution: 'Universitas Kristen Satya Wacana',
    period: '2024–present',
    program: 'Bachelor of Informatics Engineering · Faculty of Information Technology',
    logo: '/images/uksw.webp',
    logoClass: 'career-logo-image--uksw',
  },
  {
    institution: 'SMK Negeri 1 Tengaran',
    period: '2020–2023',
    program: 'Software Engineering',
    logo: '/images/smkn-tengaran.webp',
  },
];
