/* ==========================================================================
   TIPOS DE DADOS DA MARY CALÇADOS (INDEXEDDB + VITRINE)
   ========================================================================== */

export type SandalCategory = 'Rasteirinha' | 'Papete';

export type CategoryFilter = 'Todos' | 'Rasteirinhas' | 'Papetes';

export type PaymentMethod = 'Pix' | 'Cartão de Crédito' | 'Cartão de Débito';

export interface SandalItem {
  id: string;
  /** Nome comercial da rasteirinha ou papete */
  name: string;
  /** Categoria principal exibida no carrossel e nos filtros da vitrine */
  category: SandalCategory;
  /** Preço em texto (ex.: "139,90") formatado em R$ na exibição */
  price: string;
  /** Cores disponíveis (ex.: "Caramelo, Areia, Off-white") */
  colors: string;
  /** Numerações/tamanhos disponíveis (ex.: "34, 35, 36, 37, 38, 39") */
  sizes: string;
  /** Descrição ou observações adicionais do modelo */
  notes: string;
  /** Link de pagamento do Mercado Pago (ex.: "https://mpago.li/...") */
  paymentUrl?: string;
  /** URL exibida em tela (ObjectURL gerado do Blob salvo ou caminho de exemplo) */
  imageUrl: string;
  /**
- Arquivo binário otimizado salvo diretamente no IndexedDB.
- Mantém a imagem permanente mesmo após fechar o navegador ou atualizar (F5).
   */
  imageBlob?: Blob;
  /** Nome original do arquivo enviado do dispositivo */
  fileName?: string;
  /** Ordem de exibição no carrossel e na vitrine */
  sortOrder: number;
  /** Indica se é um dos modelos iniciais de demonstração */
  isExample?: boolean;
  /** Data da última atualização em formato ISO */
  updatedAt: string;
}

/** Estrutura serializável usada ao exportar/importar arquivos de Backup (JSON) */
export interface SandalBackupEntry {
  id: string;
  name: string;
  category: SandalCategory;
  price: string;
  colors: string;
  sizes: string;
  notes: string;
  /** Imagem convertida em Data URL (Base64) para funcionar entre celular e PC */
  imageDataUrl: string;
  fileName?: string;
  sortOrder?: number;
  isExample?: boolean;
  updatedAt: string;
}
