import sandalBegeBrilho from '../assets/images/rasteirinha-bege-brilho-detalhe-dedo.jpeg';
import sandalBrancaDourado from '../assets/images/rasteirinha-branca-detalhe-dourado.jpeg';
import sandalCarameloPedrarias from '../assets/images/rasteirinha-caramelo-pedrarias-coloridas.jpeg';
import sandalDedoPedrarias from '../assets/images/rasteirinha-dedo-pedrarias-coloridas.jpeg';
import sandalDouradaBronze from '../assets/images/rasteirinha-dourada-brilho-bronze.jpeg';
import { PaymentMethod, SandalItem } from '../types/sandal';

/* ==========================================================================
   MODELOS INICIAIS DE EXEMPLO E UTILITÁRIOS DE IMAGEM / BACKUP / WHATSAPP
   Estes modelos aparecem apenas no primeiro acesso caso o IndexedDB ainda
   esteja vazio. Todas as edições passam a ficar salvas no navegador.
   ========================================================================== */

export const LEGACY_LOCALSTORAGE_KEY = 'mary_calcados_vitrine_v1';

export const AVAILABLE_SIZES_LIST = ['34', '35', '36', '37', '38', '39', '40'];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Pix',
  'Cartão de Crédito',
  'Cartão de Débito',
];

export const WHATSAPP_PHONE = '5521993385119';

export const INITIAL_SANDALS: SandalItem[] = [
  {
    id: 'exemplo-rasteirinha-caramelo-pedrarias',
    name: 'Rasteirinha Caramelo Pedrarias Coloridas',
    category: 'Rasteirinha',
    price: '39,90',
    colors: 'Caramelo, Pedrarias coloridas',
    sizes: '34, 35, 36, 37, 38, 39',
    notes: 'Tiras finas com aplicação de pedrarias coloridas e amarração no tornozelo.',
    imageUrl: sandalCarameloPedrarias,
    paymentUrl: 'https://mpago.li/15fsHQF',
    sortOrder: 0,
    isExample: true,
    updatedAt: '2026-12-15T12:00:00.000Z',
  },
  {
    id: 'exemplo-rasteirinha-dourada-bronze',
    name: 'Rasteirinha Dourada Brilho Bronze',
    category: 'Rasteirinha',
    price: '39,90',
    colors: 'Dourado, Bronze',
    sizes: '34, 35, 36, 37, 38, 39',
    notes: 'Palmilha metalizada dourada com tira superior em brilho bronze e calce prático.',
    imageUrl: sandalDouradaBronze,
    paymentUrl: 'https://mpago.li/2Ztikxx',
    sortOrder: 1,
    isExample: true,
    updatedAt: '2026-12-15T12:00:00.000Z',
  },
  {
    id: 'exemplo-rasteirinha-branca-dourado',
    name: 'Rasteirinha Branca Detalhe Dourado',
    category: 'Rasteirinha',
    price: '39,90',
    colors: 'Branco, Dourado',
    sizes: '35, 36, 37, 38, 39',
    notes: 'Tira trançada branca com detalhe metálico dourado e visual leve para o dia a dia.',
    imageUrl: sandalBrancaDourado,
    paymentUrl: 'https://mpago.li/2sSc4Tb',
    sortOrder: 2,
    isExample: true,
    updatedAt: '2026-12-15T12:00:00.000Z',
  },
  {
    id: 'exemplo-rasteirinha-bege-brilho',
    name: 'Rasteirinha Bege Brilho Detalhe Dedo',
    category: 'Rasteirinha',
    price: '39,90',
    colors: 'Bege, Dourado',
    sizes: '34, 35, 36, 37, 38, 39',
    notes: 'Tiras cruzadas com brilho sutil e detalhe metálico dourado no encaixe do dedo.',
    imageUrl: sandalBegeBrilho,
    paymentUrl: 'https://mpago.li/1SMb4np',
    sortOrder: 3,
    isExample: true,
    updatedAt: '2026-12-15T12:00:00.000Z',
  },
  {
    id: 'exemplo-rasteirinha-dedo-pedrarias',
    name: 'Rasteirinha Caramelo Tira Pedrarias Coloridas',
    category: 'Rasteirinha',
    price: '39,90',
    colors: 'Caramelo, Pedrarias coloridas',
    sizes: '34, 35, 36, 37, 38, 39',
    notes: 'Modelo de dedo com tira única cravejada de pedrarias coloridas e palmilha macia.',
    imageUrl: sandalDedoPedrarias,
    paymentUrl: 'https://mpago.li/2Ztikxx',
    sortOrder: 4,
    isExample: true,
    updatedAt: '2026-12-15T12:30:00.000Z',
  },
];

/** Mapa para manter as imagens de exemplo atualizadas em migrações */
export const EXAMPLE_IMAGE_BY_ID = new Map(
  INITIAL_SANDALS.map((sandal) => [sandal.id, sandal.imageUrl])
);

/**
- Formata valores digitados (ex.: "139,9", "139.90", "R$ 139,90")
- para o padrão brasileiro "R$ 139,90".
 */
export function formatPriceBRL(rawPrice: string): string {
  const trimmed = rawPrice.trim();
  if (!trimmed) return 'Sob consulta';

  const cleaned = trimmed.replace(/[^\d.,]/g, '');
  if (!cleaned) return trimmed;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number.parseFloat(normalized);
  if (Number.isNaN(parsed)) return trimmed;

  return parsed.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/** Separa opções de cores ou numerações digitadas com vírgula, ponto-e-vírgula ou barra */
export function parseOptionList(rawValue: string): string[] {
  return rawValue
    .split(/[,;/]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/** Monta a URL oficial do WhatsApp com mensagem automática do pedido */
export function buildWhatsAppOrderUrl(
  item: SandalItem,
  options?: {
    selectedColor?: string;
    selectedSize?: string;
    paymentMethod?: PaymentMethod;
  }
): string {
  const modelName = item.name.trim() || 'Modelo sem nome';
  const formattedPrice = formatPriceBRL(item.price);
  const colorText = options?.selectedColor?.trim() || item.colors.trim() || 'A confirmar';
  const sizeText = options?.selectedSize?.trim() || item.sizes.trim() || 'A confirmar';
  const paymentText = options?.paymentMethod || 'Pix';

  const lines = [
    'Olá, Marygey Calçados! Gostaria de pedir este modelo:',
    `• Modelo: ${modelName} (${item.category})`,
    `• Preço: ${formattedPrice}`,
    `• Cor: ${colorText}`,
    `• Numeração: ${sizeText}`,
    `• Preferência de pagamento: ${paymentText}`,
  ];

  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/** Gera um nome inicial limpo a partir do nome do arquivo selecionado */
export function buildNameFromFile(fileName: string, indexOffset: number): string {
  const withoutExtension = fileName.replace(/\.[^/.]+$/, '');
  const cleanText = withoutExtension
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText || cleanText.length < 3) {
    return `Modelo ${indexOffset}`;
  }

  return cleanText.charAt(0).toUpperCase() + cleanText.slice(1);
}

/** Verifica se o arquivo selecionado é uma imagem válida pelo tipo MIME ou extensão */
export function isValidImageFile(file: File): boolean {
  if (file.type && file.type.toLowerCase().startsWith('image/')) {
    return true;
  }
  return /\.(jpe?g|png|webp|gif|bmp|avif|jfif|svg)$/i.test(file.name);
}

/**
- Otimiza a foto enviada pelo usuário e retorna o Blob binário para salvar
- no IndexedDB + uma ObjectURL imediata para exibição instantânea na tela.
 */
export function optimizeImageFileToBlob(
  file: File
): Promise<{ blob: Blob; previewUrl: string }> {
  return new Promise((resolve) => {
    const tempObjectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const maxDimension = 1280;
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        if (!width || !height) {
          resolve({ blob: file, previewUrl: tempObjectUrl });
          return;
        }

        const scale = Math.min(1, maxDimension / width, maxDimension / height);
        const targetWidth = Math.max(1, Math.round(width * scale));
        const targetHeight = Math.max(1, Math.round(height * scale));

        if (scale === 1 && file.size <= 900_000) {
          resolve({ blob: file, previewUrl: tempObjectUrl });
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve({ blob: file, previewUrl: tempObjectUrl });
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
        const outputMime = isPng && file.size < 800_000 ? 'image/png' : 'image/jpeg';

        canvas.toBlob(
          (generatedBlob) => {
            if (generatedBlob) {
              URL.revokeObjectURL(tempObjectUrl);
              resolve({
                blob: generatedBlob,
                previewUrl: URL.createObjectURL(generatedBlob),
              });
            } else {
              resolve({ blob: file, previewUrl: tempObjectUrl });
            }
          },
          outputMime,
          0.86
        );
      } catch {
        resolve({ blob: file, previewUrl: tempObjectUrl });
      }
    };

    img.onerror = () => {
      resolve({ blob: file, previewUrl: tempObjectUrl });
    };

    img.src = tempObjectUrl;
  });
}

/** Converte um Blob salvo no IndexedDB em Data URL (Base64) para o arquivo de Backup JSON */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Falha ao converter imagem para backup.'));
    reader.readAsDataURL(blob);
  });
}

/** Converte qualquer fonte de imagem (Blob do IndexedDB ou caminho local) em Data URL */
export async function sandalImageToDataUrl(item: SandalItem): Promise<string> {
  if (item.imageBlob) {
    return blobToDataUrl(item.imageBlob);
  }
  if (item.imageUrl.startsWith('data:')) {
    return item.imageUrl;
  }
  try {
    const response = await fetch(item.imageUrl);
    const fetchedBlob = await response.blob();
    return await blobToDataUrl(fetchedBlob);
  } catch {
    return item.imageUrl;
  }
}

/** Converte uma Data URL de um Backup JSON de volta para Blob ao importar no IndexedDB */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob | undefined> {
  if (!dataUrl.startsWith('data:')) return undefined;
  try {
    const response = await fetch(dataUrl);
    return await response.blob();
  } catch {
    return undefined;
  }
}
