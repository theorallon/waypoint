import { z } from 'zod';
import { esquemaTransferencia, type Transferencia } from './mesclagem';

export const MAX_ARQUIVO = 5 * 1024 * 1024;
const ITERACOES = 600_000;
const esquemaArquivo = z.strictObject({
  aplicativo: z.literal('WAYPOINT'),
  formato: z.literal('transferencia-cifrada-v1'),
  sal: z.string().length(24),
  iv: z.string().length(16),
  cifra: z.string().min(24).max(MAX_ARQUIVO),
});
function base64(bytes: Uint8Array) {
  let texto = '';
  for (let i = 0; i < bytes.length; i += 8192)
    texto += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(texto);
}
function bytesBase64(texto: string) {
  return Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
}
async function chave(senha: string, sal: Uint8Array<ArrayBuffer>, api: Crypto) {
  const material = await api.subtle.importKey(
    'raw',
    new TextEncoder().encode(senha),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return api.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: ITERACOES },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
const contexto = new TextEncoder().encode('WAYPOINT/transferencia-cifrada-v1');
export async function cifrarTransferencia(
  transferencia: Transferencia,
  senha: string,
  api = globalThis.crypto,
) {
  if (senha.length < 12 || senha.length > 256)
    throw new Error('Use uma senha de 12 a 256 caracteres.');
  const validada = esquemaTransferencia.parse(transferencia);
  const sal = api.getRandomValues(new Uint8Array(16));
  const iv = api.getRandomValues(new Uint8Array(12));
  const segredo = await chave(senha, sal, api);
  const texto = new TextEncoder().encode(JSON.stringify(validada));
  if (texto.byteLength > MAX_ARQUIVO * 0.7)
    throw new Error('Dados grandes demais para transferir neste formato.');
  const cifra = await api.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: contexto },
    segredo,
    texto,
  );
  const pacote = JSON.stringify({
    aplicativo: 'WAYPOINT',
    formato: 'transferencia-cifrada-v1',
    sal: base64(sal),
    iv: base64(iv),
    cifra: base64(new Uint8Array(cifra)),
  });
  if (pacote.length > MAX_ARQUIVO) throw new Error('Arquivo excede o limite de tamanho.');
  return pacote;
}
export async function decifrarTransferencia(texto: string, senha: string, api = globalThis.crypto) {
  if (texto.length > MAX_ARQUIVO || senha.length > 256 || !senha)
    throw new Error('Arquivo ou senha inválidos.');
  try {
    const pacote = esquemaArquivo.parse(JSON.parse(texto));
    const sal = bytesBase64(pacote.sal);
    const iv = bytesBase64(pacote.iv);
    if (sal.length !== 16 || iv.length !== 12) throw new Error();
    const segredo = await chave(senha, sal, api);
    const dados = await api.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: contexto },
      segredo,
      bytesBase64(pacote.cifra),
    );
    return esquemaTransferencia.parse(
      JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(dados)),
    );
  } catch {
    throw new Error(
      'Senha incorreta, arquivo inválido ou versão não suportada. Nenhum dado foi alterado.',
    );
  }
}
