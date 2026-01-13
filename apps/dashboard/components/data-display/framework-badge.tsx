import { FileJs, FilePy, FileHtml, Code } from "@phosphor-icons/react";

type FrameworkType =
  | "nextjs"
  | "react-vite"
  | "react-cra"
  | "vue"
  | "svelte"
  | "sveltekit"
  | "python-streamlit"
  | "python-flask"
  | "python-fastapi"
  | "static-html"
  | "unknown";

type FrameworkCategory = "javascript" | "python" | "static";

const frameworkIcons: Record<FrameworkCategory, typeof FileJs> = {
  javascript: FileJs,
  python: FilePy,
  static: FileHtml,
};

const frameworkLabels: Record<FrameworkType, string> = {
  nextjs: "Next.js",
  "react-vite": "React + Vite",
  "react-cra": "Create React App",
  vue: "Vue",
  svelte: "Svelte",
  sveltekit: "SvelteKit",
  "python-streamlit": "Streamlit",
  "python-flask": "Flask",
  "python-fastapi": "FastAPI",
  "static-html": "Static HTML",
  unknown: "Unknown",
};

interface FrameworkBadgeProps {
  type: FrameworkType;
  category: FrameworkCategory;
}

export function FrameworkBadge({ type, category }: FrameworkBadgeProps) {
  const Icon = frameworkIcons[category] ?? Code;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
      <Icon size={16} />
      <span>{frameworkLabels[type]}</span>
    </span>
  );
}
