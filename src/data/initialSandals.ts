import sandalPapeteAreia from '../assets/images/sandal_papete_areia_1797028274271.jpg';
import sandalPapeteMarrom from '../assets/images/sandal_papete_marrom_1797028274500.jpg';
import sandalRasteirinhaCaramelo from '../assets/images/sandal_rasteirinha_caramelo_1797028273625.jpg';
import sandalRasteirinhaTrancada from '../assets/images/sandal_rasteirinha_trancada_1797028274943.jpg';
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
    id: 'exemplo-rasteirinha-solare',
    name: 'Rasteirinha Solare Caramelo',
    category: 'Rasteirinha',
    price: '129,90',
    colors: 'Caramelo, Areia',
    sizes: '34, 35, 36, 37, 38, 39, 40',
    notes: 'Couro macio com tiras torcidas delicadas e solado leve para uso diário.',
    imageUrl: sandalRasteirinhaCaramelo,
    sortOrder: 0,
    isExample: true,
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
  {
    id: 'exemplo-papete-duna',
    name: 'Papete Duna Fivela Dupla',
    category: 'Papete',
    price: '169,90',
    colors: 'Areia, Bege claro',
    sizes: '34, 35, 36, 37, 38, 39',
    notes: 'Camurça toque suave com palmilha anatômica acolchoada e fivelas douradas escovadas.',
    imageUrl: sandalPapeteAreia,
    sortOrder: 1,
    isExample: true,
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
  {
    id: 'exemplo-rasteirinha-brisa',
    name: 'Rasteirinha Brisa Trançada',
    category: 'Rasteirinha',
    price: '145,00',
    colors: 'Off-white, Canela',
    sizes: '35, 36, 37, 38, 39, 40',
    notes: 'Bico quadrado elegante com tiras trançadas bicolores e fecho ajustável no tornozelo.',
    imageUrl: sandalRasteirinhaTrancada,
    sortOrder: 2,
    isExample: true,
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
  {
    id: 'exemplo-papete-cacau',
    name: 'Papete Cacau Anatômica',
    category: 'Papete',
    price: '179,90',
    colors: 'Marrom café, Caramelo escuro',
    sizes: '34, 35, 36, 37, 38, 39, 40',
    notes: 'Couro liso com pesponto artesanal, calce firme e solado flexível para uso prolongado.',
    imageUrl: sandalPapeteMarrom,
    sortOrder: 3,
    isExample: true,
    updatedAt: '2026-12-11T12:00:00.000Z',
  },
];

/** Mapa para manter as imagens de exemplo atualizadas em migrações */
export const EXAMPLE_IMAGE_BY_ID = new Map(
  INITIAL_SANDALS.map((sandal) => [sandal.id, sandal.imageUrl])
);

/**
 * Formata valores digitados (ex.: "139,9", "139.90", "R$ 139,90")
 * para o padrão brasileiro "R$ 139,90".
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
 * Otimiza a foto enviada pelo usuário e retorna o Blob binário para salvar
 * no IndexedDB + uma ObjectURL imediata para exibição instantânea na tela.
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

        // Se a foto já for compacta e estiver dentro do tamanho ideal, guarda o arquivo direto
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
      // Mesmo se o canvas não decodificar, preserva o arquivo original no IndexedDB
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
