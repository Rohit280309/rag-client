export const DOCUMENT_EXTENSIONS = [
  '.pdf',
  '.txt',
  '.docx',
  '.md',
  '.csv',
  '.json',
  '.yaml',
  '.yml',
  '.toml',
] as const;

export const CODE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.go',
  '.java',
  '.rs',
  '.c',
  '.h',
  '.cpp',
  '.hpp',
  '.cc',
  '.cxx',
  '.cs',
  '.rb',
  '.php',
  '.swift',
  '.kt',
  '.kts',
  '.sh',
  '.bash',
  '.sol',
  '.lua',
  '.dart',
  '.zig',
  '.scala',
  '.html',
  '.htm',
  '.css',
  '.vue',
  '.prisma',
  '.sql',
] as const;

export const ALL_SUPPORTED_EXTENSIONS = [
  ...DOCUMENT_EXTENSIONS,
  ...CODE_EXTENSIONS,
];

export const ACCEPTED_FILE_TYPES = ALL_SUPPORTED_EXTENSIONS.join(',');

export const isSupportedFile = (fileName: string): boolean => {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex === -1) return false;
  const ext = fileName.slice(dotIndex).toLowerCase();
  return (ALL_SUPPORTED_EXTENSIONS as readonly string[]).includes(ext);
};

export const isCodeFile = (fileName: string): boolean => {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex === -1) return false;
  const ext = fileName.slice(dotIndex).toLowerCase();
  return (CODE_EXTENSIONS as readonly string[]).includes(ext);
};
