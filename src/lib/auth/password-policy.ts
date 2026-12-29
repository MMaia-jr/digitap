const minimumCharacters = 12;
const maximumUtf8Bytes = 72;

export const newPasswordHelp = `Use pelo menos ${minimumCharacters} caracteres e até ${maximumUtf8Bytes} bytes em UTF-8. Acentos e emojis podem ocupar mais de um byte.`;

export function newPasswordError(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length < minimumCharacters) {
    return `Use pelo menos ${minimumCharacters} caracteres.`;
  }
  if (new TextEncoder().encode(value).length > maximumUtf8Bytes) {
    return `A senha excede ${maximumUtf8Bytes} bytes em UTF-8. Use uma senha menor.`;
  }
  return undefined;
}
