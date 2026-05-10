import fs from 'node:fs/promises';
import path from 'node:path';

export async function ensureDirForFile(filePath: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

export async function writeTextFile(filePath: string, text: string): Promise<void> {
  await ensureDirForFile(filePath);
  await fs.writeFile(filePath, text, 'utf-8');
}
